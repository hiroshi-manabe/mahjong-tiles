"""Build a portable four-scene Blender file using the existing riichi studio."""
from pathlib import Path
import os
import math
import bpy

dest=Path(__file__).resolve().parents[1]
repo=Path(os.environ.get('MAHJONG_REPO',dest.parents[1]))
source=repo/'3d/src/studio.py'
__file__=str(source)
exec(compile(source.read_text().split('# Separate catalogue labels')[0],str(source),'exec'),globals())

cam.data.ortho_scale=.126
cam.data.shift_y=0.
place(cam,(0,-198,402))
aim(cam,(0,0,.008))
def positions():
    for letter,y in [('f',16.5),('t',-16.5)]:
        for i in range(4):
            yield f'{i+1}{letter}',(-48+i*23.3,y,8)
    yield '5z-frame',(47,0,8)

for finish,title in finishes.items():
    scene=studio if finish=='engraved' else bpy.data.scenes.new(title)
    setup(scene)
    scene.camera=cam
    scene['finish']=finish
    scene.render.resolution_x,scene.render.resolution_y=1830,1080
    scene.cycles.samples=16
    scene.render.filepath='//'+finish+'.png'
    tiles=bpy.data.collections.new(title+'  ·  9 tiles')
    scene.collection.children.link(tiles)
    for code,xyz in positions():
        name=code+'-'+finish
        ob=obj(name,read_tile(dest/'models'/(name+'.glb')),tiles)
        place(ob,xyz)
        ob['finish']=finish
        ob['code']=code
        ob['tile']=ElementTree.parse(dest.parent/'faces'/(code+'.svg')).getroot()[0].text

bpy.context.window.scene=studio
for screen in bpy.data.screens:
    for area in screen.areas:
        for space in area.spaces:
            if space.type=='VIEW_3D':
                space.clip_start=.0001
                space.clip_end=5
                space.overlay.show_overlays=False
                space.shading.color_type='TEXTURE'
                space.region_3d.view_distance=.155
                space.region_3d.view_location=(0,0,.008)
                space.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
                space.region_3d.view_perspective='ORTHO'
            if space.type=='FILE_BROWSER' and space.params:
                space.params.directory=b'/'*1023
                space.params.directory=b'//'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'solitaire.blend'),compress=True)
bpy.ops.render.render(scene=studio.name,write_still=True)
