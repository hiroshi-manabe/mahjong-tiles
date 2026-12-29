"""Check every tile in the reopened Blender file against its source GLB."""
import json, struct
from pathlib import Path
import bpy, bmesh
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[1]
codes={n+suit for suit in 'mps' for n in '1234567890'}|{n+'z' for n in '1234567'}
codes.update('0'+suit+'-dotted' for suit in 'mps')
finishes={'engraved','baked','normal','textured'}
assert not any(bpy.utils.blend_paths()), 'The blend file requires external assets'
assert bpy.context.scene['finish']=='engraved'
assert len(bpy.data.scenes)==len(finishes)
assert {s['finish'] for s in bpy.data.scenes}==finishes
assert len({s.camera for s in bpy.data.scenes})==1
maps=set()
tint_count=0
uv_count=0
worst=0.

def data(array,name,width,kind=np.float32):
    dst=np.empty(len(array)*width,kind)
    array.foreach_get(name,dst)
    return dst.reshape(-1,width)

def check_source(mesh):
    global tint_count,uv_count,worst
    file=ROOT/'models'/(mesh.name+'.glb')
    buf=file.read_bytes()
    n=struct.unpack_from('<I',buf,12)[0]
    gltf=json.loads(buf[20:20+n])
    def view(idx):
        v=gltf['bufferViews'][idx]
        start=28+n+v.get('byteOffset',0)
        return memoryview(buf)[start:start+v['byteLength']]
    def read(idx):
        acc=gltf['accessors'][idx]
        w={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[acc['type']]
        v=gltf['bufferViews'][acc['bufferView']]
        dt=np.dtype({5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[acc['componentType']])
        x=np.ndarray((acc['count'],w),dt,buffer=view(acc['bufferView']),
                     offset=acc.get('byteOffset',0),
                     strides=(v.get('byteStride',w*dt.itemsize),dt.itemsize))
        return x.astype(np.float32)/np.iinfo(dt).max if acc.get('normalized') else x

    def check_image(binding,node,space):
        spec=gltf['images'][gltf['textures'][binding['index']]['source']]
        name=spec['name']+'.png'
        image=node.image
        assert image.name==name and image.users>=1
        assert image.colorspace_settings.name==space and image.packed_file
        payload=image.packed_file.data
        assert payload==view(spec['bufferView'])
        assert payload[:8]==bytes.fromhex('89504e470d0a1a0a')
        assert struct.unpack_from('>II',payload,16)==(960,1280)
        maps.add(name)

    pos=data(mesh.vertices,'co',3)
    loops=data(mesh.loops,'vertex_index',1,np.int32).ravel()
    faces=data(mesh.polygons,'material_index',1,np.int32).ravel()
    normals=data(mesh.corner_normals,'vector',3)
    assert len(mesh.materials)==len(gltf['materials'])
    assert len(mesh.uv_layers)==int(bool(gltf.get('images')))
    uv=None
    if mesh.uv_layers:
        uv_count+=1
        uv=data(mesh.uv_layers.active.uv,'vector',2)
    colors=None
    parts=gltf['meshes'][0]['primitives']
    if any('COLOR_0' in p['attributes'] for p in parts):
        tint_count+=1
        layer=mesh.color_attributes['COLOR_0']
        assert layer.domain=='CORNER' and layer.data_type=='FLOAT_COLOR'
        colors=data(layer.data,'color',4)
    start=0
    for part in parts:
        m=part['material']
        mat=mesh.materials[m]
        spec=gltf['materials'][m]
        pbr=spec['pbrMetallicRoughness']
        attr=part['attributes']
        assert mat['glTF slot']==spec['name']
        ids=read(part['indices']).ravel()
        end=start+len(ids)
        assert np.all(faces[start//3:end//3]==m)
        assert np.array_equal(pos[loops[start:end]],read(attr['POSITION'])[ids])
        # Blender quantizes its custom normals. Check the unit vectors on
        # individual face corners so welding cannot hide a changed seam.
        source_normals=read(attr['NORMAL'])[ids]
        err=np.linalg.norm(normals[start:end]-source_normals,axis=1).max()
        worst=max(worst,float(err))
        assert err<.002,(mesh.name,spec['name'],err)
        bsdf=mat.node_tree.nodes['Principled BSDF']
        rough=bsdf.inputs['Roughness']
        normal=bsdf.inputs['Normal']
        color=bsdf.inputs['Base Color']
        factor=pbr.get('baseColorFactor',[1.,1.,1.,1.])
        ext=spec.get('extensions',{})
        ior=ext.get('KHR_materials_ior',{}).get('ior',1.5)
        assert np.isclose(bsdf.inputs['IOR'].default_value,ior)
        assert np.isclose(bsdf.inputs['Specular IOR Level'].default_value,.5)
        assert bsdf.inputs['Subsurface Weight'].default_value==0.
        tint=bsdf.inputs['Specular Tint']
        assert tint.is_linked==('KHR_materials_specular' in ext)
        if tint.is_linked:
            binding=ext['KHR_materials_specular']['specularColorTexture']
            check_image(binding,tint.links[0].from_node,'sRGB')
        else:
            assert np.allclose(tint.default_value,(1,1,1,1))
        assert normal.is_linked==('normalTexture' in spec)
        if normal.is_linked:
            node=normal.links[0].from_node
            assert node.type=='NORMAL_MAP' and node.space=='TANGENT'
            assert np.isclose(node.inputs['Strength'].default_value,spec['normalTexture'].get('scale',1))
            check_image(spec['normalTexture'],node.inputs['Color'].links[0].from_node,'Non-Color')
        assert rough.is_linked==('metallicRoughnessTexture' in pbr)
        if rough.is_linked:
            mul=rough.links[0].from_node
            assert mul.operation=='MULTIPLY'
            chan=mul.inputs[0].links[0]
            assert chan.from_socket.name=='Green'
            check_image(pbr['metallicRoughnessTexture'],chan.from_node.inputs[0].links[0].from_node,'Non-Color')
            value=mul.inputs[1].default_value
        else:
            value=rough.default_value
        assert np.isclose(value,pbr.get('roughnessFactor',1.))
        if 'baseColorTexture' in pbr:
            assert uv is not None
            src=read(attr['TEXCOORD_0'])[ids]
            src[:,1]=1.-src[:,1]
            assert np.allclose(uv[start:end],src,atol=1e-7,rtol=0)
            node=color.links[0].from_node
            if not np.allclose(factor,1.):
                assert node.blend_type=='MULTIPLY' and node.inputs[0].default_value==1.
                assert np.allclose(node.inputs[1].default_value,factor)
                node=node.inputs[2].links[0].from_node
            check_image(pbr['baseColorTexture'],node,'sRGB')
        elif 'COLOR_0' in attr:
            mul=color.links[0].from_node
            assert mul.blend_type=='MULTIPLY' and mul.inputs[0].default_value==1.
            assert np.allclose(mul.inputs[1].default_value,factor)
            assert mul.inputs[2].links[0].from_node.layer_name=='COLOR_0'
            src=read(attr['COLOR_0'])[ids]
            assert np.allclose(colors[start:end,:src.shape[1]],src,atol=1e-7,rtol=0)
            assert np.all(colors[start:end,3]==1.)
        else:
            assert not color.is_linked and np.allclose(color.default_value,factor)
        start=end
    assert start==len(loops)==3*len(mesh.polygons)

def check_tile(ob,scene):
    mesh=ob.data
    code,finish=ob['code'],ob['finish']
    assert ob.name==mesh.name==code+'-'+finish
    assert mesh.users==1 and mesh.has_custom_normals
    assert finish==scene['finish']
    assert ob.scale[:]==(1.,1.,1.)
    if finish!='engraved':
        assert len(mesh.materials)==3 and len(mesh.polygons)==1438
    check_source(mesh)
    bm=bmesh.new()
    bm.from_mesh(mesh)
    assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
    assert bm.calc_volume(signed=True)>0
    bm.free()
    # Verify dimensions and sample the original analytical side profile.
    xyz=np.empty(3*len(mesh.vertices),np.float32)
    mesh.vertices.foreach_get('co',xyz)
    xyz=xyz.reshape(-1,3).astype(float)*1000
    assert np.allclose(np.ptp(xyz,axis=0),[21,28,16],rtol=0,atol=.00001)
    x,y,z=xyz.T
    body=(np.abs(z)<7.99998)&((z<=7.)|(np.abs(x)>9.24001)|(np.abs(y)>12.32001))
    x,y,z=x[body],y[body],z[body]
    t=(8-np.abs(z))/21
    def inset(a,h):
        f=np.minimum(1.,t/h)
        return a*(1-np.sqrt(f*(2-f)))
    rear=inset(.075,.09)
    rx=np.where(z>0,inset(.06,.066),rear)
    ry=np.where(z>0,inset(.08,.096),rear)
    radius=.112-rx
    u=np.maximum(0.,np.abs(x)/21.-.5+.112)
    v=np.maximum(0.,np.abs(y)/21.-14./21.+ry+radius)
    error=np.max(np.abs(np.hypot(u,v)-radius)*21.)
    assert error<.0001,(ob.name,error)
    lo,hi=np.array(ob.bound_box).min(axis=0),np.array(ob.bound_box).max(axis=0)
    pos=np.array(ob.location)
    assert abs((lo+pos)[2])<1e-7
    for corner in ob.bound_box:
        ndc=world_to_camera_view(scene,scene.camera,Vector(corner)+ob.location)
        assert 0<ndc.x<1 and 0<ndc.y<1 and ndc.z>0,ob.name
    return error

positions={}
for scene in bpy.data.scenes:
    tiles=[ob for ob in scene.objects if ob.get('tile')]
    assert len(tiles)==len(codes)
    assert {ob['code'] for ob in tiles}==codes
    assert len({ob.location[:] for ob in tiles})==len(codes)
    for ob in tiles:
        assert positions.setdefault(ob['code'],ob.location[:])==ob.location[:]
    error=max(check_tile(ob,scene) for ob in tiles)
    print(scene.name,len(tiles),'manifold tiles, max profile offset',round(error,6),'mm')
assert maps=={im.name for im in bpy.data.images if im.packed_file}
for suit in 'mps':
    plain=positions['0'+suit]
    dotted=positions['0'+suit+'-dotted']
    assert plain[1:]==dotted[1:] and dotted[0]-plain[0]>.021
print('Four scenes,',len(codes)*len(finishes),'tiles,',uv_count,'UV sets,',tint_count,'tinted meshes,',
      len(maps),'packed images, maximum corner normal error',worst)
