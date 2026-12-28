"""Render a small PNG catalogue for each finish from the packed Blender file."""
from pathlib import Path
import bpy

root=Path(bpy.data.filepath).parent
for scene in bpy.data.scenes:
    finish=scene['finish']
    scene.render.resolution_x=1800
    scene.render.resolution_y=1120
    scene.render.resolution_percentage=100
    scene.render.use_stamp_filename=False
    scene.render.image_settings.compression=75
    scene.cycles.samples=10
    scene.cycles.adaptive_threshold=.028
    scene.render.filepath=str(root/(finish+'.png'))
    bpy.ops.render.render(write_still=True,scene=scene.name)
