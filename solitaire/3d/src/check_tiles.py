"""Check the GLBs against the original 2D paint and write their local manifest."""
import argparse
import io
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET

import numpy as np
from PIL import Image
from settings import CODES, FINISHES, ROOT, REPO
import verify
from verify import check


def check_cut(glb):
    # Small petals and the lines in the frame can be shallower than a kanji.
    # Check the mesh topology, the projection onto the face and all paint.
    parts, inks, materials = [], [], {}
    for prim in glb.doc['meshes'][0]['primitives']:
        material = glb.doc['materials'][prim['material']]
        key=material['name']
        materials[key] = material
        attrs={name:glb.array(i,name) for name,i in prim['attributes'].items()}
        pos = attrs['POSITION'].astype(float) * 1000
        tri = glb.array(prim['indices'],'indices')
        check(prim.get('mode',4)==4 and len(tri)%3==0 and tri.max()<len(pos), 'bad triangle indices')
        check(all(len(a)==len(pos) for a in attrs.values()), 'attribute count mismatch')
        check(np.allclose(np.linalg.norm(attrs['NORMAL'],axis=1),1,atol=.001), 'non-unit normals')
        check(('TEXCOORD_0' in attrs)==(key=='Ivory'), 'incorrect face mapping')
        if key=='Ivory':
            check(np.allclose(attrs['TEXCOORD_0'], .5+pos[:,:2]/[21,-28], atol=2e-6), 'bad UVs')
        if key not in ('Ivory','Apricot'):
            check(key in ('Indigo','Emerald','Vermilion','Cobalt'), 'unknown pigment')
            if key!='Vermilion':
                rgba = attrs['COLOR_0']
                check(rgba.min()>=0 and rgba.max()<=1 and np.all(rgba[:,3]==1),'bad tint')
            check(np.isclose(pos[:,2].max(),8) and pos[:,2].min()<8, 'missing engraving')
            inks.append(pos)
        parts.append((pos,tri))
    check(len(materials)==len(glb.doc['materials']) and inks, 'blank or unused materials')
    depth=8 - np.vstack(inks)[:,2].min()
    check(.12 < depth < .8, 'unexpected maximum cut depth')
    return materials,'Ivory',verify.check_solid(parts)


def mask_overlap(payload, source):
    with Image.open(io.BytesIO(payload)) as image:
        rendered = np.asarray(image)[:,:,0] < 244
    intersection = np.count_nonzero(rendered & source)
    union = np.count_nonzero(rendered | source)
    return intersection/union if union else 0.


def validate(code, source, folder, work):
    title=ET.parse(source/'faces'/(code+'.svg')).findtext('{*}title')
    check(title, 'missing SVG title')
    variants={}
    for finish in FINISHES:
        path=folder/(code+'-'+finish+'.glb')
        glb=verify.GLB(path)
        if finish=='engraved':
            mats,target,count=check_cut(glb)
        else:
            mats,target,count=verify.check_geometry(glb,path,code,finish)
        maps=verify.check_maps(glb,mats,target,code,finish)
        if finish!='engraved':
            kind='ink' if finish=='baked' else 'face'
            mask=np.fromfile(work/(code+'.'+kind),dtype='u1').reshape(1280,960,4)[:,:,3]>127
            score=mask_overlap(maps['specularColor'],mask)
            check(score>.97, f'{code} {finish}: projected mask mismatch ({score:.1%})')
        variants[finish]={'file':'models/'+path.name,'triangles':count}
    print(code,title,count,'engraved triangles. All four finishes verified.',flush=True)
    return {'name':title,'redFive':False,'models':variants}


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--source',type=Path,default=ROOT.parent)
    p.add_argument('--folder',type=Path,default=ROOT/'models')
    p.add_argument('--write',action='store_true',help='Write manifest.json after verification')
    p.add_argument('--khronos',action='store_true',help='Also run the gltf-validator Node package')
    p.add_argument('tiles',nargs='*',help='Optional subset of tile codes for validation')
    args=p.parse_args()
    codes=args.tiles or CODES
    if not set(codes)<=set(CODES):p.error('Unknown tile code')
    if args.tiles and args.write:p.error('Cannot write a partial catalogue')
    files=[str(args.folder/(code+'-'+finish+'.glb')) for code in codes for finish in FINISHES]
    with TemporaryDirectory() as tmp:
        subprocess.run(['node',ROOT/'src/paint.mjs',REPO,args.source,tmp,*codes],check=True)
        records={c:validate(c,args.source,args.folder,Path(tmp)) for c in codes}
    if args.khronos:
        subprocess.run(['node','-e',verify.KHRONOS],input=json.dumps(files),text=True,check=True)
    if not args.tiles:
        check(set(files)==set(map(str,args.folder.glob('*.glb'))),'unexpected model files')
        manifest={'sizeMm':[21,28,16],'units':'metres','front':'+Z','up':'+Y','tiles':records}
        target=args.folder.parent/'manifest.json'
        if args.write:target.write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')
        check(json.loads(target.read_text())==manifest,'incorrect 3D manifest')
    print(len(files),'verified models')


if __name__=='__main__':
    main()
