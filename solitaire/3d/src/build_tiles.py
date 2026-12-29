"""Create the four GLB finishes from the transparent and engraved SVGs."""
import argparse
from collections import defaultdict
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

import numpy as np
import shapely as sh

from settings import CODES, REPO, ROOT
import mesh
import bake
import finishes
import resin


def configure(source, codes):
    mesh.ARTWORK = source / 'faces'
    mesh.MATS['Cobalt'] = ('1c4c89', .31)
    mesh.FLAT_ROUGHNESS['Cobalt'] = mesh.FLAT_ROUGHNESS['Indigo']
    mesh.COLORS['#1C4C89'] = 'Cobalt'
    bake.NAMES = tuple(mesh.FLAT_ROUGHNESS)
    # Match the indigo engravings, preserving the frame's bluer tint.
    finishes.PROFILES['letter','Cobalt'] = ([17,50,104],[46,88,147])
    for code in codes:
        if '#9C292E' in (mesh.ARTWORK / (code+'.svg')).read_text().upper():
            mesh.RED_PROFILES[code] = mesh.RED_PROFILES['5s']
            finishes.RED[code[:2]] = finishes.RED['5s']


def engraved_mesh(code):
    m = mesh.Solid()
    face = mesh.body(m)
    groups = defaultdict(list)
    for poly, paint, _, _ in mesh.artwork(code):
        groups[paint].append(poly)
    outlines = []
    for paint, regions in groups.items():
        for polygon in mesh.polygons(sh.union_all(regions)):
            border = mesh.sample(polygon, .042)
            assert border.is_valid, (code,paint,sh.is_valid_reason(border))
            outlines.append(mesh.carve(m, paint, border, .055))
    ink = sh.union_all(outlines)
    assert not ink.is_empty and ink.is_valid and face.contains(ink), code+' ink outside face'
    assert abs(sum(p.area for p in outlines)-ink.area) < 1e-7, code+' ink overlap'
    m.planar(face.difference(ink), 'Ivory', mesh.TOP)
    m.export(code+'-engraved', {})


def normal_colors(code, tile, ivory):
    # Recover coverage from the 3x3 sample grid. Match the closest pigment
    # after removing the unpainted contribution in linear light.
    rough = finishes.read(code, 'roughness')
    matte = mesh.FLAT_ROUGHNESS['Ivory']
    samples = bake.SS**2
    coverage = np.rint(samples*(matte-rough[:,:,1].astype('f')/255)/(matte-.335))/samples
    active = coverage>0
    amount = coverage[active,None]
    raw = finishes.read(code, 'normal-color' if code in mesh.RED_PROFILES else 'color')
    original = (finishes.linear(raw[active])-(1-amount)*finishes.linear(finishes.IVORY))/amount
    palette = ('Indigo','Emerald','Cobalt','Vermilion')
    colors = np.array([mesh.linear(mesh.MATS[p][0])[:3] for p in palette])
    ids = np.argmin([np.sum((original-c)**2,1) for c in colors],axis=0)
    nz = finishes.read(code, 'normal')[:,:,2][active]/127.5-1
    nz[amount[:,0]<1] = 0
    mapped = finishes.linear(ivory)
    paint = np.empty_like(original)
    g = np.empty(len(nz), dtype='f')
    for i,mat in enumerate(palette):
        sel = ids == i
        if not sel.any(): continue
        g[sel] = finishes.roughness(mat, False)
        if mat == 'Vermilion':
            rgb = bake.srgb(original[sel].clip(0,1))*255
            paint[sel] = finishes.linear((rgb + finishes.red_profile(code)['normal']).clip(0,255))
        else:
            paint[sel] = finishes.pigment(code, mat, nz[sel], False)
    rough[active,1] = np.rint(255*(matte+(g-matte)*amount[:,0]))
    mapped[active] = paint*amount+(1-amount)*mapped[active]
    finishes.save(code+'-normal-color', 255*bake.srgb(mapped.clip(0,1)))
    finishes.save(code+'-roughness',rough)
    tile.export(code+'-normal',mesh.FLAT_ROUGHNESS,{
        'color':code+'-normal-color','normal':code+'-normal','roughness':code+'-roughness'})


def cobalt_mesh(path):
    # The main set uses Indigo, Emerald and Vermilion. Give Cobalt the same
    # angle-dependent wall and floor tints as the first two pigments.
    doc, views = resin.split(path)
    for part in doc['meshes'][0]['primitives']:
        mat = doc['materials'][part['material']]
        if mat['name'] != 'Cobalt': continue
        attrs = part['attributes']
        accessor = doc['accessors'][attrs['NORMAL']]
        nz = np.frombuffer(views[accessor['bufferView']],'<f4').reshape(-1,3)[:,2]
        tint = finishes.pigment('5z-frame','Cobalt',nz,True)
        peak = finishes.pigment('5z-frame','Cobalt',np.ones(1),True)[0]
        rgba = np.full((len(nz),4),255,dtype='u1')
        rgba[:,:3] = np.rint(255*tint/peak)
        attrs['COLOR_0'] = len(doc['accessors'])
        doc['accessors'].append({'bufferView':len(views),'componentType':5121,
                                 'count':len(nz),'type':'VEC4','normalized':True})
        doc['bufferViews'].append({'buffer':0,'target':34962})
        views.append(rgba.tobytes())
        mat['pbrMetallicRoughness']['baseColorFactor'] = peak.tolist()+[1.]
        path.write_bytes(resin.pack(doc,views))


def build_tile(work, out, code):
    mesh.ROOT = bake.ROOT = work
    engraved_mesh(code)
    bake.project(code)
    tile = bake.blank()
    tile.export(code+'-textured',mesh.FLAT_ROUGHNESS,
                {'color':code+'-color','roughness':code+'-matte-roughness'})
    def pixels(kind):
        return np.fromfile(work/(code+'.'+kind),np.uint8).reshape(bake.HEIGHT,bake.WIDTH,4)
    face, ink = pixels('face'), pixels('ink')
    ivory = finishes.ivory_layer(face[:,:,3].astype('f')/255,finishes.shoulder_mask())
    finishes.baked(code,tile,face,ink,ivory)
    normal_colors(code,tile,ivory)
    finishes.engraved(code,ivory)
    cobalt_mesh(work/'models'/(code+'-engraved.glb'))
    resin.apply(work,out,[code])


def build(source,out,codes):
    out.mkdir(exist_ok=True,parents=True)
    configure(source,codes)
    with TemporaryDirectory() as tmp:
        work = Path(tmp)
        (work/'models').mkdir()
        (work/'textures').mkdir()
        run(['node',ROOT/'src/paint.mjs',REPO,source,work,*codes],check=True)
        for code in codes:
            build_tile(work,out,code)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('tiles',nargs='*',help='Optional subset of tile codes')
    parser.add_argument('--source',type=Path,default=ROOT.parent)
    parser.add_argument('--output',type=Path,default=ROOT/'models')
    args=parser.parse_args()
    if not set(args.tiles) <= set(CODES): parser.error('Unexpected tile code')
    build(args.source,args.output,args.tiles or CODES)
