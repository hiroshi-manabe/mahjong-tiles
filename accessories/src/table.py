"""Assemble the GLBs at actual size in the existing Blender studio."""
from pathlib import Path
import os
from math import pi, radians
from mathutils import Euler, Vector, Matrix
import bpy

folder=Path(__file__).resolve().parents[1]
repo=Path(os.environ.get('MAHJONG_REPO',folder.parent)).resolve()
source=repo/'3d/src/studio.py'
if not source.is_file():
    raise SystemExit('Set MAHJONG_REPO to a checkout of Japanese Mahjong Tiles containing 3d/src/studio.py.')
__file__=str(source)
exec(compile(source.read_text().split('# Separate catalogue labels')[0],str(source),'exec'),globals())
preview='preview' in args
setup(studio)
studio.name='Riichi   ·   Accessories'
studio.camera=cam
cam.data.ortho_scale=.214
cam.data.shift_y=0
place(cam,(0,-151,415))
aim(cam,(0,0,.004))
def group(name):
    c=bpy.data.collections.new(name)
    studio.collection.children.link(c)
    return c
sticks=group('Scoring sticks  ·  点棒')
markers=group('Markers  ·  起家 ・ 焼き鳥')
chips=group('Chips  ·  チップ')
dice=group('Dice  ·  サイコロ')
refs=group('Scale reference  ·  28 mm')
meshes={}
def asset(key,collection,x,y,spin=0,flip=False,height=0,rotation=None):
    if key not in meshes:
        path=(repo/'3d' if collection==refs else folder)/'models'/(key+'.glb')
        meshes[key]=read_tile(path)
    ob=obj(key,meshes[key],collection)
    if rotation is not None:
        ob.rotation_euler=rotation
    else:
        ob.rotation_euler=(0,pi if flip else 0,radians(spin))
    matrix=ob.rotation_euler.to_matrix()
    lo=min((matrix @ Vector(v)).z for v in ob.bound_box)
    place(ob,(x,y,height-lo*1000))
    ob['asset']=key
    return ob
for row,v in enumerate((10000,5000,1000,500,100)):
    y=53-row*10.8
    if v!=500:asset('stick-ivory-'+str(v),sticks,-64,53-min(row,3)*10.1)
    asset('stick-color-'+str(v),sticks,8,y)
asset('stick-black',sticks,-64,9.8)
asset('1z-engraved',refs,61,37)
asset('5p-engraved',refs,85,37)
asset('die',dice,63,10,-13)
asset('die',dice,82,10,rotation=(radians(-90),0,radians(9)))
asset('dealer',markers,-69.5,-15)
asset('dealer',markers,-8.5,-15,flip=True)
asset('yakitori',markers,41,-15)
asset('yakitori',markers,81,-15,flip=True)
for i,color in enumerate(('red','yellow','blue','green','white')):
    for n in range(2):
        asset('chip-'+color,chips,(i-2)*40,-48,spin=2.5*n,height=n*2.4)
studio.render.resolution_x=1070 if preview else 2140
studio.render.resolution_y=670 if preview else 1340
studio.render.image_settings.compression=65
studio.cycles.samples=4 if preview else 20
studio.cycles.adaptive_threshold=.045 if preview else .016
studio.render.filepath='//overview.png'
for screen in bpy.data.screens:
    for area in screen.areas:
        for space in area.spaces:
            if space.type=='VIEW_3D':
                space.clip_start=.0001
                space.clip_end=6
                space.overlay.show_overlays=False
                space.shading.color_type='MATERIAL'
                space.region_3d.view_distance=.25
                space.region_3d.view_location=(0,0,.004)
                space.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
                space.region_3d.view_perspective='ORTHO'
            if space.type=='FILE_BROWSER' and space.params:
                space.params.directory=b'/'*1023
                space.params.directory=b'//'
if preview:
    studio.render.filepath=str(Path(os.environ.get('N',folder))/'draft.png')
else:
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/'accessories.blend'),compress=True)
bpy.ops.render.render(scene=studio.name,write_still=True)
