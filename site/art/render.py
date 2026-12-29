"""Recreate the small WebP illustrations for the gallery in Blender."""
from pathlib import Path
from math import radians
import bpy

here = Path(__file__).resolve().parent
repo = here.parents[1]
source = repo / '3d/src/studio.py'
__file__ = str(source)
exec(compile(source.read_text().split('# Separate catalogue labels')[0], str(source), 'exec'), globals())
setup(studio)
studio.camera = cam
cam.data.shift_y = 0
studio.render.resolution_x = 400 if test else 900
studio.render.resolution_y = 320 if test else 720
studio.cycles.samples = 4 if test else 20
studio.render.image_settings.file_format = 'WEBP'
studio.render.image_settings.quality = 91
art = bpy.data.collections.new('Pieces')
studio.collection.children.link(art)
meshes = {}

def piece(code, x, y, angle=0, height=0, turn=0, tilt=0):
    if code.endswith('-engraved'):
        group = 'solitaire/3d' if code[1] in 'ft' or code.startswith('5z-frame') else '3d'
    else:
        group = 'accessories'
    if code not in meshes:
        meshes[code] = read_tile(repo/group/'models'/(code+'.glb'))
    ob = obj(code, meshes[code], art)
    ob.rotation_euler = tuple(map(radians,(tilt, turn, angle)))
    matrix = ob.rotation_euler.to_matrix()
    z = min((matrix @ Vector(v)).z for v in ob.bound_box)
    place(ob,(x,y,height-z*1000))

def render(name, width, slope, center=8):
    cam.data.ortho_scale = width/1000
    place(cam,(0,-slope,400+center))
    aim(cam,(0,0,center/1000))
    studio.render.filepath = str(here / (name+'.webp'))
    bpy.ops.render.render(write_still=True)
    for ob in list(art.objects):
        bpy.data.objects.remove(ob, do_unlink=True)

piece('5p-engraved',-11,-15,-20)
piece('1z-engraved',13.4,-12,-20)
piece('5z-engraved',-8.5,16,-20,turn=180)
render('3d',84,350)

piece('1t-engraved',-24.6,2,13)
piece('1f-engraved',0,-3)
piece('5z-frame-engraved',24.6,2,-13)
render('solitaire',91,175)

piece('stick-ivory-10000',-4,28,9)
piece('stick-color-1000',-2.5,19,9)
piece('dealer',-10,-.3,9)
piece('die',-21,-27,-8)
piece('die',-3,-23,18,tilt=-90)
for n, color in enumerate(['blue','blue','white','red']):
    piece('chip-'+color,31.5,-14.5,n*17,n*2.4)
render('accessories',106,182,4)
