"""Build one portable Blender file with four 40-tile catalogue scenes.

Blender 5.2 in background factory mode. Default: save the file and render
the engraved catalogue. Pass -- all to render all four, -- build to save
only, or -- preview [finish] for a small render without saving a blend.
"""
import json, struct, sys
from pathlib import Path
from xml.etree import ElementTree
import bpy
import numpy as np
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[1]
ARTWORK=ROOT/'artwork'
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
test='preview' in args
finishes={'engraved':'Engraved', 'baked':'Baked', 'normal':'Normal map', 'textured':'Flat Textured'}
selected=[f for f in finishes if f in args or 'all' in args]
if not selected and 'build' not in args:
    selected.insert(0,'engraved')
bpy.ops.wm.read_factory_settings(use_empty=True)
studio=bpy.context.scene
studio.name='Engraved'
rig=bpy.data.collections.new('Studio  ·  camera, lights and felt')
world=bpy.data.worlds.new('Studio fill')
bg=world.node_tree.nodes.get('Background')
bg.inputs['Color'].default_value=(.86,.92,1.,1)
bg.inputs['Strength'].default_value=.34

def setup(scene):
    scene.collection.children.link(rig)
    scene.world=world
    scene.unit_settings.system='METRIC'
    scene.unit_settings.length_unit='MILLIMETERS'
    scene.render.engine='CYCLES'
    scene.cycles.samples=5 if test else 20
    scene.cycles.max_bounces=4
    scene.cycles.diffuse_bounces=2
    scene.cycles.glossy_bounces=2
    scene.cycles.use_denoising=True
    scene.cycles.use_adaptive_sampling=True
    scene.cycles.adaptive_threshold=.045 if test else .02
    scene.render.resolution_x,scene.render.resolution_y=(1568,896) if test else (3332,1904)
    scene.render.resolution_percentage=100
    scene.render.use_stamp_filename=False
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGB'
    scene.render.image_settings.compression=25
    scene.view_settings.view_transform='Khronos PBR Neutral'
    scene.view_settings.look='None'
    scene.view_settings.exposure=-1.48

def obj(name,data,group):
    ob=bpy.data.objects.new(name,data)
    group.objects.link(ob)
    return ob

def material(spec,tile,texture_bytes,tint):
    pbr=spec['pbrMetallicRoughness']
    # Use distinct slots since inks can have different tints or roughness
    # across individual tiles, including the two red regions on the bird.
    textured='baseColorTexture' in pbr
    name=tile+' · '+('Face' if textured else spec['name'])
    mat=bpy.data.materials.new(name)
    mat['glTF slot']=spec['name']
    factor=np.asarray(pbr.get('baseColorFactor',(1,1,1,1)),dtype=np.float32)
    mat.diffuse_color=factor if tint is None else factor*tint
    tree=mat.node_tree
    link=tree.links.new
    bsdf=tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value=factor
    bsdf.inputs['Roughness'].default_value=pbr.get('roughnessFactor',1.)
    ext=spec.get('extensions',{})
    bsdf.inputs['IOR'].default_value=ext.get('KHR_materials_ior',{}).get('ior',1.5)
    assert pbr['metallicFactor']==0

    def node(kind,x,y):
        n=tree.nodes.new('ShaderNode'+kind)
        n.location=(x,y)
        return n

    if tint is not None:
        # glTF vertex attributes are linear multipliers. Storing the tint
        # per corner retains genuine discontinuities across the groove edge.
        assert not textured
        color=node('VertexColor',-890,320)
        color.layer_name='COLOR_0'
        mul=node('MixRGB',-510,320)
        mul.blend_type='MULTIPLY'
        mul.label='Pigment × vertex color'
        mul.inputs[0].default_value=1.
        mul.inputs[1].default_value=factor
        link(color.outputs['Color'],mul.inputs[2])
        link(mul.outputs['Color'],bsdf.inputs['Base Color'])
        tree.nodes.active=color
    if not textured: return mat

    def texture(info,y,space='Non-Color'):
        name,data=texture_bytes(info['index'])
        # Reuse identical image names across finishes. Red markings use finish-specific colors.
        # Keep only one packed copy, without loading the full pixel buffers.
        image=bpy.data.images.get(name)
        if image is None:
            image=bpy.data.images.new(name,width=1,height=1)
            image.source='FILE'
            image.filepath_raw='//textures/'+name
            image.pack(data=data,data_len=len(data))
            image.colorspace_settings.name=space
        else:
            assert image.colorspace_settings.name==space
            assert image.packed_file.data==data
        n=node('TexImage',-1090,y)
        n.image=image
        n.extension='EXTEND'
        return n

    color=texture(pbr['baseColorTexture'],320,'sRGB')
    source=color
    if not np.all(factor==1.):
        # Engraved ivory has a linear tint over its occlusion map.
        source=node('MixRGB',-510,320)
        source.blend_type='MULTIPLY'
        source.label='Resin × base color'
        source.inputs[0].default_value=1.
        source.inputs[1].default_value=factor
        link(color.outputs['Color'],source.inputs[2])
    link(source.outputs['Color'],bsdf.inputs['Base Color'])
    if 'KHR_materials_specular' in ext:
        # The flat face shares one IOR across resin and ink. The sRGB
        # specular tint preserves the paint's original reflectance.
        specular=ext['KHR_materials_specular']
        assert set(specular)=={'specularColorTexture'}
        tex=texture(specular['specularColorTexture'],-710,'sRGB')
        link(tex.outputs['Color'],bsdf.inputs['Specular Tint'])
    if 'normalTexture' in spec:
        info=spec['normalTexture']
        tex=texture(info,-360)
        normal=node('NormalMap',-550,-360)
        normal.inputs['Strength'].default_value=info.get('scale',1.)
        link(tex.outputs['Color'],normal.inputs['Color'])
        link(normal.outputs['Normal'],bsdf.inputs['Normal'])
    if 'metallicRoughnessTexture' in pbr:
        tex=texture(pbr['metallicRoughnessTexture'],-20)
        rgb=node('SeparateColor',-710,-20)
        link(tex.outputs['Color'],rgb.inputs[0])
        multiply=node('Math',-485,-20)
        multiply.operation='MULTIPLY'
        link(rgb.outputs['Green'],multiply.inputs[0])
        multiply.inputs[1].default_value=pbr.get('roughnessFactor',1.)
        link(multiply.outputs[0],bsdf.inputs['Roughness'])
    tree.nodes.active=color
    return mat

def read_tile(file):
    # The GLBs have one identity node each. Map face-forward XY coordinates
    # directly into the XY plane here so the back rests on the felt.
    buf=file.read_bytes()
    length=struct.unpack_from('<I',buf,12)[0]
    doc=json.loads(buf[20:20+length])
    base=28+length
    def texture_bytes(idx):
        image=doc['images'][doc['textures'][idx]['source']]
        assert image['mimeType']=='image/png'
        view=doc['bufferViews'][image['bufferView']]
        i=base+view.get('byteOffset',0)
        return image['name']+'.png',buf[i:i+view['byteLength']]

    def rows(idx):
        a=doc['accessors'][idx]
        view=doc['bufferViews'][a['bufferView']]
        dtype={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
        width={'VEC2':2,'VEC3':3,'VEC4':4,'SCALAR':1}[a['type']]
        i=base+view.get('byteOffset',0)+a.get('byteOffset',0)
        stride=np.dtype(dtype).itemsize
        data=np.ndarray((a['count'],width),dtype,buffer=buf,offset=i,
                        strides=(view.get('byteStride',width*stride),stride))
        if a.get('normalized'):
            data=data.astype(np.float32)/np.iinfo(dtype).max
        return data

    positions=[]; corners=[]; normals=[]; mats=[]; uv=[]
    mapped=bool(doc.get('images'))
    primitives=doc['meshes'][0]['primitives']
    colored=any('COLOR_0' in p['attributes'] for p in primitives)
    colors=[]
    tints={}
    offset=0
    for primitive in primitives:
        attr=primitive['attributes']
        xyz=rows(attr['POSITION'])
        ids=rows(primitive['indices']).ravel().astype(np.int32)
        positions.append(xyz)
        corners.append(ids+offset)
        offset+=len(xyz)
        normals.append(rows(attr['NORMAL'])[ids])
        mats.append(np.full(ids.size//3,primitive['material'],np.int32))
        if colored:
            rgba=np.ones((ids.size,4),np.float32)
            if 'COLOR_0' in attr:
                vals=rows(attr['COLOR_0'])
                rgba[:,:vals.shape[1]]=vals[ids]
                assert np.all(rgba[:,3]==1)
                # Solid mode shows the average tint, shader views the actual attribute.
                tints[primitive['material']]=rgba.mean(axis=0,dtype=np.float64)
            colors.append(rgba)
        if mapped:
            # glTF image rows start at the top. Blender UVs start at the bottom.
            coords=np.zeros((ids.size,2),np.float32)
            if 'TEXCOORD_0' in attr:
                coords[:]=rows(attr['TEXCOORD_0'])[ids]
                coords[:,1]=1.-coords[:,1]
            uv.append(coords)
    # Weld seams by position and keep the GLB split normals on face corners.
    # Only one model's staging arrays are live at a time.
    vertices,remap=np.unique(np.concatenate(positions),axis=0,return_inverse=True)
    loops=remap.ravel()[np.concatenate(corners)].astype(np.int32)
    mesh=bpy.data.meshes.new(file.stem)
    mesh.vertices.add(len(vertices))
    mesh.vertices.foreach_set('co',vertices.ravel())
    mesh.loops.add(len(loops))
    mesh.loops.foreach_set('vertex_index',loops)
    mesh.polygons.add(len(loops)//3)
    mesh.polygons.foreach_set('loop_start',np.arange(0,len(loops),3,dtype=np.int32))
    mesh.update(calc_edges=True)
    for idx,spec in enumerate(doc['materials']):
        mesh.materials.append(material(spec,file.stem,texture_bytes,tints.get(idx)))
    if colored:
        layer=mesh.color_attributes.new(name='COLOR_0',type='FLOAT_COLOR',domain='CORNER')
        layer.data.foreach_set('color',np.concatenate(colors).ravel())
    if mapped:
        layer=mesh.uv_layers.new(name='UVMap',do_init=False)
        layer.uv.foreach_set('vector',np.concatenate(uv).ravel())
    mesh.polygons.foreach_set('material_index',np.concatenate(mats))
    mesh.polygons.foreach_set('use_smooth',np.ones(len(mesh.polygons),bool))
    assert not mesh.validate(verbose=True)
    mesh.normals_split_custom_set(np.concatenate(normals).tolist())
    mesh.update()
    return mesh

def aim(ob,target):
    ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()

def place(ob,mm):
    ob.location=Vector(mm)*.001

def lamp(name,location,target,width,height,power,col):
    data=bpy.data.lights.new(name,'AREA')
    data.shape='RECTANGLE'
    data.size=width*.001
    data.size_y=height*.001
    data.energy=power
    data.color=col
    light=obj(name,data,rig)
    place(light,location)
    aim(light,Vector(target)*.001)
    return light

def felt():
    mesh=bpy.data.meshes.new('Table')
    mesh.from_pydata([(-1,-1,0),(1,-1,0),(1,1,0),(-1,1,0)],[],[(0,1,2,3)])
    ob=obj('Felt',mesh,rig)
    mat=bpy.data.materials.new('Felt  ·  bottle green')
    mat.diffuse_color=(.012,.077,.060,1)
    tree=mat.node_tree
    nodes=tree.nodes
    bsdf=nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value=.88
    bsdf.inputs['Specular IOR Level'].default_value=.13
    def node(kind,x,y):
        p=nodes.new('ShaderNode'+kind)
        p.location=(x,y)
        return p
    uv=node('TexCoord',-1050,10)
    noise=node('TexNoise',-800,10)
    tree.links.new(uv.outputs['Object'],noise.inputs['Vector'])
    noise.inputs['Scale'].default_value=9100
    noise.inputs['Roughness'].default_value=.65
    noise.inputs['Detail'].default_value=2
    ramp=node('ValToRGB',-550,20)
    lo,hi=ramp.color_ramp.elements
    lo.position=.22;hi.position=.78
    lo.color=(.003,.021,.019,1);hi.color=(.022,.107,.085,1)
    tree.links.new(noise.outputs['Fac'],ramp.inputs[0])
    tree.links.new(ramp.outputs[0],bsdf.inputs['Base Color'])
    bump=node('Bump',-240,-180)
    bump.inputs['Strength'].default_value=.29
    bump.inputs['Distance'].default_value=.000045
    tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
    tree.links.new(bump.outputs[0],bsdf.inputs['Normal'])
    mesh.materials.append(mat)


red_x=102.2
dotted_x=127.

def layout():
    # A wider gap separates the two red-five columns from the nine ranks.
    for row,suit in enumerate("mps"):
        y=(1.5-row)*37
        for col,rank in enumerate("123456789"):
            yield rank+suit,(col*24.8-127,y,8)
        yield "0"+suit,(red_x,y,8)
        yield "0"+suit+"-dotted",(dotted_x,y,8)
    for col,rank in enumerate("1234567"):
        yield rank+"z",((col-3)*24.8,-1.5*37,8)

felt()
cam=obj('Camera',bpy.data.cameras.new('Studio ortho'),rig)
cam.data.type='ORTHO'
cam.data.clip_start=.0001
cam.data.clip_end=3.
cam.data.ortho_scale=.294
cam.data.shift_y=.004/.294
place(cam,(0,-119,415))
aim(cam,(0,0,.008))
lamp('Long softbox',(-380,210,430),(-18,0,10),225,240,6.6,(1,.945,.86))
lamp('Edge strip',(350,-110,301),(47,0,10),198,36,2.72,(.86,.92,1))
lamp('Front bounce',(-15,-290,196),(0,0,8),345,108,1.15,(1,.955,.91))
lamp('Rim strip',(0,350,195),(0,0,14),420,30,1.85,(1,.99,.95))
lamp('Left glint',(-350,64,63),(0,0,16),195,27,1.58,(1,.98,.94))
lamp('Lip glint',(0,-320,10),(0,0,16),405,51,.6,(1,.98,.95))

# Separate catalogue labels from the selectable tiles. Only camera rays
# see these, so they cast no shadows and never appear in reflections.
text=bpy.data.materials.new('Captions  ·  warm white')
tree=text.node_tree
tree.nodes.remove(tree.nodes['Principled BSDF'])
emission=tree.nodes.new('ShaderNodeEmission')
emission.inputs['Color'].default_value=(1.,.97,.85,1)
emission.inputs['Strength'].default_value=4.
tree.links.new(emission.outputs['Emission'],tree.nodes['Material Output'].inputs['Surface'])

def caption(group,title,x,align,size):
    font=bpy.data.curves.new(title,'FONT')
    font.body=title
    font.align_x=align
    font.align_y='CENTER'
    font.size=size*.001
    font.materials.append(text)
    label=obj(title,font,group)
    label.parent=cam
    place(label,(x,79.5,-250))
    label.visible_shadow=label.visible_diffuse=label.visible_glossy=False
    label.visible_transmission=label.visible_volume_scatter=False

catalogues={}
for finish,title in finishes.items():
    if test and finish not in selected: continue
    scene=studio if finish=='engraved' else bpy.data.scenes.new(title)
    setup(scene)
    scene.camera=cam
    scene['finish']=finish
    scene.render.filepath='//'+finish+'.png'
    tiles=bpy.data.collections.new(title+'  ·  40 tiles')
    labels=bpy.data.collections.new(title+'  ·  Captions')
    scene.collection.children.link(tiles)
    scene.collection.children.link(labels)
    caption(labels,'Japanese mahjong    /    '+title,-137.5,'LEFT',4.65)
    caption(labels,'Red fives',red_x,'CENTER',3.95)
    caption(labels,'Dotted',dotted_x,'CENTER',3.95)
    for code,position in layout():
        name=code+'-'+finish
        ob=obj(name,read_tile(ROOT/'models'/(name+'.glb')),tiles)
        place(ob,position)
        ob['finish']=finish
        ob['code']=code
        ob['tile']=ElementTree.parse(ARTWORK/(code+'.svg')).getroot()[0].text
    catalogues[finish]=scene
    print('Built',title,len(tiles.objects),'tiles,',len(bpy.data.images),'image blocks',flush=True)

# Keep the engraved catalogue active. The scene selector switches all
# 40 tiles in one step. All four scenes share the camera, lights and felt.
bpy.context.window.scene=catalogues.get('engraved',next(iter(catalogues.values())))
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        view=area.spaces.active
        view.clip_start=.0001
        view.clip_end=5.
        view.overlay.show_overlays=False
        view.shading.color_type='TEXTURE'
        view.region_3d.view_distance=.326
        view.region_3d.view_location=(0,.0035,.008)
        view.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
        view.region_3d.view_perspective='ORTHO'
# Factory workspaces can store an absolute home path in the file browser.
# Clear the full fixed-size buffer, then point the browser at the blend.
for screen in bpy.data.screens:
    for area in screen.areas:
        for space in area.spaces:
            if space.type=='FILE_BROWSER' and space.params:
                space.params.directory=b'/'*1023
                space.params.directory=b'//'
bpy.context.preferences.filepaths.save_version=0
if not test:
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'mahjong-tiles.blend'),compress=True)

for finish in dict.fromkeys(selected):
    scene=catalogues[finish]
    filename=finish
    if test: filename='draft' if len(selected)==1 else filename+'-draft'
    scene.render.filepath=str(ROOT/(filename+'.png'))
    bpy.ops.render.render(scene=scene.name,write_still=True)
