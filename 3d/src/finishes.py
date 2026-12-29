"""Finish the 3D paint and engraved ivory using the 2D contours and projected cut profiles."""
from pathlib import Path
import struct
import json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
import bake
import mesh

W,H = bake.WIDTH,bake.HEIGHT
IVORY = np.array([255,250,240],dtype='f')
RED = json.loads(Path(__file__).with_name('tones.json').read_text())


def shoulder_mask():
    """Signed distance inside the flat portion of the face, before the roll."""
    x = abs(np.arange(W, dtype='f')+.5-W/2)*mesh.W/W
    y = abs(np.arange(H, dtype='f')+.5-H/2)*mesh.H/H
    radius = mesh.CORNER-mesh.SIDE[0]
    dx = x[None,:] - (mesh.W/2-mesh.SIDE[0]-radius)
    dy = y[:,None] - (mesh.H/2-mesh.END[0]-radius)
    distance = radius-np.hypot(dx.clip(min=0),dy.clip(min=0))
    t = np.clip((distance-.045)/.49,0,1)
    return t*t*(3-2*t)


def save(stem, rgb):
    pixels = np.clip(np.rint(rgb),0,255).astype('uint8')
    Image.fromarray(pixels).save((mesh.ROOT/'textures')/(stem+'.png'),compress_level=7)


def read(code,kind):
    with Image.open(mesh.ROOT/'textures'/f'{code}-{kind}.png') as image:
        return np.array(image)


def linear(rgb):
    s = np.asarray(rgb,dtype='f')/255
    return np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4)


def smooth(t):
    t = np.clip(t,0,1)
    return t*t*(3-2*t)


def ivory_layer(coverage,fade):
    # The non-pinzu SVGs use 27.5% opacity and a 2.05 unit falloff.
    # A disc rolling in from the open ivory distinguishes exterior stroke
    # edges from tight gaps. Ease the transition at the mouths of counters.
    mm = mesh.W/W
    d = ndi.distance_transform_edt(coverage<.5)*mm
    open_gap = ndi.distance_transform_edt(d<.8)*mm
    enclosed = smooth((open_gap-.81)/.36)
    outside = .32*np.exp(-.5*(np.maximum(0,d-.5*mm)/.155)**2)
    weight = outside+(1-outside)*enclosed
    alpha = .275*ndi.gaussian_filter(coverage,2.05*W/120)*fade
    # Inverse response of the original viewer near white.
    red = 246 - (255-23)*alpha + 9*(-np.expm1(-alpha/.090))
    base = np.interp(red,[104,122,140,158,175,193,210,228,238,243,246],
                         [96,112,128,144,160,176,192,208,224,240,255])
    t = np.minimum(alpha/.26,1)
    shaded = np.stack([base,base-5+4*t,base-15+13*t],-1)
    return (IVORY + weight[:,:,None]*(shaded-IVORY)).astype('f')


def red_profile(code, is_train=False):
    if is_train:
        return RED['train']
    code=code[:2]
    return RED['manzu' if code[1]=='m' and code!='0m' else code]


def red_groups(code, rows, sel):
    # Texture rows run top to bottom. The peacock's train is above the bird.
    if code=='1s':
        yield sel & (rows < H/2), red_profile(code,True)
        sel = sel & (rows >= H/2)
    if sel.any():
        yield sel, red_profile(code)


def baked(code,tile,face,ink,ivory):
    # Use the engraved SVG's exact contour layers. Compensate only for
    # the matte material's response to the standard front lighting.
    hit = ink[:,:,3]>0
    a = ink[hit,3:].astype('f')/255
    color = ink[hit,:3].astype('f')/a
    red = face[hit,0]>face[hit,1]
    for region,params in red_groups(code,np.nonzero(hit)[0],red):
        color[region] = color[region]*params['baked']+[1,0,0]
    dark = color[~red]
    wall = np.clip((66-dark[:,1:2])/34,0,1)
    color[~red] = dark*[.95,.97,.98] - [10,8,8] - wall*[9,8,4]
    pixels = ivory.copy()
    pixels[hit] += a*(np.clip(color,0,255)-pixels[hit])
    stem = code+'-baked'
    save(stem,pixels)
    tile.export(stem,mesh.FLAT_ROUGHNESS,{'color':stem})


# Pigment on steep walls and on the gently curved floor. The angle of
# the key light is not part of these tints. Highlights remain mobile.
PROFILES = {
    ('letter','Indigo'):  ([11,28,42],[37,51,61]),
    ('letter','Emerald'): ([9,46,44],[35,85,76]),
    ('bamboo','Indigo'):  ([19,36,50],[92,106,119]),
    ('bamboo','Emerald'): ([11,64,55],[92,115,113]),
}


def pigment(code,mat,z,engraved):
    family = 'bamboo' if code[1]=='s' else 'letter'
    low,high = (np.array(v,dtype='f') for v in PROFILES[family,mat])
    t = smooth((z-.705)/.295)[:,None]
    rgb = low + (high-low)*t
    if engraved:
        rgb += [4,3,3]
    return linear(rgb)


def roughness(mat,engraved):
    if mat in ('Vermilion','Burgundy'):
        return .295 if engraved else .395
    return .31 if engraved else .415


def normal(code,tile,ivory):
    # The original 3x3 projection stores paint coverage in the G channel.
    # Composite the new ivory in linear light to preserve antialiased tips.
    rough = read(code,'roughness')
    matte = mesh.FLAT_ROUGHNESS['Ivory']
    count = bake.SS**2
    coverage = np.rint(count*(matte-rough[:,:,1].astype('f')/255)/(matte-.335))/count
    assert coverage.min()==0 and coverage.max()==1
    active = coverage>0
    amount = coverage[active,None]
    old = read(code,'normal-color' if code in mesh.RED_PROFILES else 'color')
    mapped = linear(ivory)
    base = linear(old[active]) - (1-amount)*linear(IVORY)
    # Classify the painted subsamples of edge texels in linear color.
    samples = base/amount
    palette = [('Indigo',[21,46,60]), ('Emerald',[17,83,68]), ('Vermilion',[156,48,52])]
    ids = np.argmin(np.stack([np.sum((samples-linear(rgb))**2,1) for _,rgb in palette]),axis=0)
    nz = read(code,'normal')[:,:,2][active]/127.5-1
    nz[amount[:,0]<1] = 0
    g = np.empty(len(ids),dtype='f')
    for i,(mat,_) in enumerate(palette):
        sel = ids==i
        g[sel] = roughness(mat,False)
        if mat!='Vermilion':
            base[sel] = pigment(code,mat,nz[sel],False)*amount[sel]
        elif sel.any():
            for region,params in red_groups(code,np.nonzero(active)[0],sel):
                rgb = bake.srgb(samples[region].clip(0,1))*255
                base[region] = linear((rgb+params['normal']).clip(0,255))*amount[region]
    rough[active,1] = np.rint(255*(matte+(g-matte)*amount[:,0]))
    mapped[active] = base + (1-amount)*mapped[active]
    save(code+'-normal-color',255*bake.srgb(mapped.clip(min=0)))
    save(code+'-roughness',rough)
    tile.export(code+'-normal',mesh.FLAT_ROUGHNESS,{
        'color':code+'-normal-color','normal':code+'-normal','roughness':code+'-roughness'})


def circle_ivory(coverage, fade):
    # The SVG shadow is a centered 2.2-unit blur, #171922 at opacity .49.
    # The neutral tone mapper compresses changes near white. Invert its
    # shoulder using a grey ramp rendered on this blank under the front light.
    alpha = .49*ndi.gaussian_filter(coverage,2.2*W/120)*fade
    red = 246 - (255-23)*alpha + 9*(-np.expm1(-alpha/.090))
    base = np.interp(red, [104,122,140,158,175,193,210,228,238,243,246],
                          [96,112,128,144,160,176,192,208,224,240,255])
    # Ramp back to the exact #FFFAF0 of the unmodified shoulders.
    t = np.minimum(alpha/.26, 1)
    return np.stack([base,base-5+4*t,base-15+13*t],-1).astype('f')


def circle_pigment(rgb, is_red, code):
    # Approximate the inverse response of the existing matte material.
    # Near black the specular floor prevents a perfect inverse.
    red = rgb[is_red]
    # The fraction of glints inside a fully covered mark varies with its
    # size. Keep the average front-view red tied to the approved Baked 中.
    red *= {
        '1p':(.871,.716,.755), '9p':(.871,.728,.767),
        '0p':(.877,.752,.794), '7p':(.876,.781,.816),
        '6p':(.877,.795,.823),
    }.get(code[:2],(.879,.778,.813))
    red += [1,0,0]
    rgb[is_red] = red
    blue = rgb[~is_red]
    # Darken only the walls. The lighter reflections need a neutral tint.
    wall = np.clip((66-blue[:,1:2])/34,0,1)
    blue = blue*[.95,.97,.98] - [2,6,6] - wall*[11,8,4]
    rgb[~is_red] = blue
    return np.clip(rgb,0,255)


def outside(coverage):
    # The unpainted regions open to the edge and the diamond gaps between
    # linked pips can all accommodate a 0.8 mm radius disc. The enclosed
    # ivory within a pip cannot, even in the large designs on 1p and 2p.
    free = coverage < .5
    labels, count = ndi.label(free)
    mm = mesh.W/bake.WIDTH
    dist = ndi.distance_transform_edt(free)*mm
    open_space = ndi.maximum(dist, labels, index=np.arange(count+1)) > .8
    exterior = ndi.binary_dilation(open_space[labels], iterations=2)
    return exterior, np.maximum(0,dist-.5*mm)


def adjust(base, coverage, strength=.32, radius=.155):
    # Narrow the falloff on the open side of the outer contour. Keep the
    # approved shading between concentric circles, petals and hubs unchanged.
    exterior, dist = outside(coverage)
    keep = strength * np.exp(-.5*(dist[exterior]/radius)**2)
    ivory = np.array([255,250,240],dtype='f')
    base[exterior] = ivory + (base[exterior]-ivory)*keep[:,None]
    return base


def circle_baked(code, tile, work, fade):
    # Use the original vector coverage, fitted outlines and engraved paint.
    def raster(suffix):
        return np.fromfile(work/(code+suffix),dtype=np.uint8).reshape(bake.HEIGHT,bake.WIDTH,4)
    face, ink = raster('.face'), raster('.ink')
    coverage = face[:,:,3].astype('f')/255
    base = adjust(circle_ivory(coverage,fade),coverage)
    hit = ink[:,:,3]>0
    a = ink[hit,3:].astype('f')/255
    red = face[hit,0]>face[hit,1]
    color = circle_pigment(ink[hit,:3].astype('f')/a,red,code)
    base[hit] += a*(color-base[hit])
    stem = code+'-baked'
    save(stem,base)
    tile.export(stem,mesh.FLAT_ROUGHNESS,{'color':stem})


def layers(code, fade):
    # Each of the nine projection samples is either paint or ivory. The
    # roughness channel carries the same coverage as the real groove mesh.
    rough = read(code,'roughness')[:,:,1].astype('f')
    samples = bake.SS**2
    coverage = np.rint(samples*(mesh.FLAT_ROUGHNESS['Ivory']-rough/255)/
                       (mesh.FLAT_ROUGHNESS['Ivory']-.335))/samples
    assert coverage.min()==0 and coverage.max()==1
    return coverage, circle_ivory(coverage,fade)


def indigo(z, engraved=False):
    # A light-independent tint on the gently sloped floor, darker on the
    # steep walls. No light direction, cast shadow or specular glint is stored.
    t = np.clip((z-.55)/.45,0,1)
    t = t*t*(3-2*t)
    if engraved:
        return linear(np.array([29,42,57]) + t[:,None]*[69,68,64])
    return linear(np.array([22,36,50]) + t[:,None]*[70,68,64])


def circle_normal(code, tile, coverage, ivory):
    # Change only the exposed ivory, including fractional edge coverage.
    # The original map is antialiased in linear light.
    kind = 'normal-color' if code in mesh.RED_PROFILES else 'color'
    colors = read(code,kind)
    mapped = linear(colors)
    mapped += (1-coverage[:,:,None])*(linear(ivory)-linear(np.array([255,250,240])))
    # In the existing 3x3 supersampled palette, even one red sample
    # puts R at least nine values above G. The red five has no indigo.
    blue = (coverage>0)&(colors[:,:,0].astype(int)-colors[:,:,1]<=6)
    assert blue.any()==(code[:2]!='0p')
    if blue.any():
        with Image.open(mesh.ROOT/'tint'/'textures'/(code+'-normal.png')) as image:
            n = np.array(image)[:,:,2][blue]/127.5-1
        # The outermost antialiasing texels mix wall normals with ivory.
        # Use the wall tint on those samples, keeping the edge clear.
        n[coverage[blue]<1]=0.
        mapped[blue] += coverage[blue,None]*(indigo(n)-linear(np.array([21,46,60])))
    save(code+'-normal-color',255*bake.srgb(mapped.clip(min=0)))
    # A slightly broader reflection on the dark walls avoids the thin
    # streaks breaking up into pinpricks when viewed at playing size.
    rough = read(code,'roughness')
    matte = mesh.FLAT_ROUGHNESS['Ivory']
    rough[blue,1] = np.rint(255*(matte+(.415-matte)*coverage[blue]))
    save(code+'-roughness',rough)
    tile.export(code+'-normal',mesh.FLAT_ROUGHNESS,{
        'color':code+'-normal-color','normal':code+'-normal','roughness':code+'-roughness'})


def engraved(code, ivory):
    # Keep every original primitive in the machined tile. Only the ivory
    # receives a UV set. Each groove still has its own real walls and floor.
    stem = code+'-engraved'
    raw = (mesh.ROOT/'models'/(stem+'.glb')).read_bytes()
    end = 20 + struct.unpack_from('<I',raw,12)[0]
    doc = json.loads(raw[20:end])
    buf = bytearray(raw[end+8:])
    def append(data, **extra):
        view = {'buffer':0,'byteOffset':len(buf),'byteLength':len(data),**extra}
        index = len(doc['bufferViews'])
        doc['bufferViews'].append(view)
        buf.extend(data)
        buf.extend(bytes(-len(buf)%4))
        return index

    material = next(i for i,m in enumerate(doc['materials']) if m['name']=='Ivory')
    part = next(p for p in doc['meshes'][0]['primitives'] if p['material']==material)
    attrs = part['attributes']
    acc = doc['accessors'][attrs['POSITION']]
    view = doc['bufferViews'][acc['bufferView']]
    xyz = np.frombuffer(raw, dtype='<f4',count=3*acc['count'],
                        offset=end+8+view.get('byteOffset',0)+acc.get('byteOffset',0)).reshape(-1,3)
    # The shoulder mask reaches zero before the edge of the flat face.
    uv = .5 + xyz[:,:2]*[1000/mesh.W,-1000/mesh.H]
    attrs['TEXCOORD_0'] = len(doc['accessors'])
    doc['accessors'].append({
        'bufferView':append(uv.clip(0,1).astype('<f4').tobytes(), target=34962),
        'componentType':5126,'count':len(xyz),'type':'VEC2'})
    name = code+'-ivory'
    # Compensate for the carved blank's glossier ivory. Near the edge
    # the whole adjustment falls off to zero with the soft shadow.
    lift = 4*np.clip((255-ivory[:,:,:1])/39,0,1)
    save(name,ivory+lift)
    doc['images'] = [{'name':name,'mimeType':'image/png',
                      'bufferView':append(((mesh.ROOT/'textures')/(name+'.png')).read_bytes())}]
    doc['samplers'] = [{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}]
    doc['textures'] = [{'source':0,'sampler':0}]
    pbr = doc['materials'][material]['pbrMetallicRoughness']
    pbr.update(baseColorFactor=[1.,1.,1.,1.],baseColorTexture={'index':0})

    # Store the slope profile as linear vertex colors on the actual
    # carved walls. Scale by the maximum tint for precise dark 8-bit colors.
    for part in doc['meshes'][0]['primitives']:
        mat = doc['materials'][part['material']]
        key = mat['name']
        if code[1]!='p' and key in ('Vermilion','Burgundy'):
            pbr = mat['pbrMetallicRoughness']
            pbr['roughnessFactor'] = roughness(key,True)
            rgb = bake.srgb(np.array(pbr['baseColorFactor'][:3]))*255
            delta = red_profile(code,key=='Burgundy')['engraved']
            pbr['baseColorFactor'][:3] = linear((rgb+delta).clip(0,255)).tolist()
        if key not in ('Indigo','Emerald'):
            continue
        attrs = part['attributes']
        acc = doc['accessors'][attrs['NORMAL']]
        view = doc['bufferViews'][acc['bufferView']]
        if code[1]=='p':
            # The two fields have identical XY locations and topology. The
            # normal in the tint field is used only to select a paint color.
            source=(mesh.ROOT/'tint'/'models'/(stem+'.glb')).read_bytes()
            start=28+struct.unpack_from('<I',source,12)[0]
            color=lambda z:indigo(z,True)
            gloss=.295
        else:
            source,start=raw,end+8
            color=lambda z:pigment(code,key,z,True)
            gloss=roughness(key,True)
        normals = np.frombuffer(source,dtype='<f4',count=3*acc['count'],
            offset=start+view.get('byteOffset',0)+acc.get('byteOffset',0)).reshape(-1,3)
        tint = color(normals[:,2])
        peak = color(np.ones(1))[0]
        rgba = np.full((len(normals),4),255,dtype='u1')
        rgba[:,:3] = np.rint(255*tint/peak)
        attrs['COLOR_0'] = len(doc['accessors'])
        doc['accessors'].append({'bufferView':append(rgba.tobytes(),target=34962),
            'componentType':5121,'count':len(rgba),'type':'VEC4','normalized':True})
        mat['pbrMetallicRoughness'].update(baseColorFactor=peak.tolist()+[1.],roughnessFactor=gloss)

    doc['buffers'][0]['byteLength'] = len(buf)
    blob = json.dumps(doc,separators=(',',':')).encode()
    blob += b' '*(-len(blob)%4)
    header = struct.pack('<4sIIII',b'glTF',2,28+len(blob)+len(buf),len(blob),0x4e4f534a)
    result = header+blob+struct.pack('<II',len(buf),0x004e4942)+buf
    ((mesh.ROOT/'models')/(stem+'.glb')).write_bytes(result)
    print(stem, len(result), 'bytes', flush=True)



def apply(work, codes):
    mesh.ROOT=bake.ROOT=work
    tile=bake.blank()
    fade=shoulder_mask()
    for code in codes:
        if code[1]=='p':
            circle_baked(code,tile,work,fade)
            coverage,ivory=layers(code,fade)
            circle_normal(code,tile,coverage,adjust(ivory.copy(),coverage))
        else:
            def buffer(kind):
                return np.fromfile(work/(code+'.'+kind),np.uint8).reshape(H,W,4)
            face,ink=buffer('face'),buffer('ink')
            ivory=ivory_layer(face[:,:,3].astype('f')/255,fade)
            baked(code,tile,face,ink,ivory)
            normal(code,tile,ivory)
        engraved(code,ivory)
