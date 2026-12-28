"""Project the engraved GLBs onto one blank, UV-mapped mahjong tile.
All dimensions in millimetres. The PNGs encode procedural material data.
"""
import json
import struct
import numpy as np
from PIL import Image
from mesh import (RED_PROFILES, red_pigment, CODES, Solid, ROOT, W, H, TOP, MATS, FLAT_ROUGHNESS, body, linear, norm)

WIDTH, HEIGHT = 960, 1280
SS = 3  # samples per axis
NAMES = tuple(FLAT_ROUGHNESS)

def painted_triangles(code):
    raw = (ROOT/'models'/f'{code}-engraved.glb').read_bytes()
    end = 20 + struct.unpack_from('<I', raw, 12)[0]
    gltf = json.loads(raw[20:end])
    def values(i):
        acc = gltf['accessors'][i]
        view = gltf['bufferViews'][acc['bufferView']]
        offset = end+8+view.get('byteOffset',0)+acc.get('byteOffset',0)
        dtype = {5126:'<f4', 5123:'<u2', 5125:'<u4'}[acc['componentType']]
        count = acc['count'] * (3 if acc['type']=='VEC3' else 1)
        return np.frombuffer(raw, dtype=dtype, count=count, offset=offset).reshape(-1,3)
    for part in gltf['meshes'][0]['primitives']:
        mat = gltf['materials'][part['material']]['name']
        if mat not in NAMES[1:]:
            continue
        xyz = values(part['attributes']['POSITION']).astype(float)*1000
        ns = values(part['attributes']['NORMAL'])
        tri = values(part['indices'])
        yield NAMES.index(mat), xyz[tri], ns[tri]

def rasterize(code):
    # Sample the actual carved triangles under orthographic projection.
    # Barycentric interpolation preserves smooth shading at stroke junctions.
    h, w = HEIGHT*SS, WIDTH*SS
    ink = np.zeros((h,w), np.uint8)
    field = np.zeros((h,w,4), np.float32)
    for color, xyz, ns in painted_triangles(code):
        xy = (.5 + xyz[:,:,:2]*[1/W,-1/H])*[w,h] - .5
        lo = np.ceil(xy.min(axis=1)).astype(int)
        hi = np.floor(xy.max(axis=1)).astype(int)
        assert np.all(lo>=0) and np.all(hi<[w,h])
        # Bin the bounding boxes by size to vectorize many triangles at once.
        span = np.maximum(1,hi-lo+1)
        sizes = 1 << np.ceil(np.log2(span)).astype(int)
        data = np.concatenate([ns,TOP-xyz[:,:,2:]],axis=-1)
        for nx,ny in np.unique(sizes,axis=0):
            ids = np.flatnonzero((sizes[:,0]==nx)&(sizes[:,1]==ny))
            gy,gx = np.mgrid[0:ny,0:nx].reshape(2,-1)
            step = max(1,300000//(nx*ny))
            for start in range(0,len(ids),step):
                k = ids[start:start+step]
                a,b,c = xy[k].transpose(1,0,2)
                x,y = lo[k,0,None]+gx,lo[k,1,None]+gy
                rx,ry = x-a[:,0,None],y-a[:,1,None]
                u,v = (b-a).T[:,:,None]
                s,t = (c-a).T[:,:,None]
                det = u*t-v*s
                assert np.all(det<0)
                p,q = (rx*t-ry*s)/det,(ry*u-rx*v)/det
                rows,cols = np.nonzero((p>=-1e-9)&(q>=-1e-9)&(p+q<=1+1e-9))
                P,Q = p[rows,cols,None],q[rows,cols,None]
                A,B,C = data[k[rows]].transpose(1,0,2)
                coord = y[rows,cols],x[rows,cols]
                ink[coord] = color
                field[coord] = A+(B-A)*P+(C-A)*Q
    return ink,field

def srgb(linear_rgb):
    return np.where(linear_rgb<=.0031308,12.92*linear_rgb,
                    1.055*linear_rgb**(1/2.4)-.055)

def write_map(stem, pixels):
    rgb = np.rint(np.clip(pixels,0,1)*255).astype(np.uint8)
    Image.fromarray(rgb).save(ROOT/'textures'/f'{stem}.png',compress_level=7)

def project(code):
    ink,field = rasterize(code)
    active = ink!=0
    colors = np.array([linear(MATS[key][0])[:3] for key in NAMES],np.float32)
    painted = field[active]
    ns = norm(painted[:,:3])
    mapped = colors[ink]
    def resolve(x):
        return x.reshape(HEIGHT,SS,WIDTH,SS,3).mean(axis=(1,3))
    # Filter antialiasing samples in linear light before sRGB encoding.
    # Each red material has its own coverage. Leave all non-red samples
    # untouched, including those sharing an antialiased edge with red.
    if code in RED_PROFILES:
        mats=('Vermilion','Burgundy') if code=='1s' else ('Vermilion',)
        masks={mat:ink==NAMES.index(mat) for mat in mats}
        assert all(mask.any() for mask in masks.values())
        for finish,suffix in [('textured','-color'),('normal','-normal-color')]:
            for mat,mask in masks.items():
                mapped[mask]=linear(red_pigment(code,mat,finish))[:3]
            write_map(code+suffix,srgb(resolve(mapped)))
    else:
        write_map(code+'-color',srgb(resolve(mapped)))
    mapped[:] = [0,0,1]
    mapped[active] = ns
    write_map(code+'-normal',.5+.5*norm(resolve(mapped)))
    # glTF packed channels: R unused (white), G roughness, B metallic.
    mapped[:] = [1,FLAT_ROUGHNESS['Ivory'],0]
    mapped[active] = [1,.335,0]
    write_map(code+'-roughness',resolve(mapped))
    # Preserve the matte finish. Only color and roughness vary across the
    # flat texture, with no grooves in the mesh or surface normals.
    matte = np.array([FLAT_ROUGHNESS[name] for name in NAMES],np.float32)
    mapped[:,:,1] = matte[ink]
    write_map(code+'-matte-roughness',resolve(mapped))

def blank():
    solid = Solid()
    face = body(solid,compact=True)
    solid.planar(face,'Face',TOP)
    return solid
