"""Finish the tile body after pigment calibration.

The face of each planar model contains both ink and exposed resin. Recover
paint coverage from the original supersampling grid for Flat and Normal
and the fitted SVG for Baked. Only the uncovered fraction takes the body
color and polish. The engraved mesh already separates these materials.
"""
from io import BytesIO
from pathlib import Path
import json
import struct

import numpy as np
from PIL import Image

import bake
import finishes as finish
import mesh

PROFILE = json.loads(Path(__file__).with_name('resin.json').read_text())
RESIN = PROFILE['Ivory']
GAIN = np.array(RESIN['multiplier'], dtype='f')


def split(path):
    blob = path.read_bytes()
    tag, version, length, n, kind = struct.unpack_from('<4sIIII', blob)
    assert (tag,version,length,kind) == (b'glTF',2,len(blob),0x4e4f534a)
    doc = json.loads(blob[20:20+n])
    body = blob[n+28:]
    assert struct.unpack_from('<II',blob,n+20) == (len(body),0x004e4942)
    views = [body[v['byteOffset']:v['byteOffset']+v['byteLength']] for v in doc['bufferViews']]
    return doc, views


def pack(doc, views):
    body = bytearray()
    for view, data in zip(doc['bufferViews'], views, strict=True):
        view.update(byteOffset=len(body),byteLength=len(data))
        body.extend(data)
        body.extend(bytes(-len(body)%4))
    doc['buffers'][0]['byteLength'] = len(body)
    meta = json.dumps(doc,separators=(',',':')).encode()
    meta += b' '*(-len(meta)%4)
    return (struct.pack('<4sIIII',b'glTF',2,28+len(meta)+len(body),len(meta),0x4e4f534a)
            + meta + struct.pack('<II',len(body),0x004e4942) + body)


def png(pixels):
    data = BytesIO()
    Image.fromarray(np.rint(pixels).clip(0,255).astype('u1')).save(data,'PNG',compress_level=7)
    return data.getvalue()


def read(data):
    with Image.open(BytesIO(data)) as im:
        return np.asarray(im)


def texture(doc, ref):
    return doc['images'][doc['textures'][ref['index']]['source']]['bufferView']


def add_map(doc, views, name, pixels):
    slot = {'index':len(doc['textures'])}
    doc['textures'].append({'source':len(doc['images']),'sampler':0})
    doc['images'].append({'bufferView':len(views),'name':name,'mimeType':'image/png'})
    doc['bufferViews'].append({'buffer':0})
    views.append(png(pixels))
    return slot


def projection(folder, code):
    doc, views = split(folder/f'{code}-textured.glb')
    ref = doc['materials'][-1]['pbrMetallicRoughness']['metallicRoughnessTexture']
    g = read(views[texture(doc,ref)])[:,:,1].astype('f')
    n = bake.SS**2
    base = mesh.FLAT_ROUGHNESS['Ivory']
    ink = mesh.FLAT_ROUGHNESS['Indigo']
    cover = np.rint(n*(g/255-base)/(ink-base))/n
    assert np.array_equal(np.rint(255*(base+(ink-base)*cover)), g)
    return cover


def tint(rgb):
    return 255*bake.srgb(finish.linear(rgb)*GAIN)


def reflectance(ior):
    return ((ior-1)/(ior+1))**2


def change_face(doc, views, code, kind, cover, ivory):
    face = doc['materials'][-1]
    name = face['name']
    assert name == f'{code}-{kind}'
    pbr = face['pbrMetallicRoughness']
    slot = texture(doc,pbr['baseColorTexture'])
    old = read(views[slot])
    # Recompose only the unpainted fraction, in the space used by each
    # original generator. Fully painted texels retain their exact bytes.
    unpainted = 1-cover
    if kind == 'baked':
        result = old + unpainted[:,:,None]*(tint(ivory)-ivory)
    else:
        linear = finish.linear(old)+unpainted[:,:,None]*finish.linear(ivory)*(GAIN-1)
        result = 255*bake.srgb(linear.clip(0,1))
    views[slot] = png(result)
    assert np.array_equal(read(views[slot])[cover==1], old[cover==1])

    # Project paint roughness over polished resin with the same coverage.
    rough = np.empty(old.shape,'u1')
    rough[:,:,:] = (255,0,0)
    if kind == 'baked':
        paint = pbr['roughnessFactor']
    else:
        rslot = texture(doc,pbr['metallicRoughnessTexture'])
        g = read(views[rslot])[:,:,1]
        if kind == 'normal':
            # Circle grooves and character strokes have different red paints.
            # At a partially covered texel the two roughness values may round
            # to the same 8-bit value. Preserve the original whenever possible.
            blue = finish.roughness('Indigo', False)
            red = .335 if code[1] == 'p' else finish.roughness('Vermilion', False)
            base = mesh.FLAT_ROUGHNESS['Ivory'] * unpainted
            paint = np.where(g == np.rint(255*(base+blue*cover)), blue, red)
        else:
            paint = mesh.FLAT_ROUGHNESS['Indigo']
        assert np.array_equal(np.rint(255*(mesh.FLAT_ROUGHNESS['Ivory']*unpainted+paint*cover)), g)
    rough[:,:,1] = np.rint(255*(RESIN['roughness']*unpainted+paint*cover))
    if kind == 'baked':
        pbr['roughnessFactor'] = 1.
        pbr['metallicRoughnessTexture'] = add_map(doc,views,name+'-roughness',rough)
    else:
        assert np.array_equal(rough[:,:,1][cover==1],g[cover==1])
        views[rslot] = png(rough)

    # A glTF surface has one IOR. Its specular-color texture restores
    # the original paint F0 response without modifying grazing reflectance.
    ratio = reflectance(1.5)/reflectance(RESIN['ior'])
    spec = np.broadcast_to((255*bake.srgb(unpainted+cover*ratio))[:,:,None],old.shape)
    face['extensions'] = {
        'KHR_materials_ior':{'ior':RESIN['ior']},
        'KHR_materials_specular':{'specularColorTexture':add_map(doc,views,name+'-specular',spec)}
    }
    doc['extensionsUsed'].append('KHR_materials_specular')


def materialize(source, target, code, kind, cover=None, ivory=None):
    original = source/f'{code}-{kind}.glb'
    doc, views = split(original)
    doc['extensionsUsed'] = ['KHR_materials_ior']
    for m in doc['materials']:
        key = m['name']
        if key not in PROFILE:
            continue
        p = PROFILE[key]
        pbr = m['pbrMetallicRoughness']
        rgb = (p['albedo'] if 'albedo' in p else
               [x*y for x,y in zip(p['multiplier'],pbr['baseColorFactor'])])
        pbr.update(baseColorFactor=rgb+[1.],roughnessFactor=p['roughness'])
        m['extensions'] = {'KHR_materials_ior':{'ior':p['ior']}}
    if kind != 'engraved':
        change_face(doc,views,code,kind,cover,ivory)
    (target/original.name).write_bytes(pack(doc, views))


def apply(work, target, codes):
    source = work/'models'
    fade = finish.shoulder_mask()
    for code in codes:
        materialize(source, target, code, 'engraved')
        coverage = projection(source, code)
        materialize(source, target, code, 'textured', coverage, finish.IVORY)
        if code == '5z':
            # White dragon has the same face mapping as the other tiles.
            mask = coverage
            baked = normal = finish.IVORY
        else:
            def alpha(suffix):
                data = np.fromfile(work/(code+suffix), np.uint8)
                return data.reshape(finish.H, finish.W, 4)[:,:,3].astype('f')/255
            base, mask = alpha('.face'), alpha('.ink')
            if code.endswith('p'):
                baked = finish.adjust(finish.circle_ivory(base, fade), base)
                normal = finish.adjust(finish.circle_ivory(coverage, fade), coverage)
            else:
                normal = baked = finish.ivory_layer(base, fade)
        materialize(source, target, code, 'baked', mask, baked)
        materialize(source, target, code, 'normal', coverage, normal)
        print(code, 'resin body applied', flush=True)
