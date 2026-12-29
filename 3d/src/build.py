"""Make all four tile finishes from fitted SVG artwork."""
from argparse import ArgumentParser
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
import shutil
import mesh
import bake

ROOT=Path(__file__).resolve().parents[1]


def prepare(base, codes):
    # Actual cut geometry and tangent normals. The flat finish follows the
    # same projected boundaries as the physical cut, including fine tips.
    for d in ('models','textures','tint/models','tint/textures'):
        (base/d).mkdir(exist_ok=True,parents=True)
    tile=bake.blank()
    for code in codes:
        mesh.ROOT=bake.ROOT=base
        mesh.make(code)
        bake.project(code)
        tile.export(code+'-textured',mesh.FLAT_ROUGHNESS,
                    {'color':code+'-color','roughness':code+'-matte-roughness'})
        if code=='5z':
            shutil.copyfile(base/'textures/5z-color.png',base/'textures/5z-baked.png')
            tile.export('5z-baked',mesh.FLAT_ROUGHNESS,{'color':'5z-baked'})
            tile.export('5z-normal',mesh.FLAT_ROUGHNESS,
                        {'color':'5z-color','normal':'5z-normal','roughness':'5z-roughness'})
        elif code[1]=='p':
            # Use a separate slope field for the indigo pigment. The final
            # models use only the positions and normals generated above.
            mesh.ROOT=bake.ROOT=base/'tint'
            mesh.make(code,tint=True)
            bake.project(code)


def build(folder, codes):
    import finishes
    import resin
    folder.mkdir(parents=True,exist_ok=True)
    with TemporaryDirectory() as tmp:
        base=Path(tmp)
        paint=[c for c in codes if c!='5z']
        if paint:
            run(['node',str(ROOT/'src/paint.mjs'),tmp,*paint],check=True)
        prepare(base,codes)
        # Calibrate paint against the original base first. The resin pass
        # reads the coverage from those intermediate maps and changes only
        # the exposed body, including the unpainted fraction at the edges.
        finishes.apply(base,paint)
        resin.apply(base,folder,codes)


if __name__=='__main__':
    p=ArgumentParser(description=__doc__)
    p.add_argument('tiles',nargs='*',help='Optional tile codes, e.g. 1z 5p 0m 0m-dotted')
    p.add_argument('--output',type=Path,default=ROOT/'models',help='Destination for GLBs')
    args=p.parse_args()
    if not set(args.tiles)<=set(mesh.CODES):
        p.error('Unexpected tile code')
    build(args.output,args.tiles or mesh.CODES)
