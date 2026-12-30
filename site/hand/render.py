"""Rebuild the hand editor sprites with python3 site/hand/render.py.

Needs Blender 5.2 and Pillow with WebP support. The Pages build uses the
checked-in sprites and does not run Blender. Use --extras to regenerate
only the five coloured backs and both orientations of the riichi stick.
"""
from pathlib import Path
from math import cos, radians, sin
import json
import os
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
SCRIPT = HERE / 'render.py'
OUTPUT = HERE / 'art3d'
DENSITY = 10   # pixels per millimetre
BORDER = 2    # cropped on all sides by the canvas renderer
COAT = {'yellow': 'edae47', 'blue': '2850b8', 'green': '07996e',
        'sky': '5ebee6', 'black': '222426'}


def extract(sheet, regions):
    from PIL import Image
    OUTPUT.mkdir(exist_ok=True)
    with Image.open(sheet) as img:
        for name, bounds in regions.items():
            sprite = img.crop(bounds)
            # Keep straight sides opaque when pieces touch, retaining
            # antialiasing on the rounded corners.
            alpha = sprite.getchannel('A')
            for x in [BORDER, sprite.width - BORDER - 1]:
                for y in range(40, sprite.height - 40):
                    if alpha.getpixel((x,y)) > 190:
                        alpha.putpixel((x,y), 255)
            sprite.putalpha(alpha)
            sprite.save(OUTPUT / (name + '.webp'), quality=98, method=5, alpha_quality=100)


def render(directory):
    # Same material loader, lighting and colour management as the 3D studio.
    source = HERE.parents[1] / '3d/src/studio.py'
    context = {'__file__': str(source)}
    exec(compile(source.read_text().split('# Separate catalogue labels')[0],
                 str(source), 'exec'), context)
    bpy = context['bpy']
    scene, camera = context['studio'], context['cam']
    place = context['place']
    context['setup'](scene)
    scene.camera = camera
    camera.data.shift_x = camera.data.shift_y = 0
    camera.data.sensor_fit = 'HORIZONTAL'
    scene.render.use_persistent_data = True
    scene.render.film_transparent = True
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.compression = 12
    scene.cycles.samples = 16
    scene.cycles.adaptive_threshold = .016
    scene.cycles.use_denoising = True
    scene.cycles.sample_clamp_indirect = 2.8
    scene.cycles.max_bounces = 4
    scene.view_settings.exposure = -1.53
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.refresh_devices()
    if any(d.type == 'METAL' for d in prefs.devices):
        prefs.compute_device_type = 'METAL'
        for d in prefs.devices:
            d.use = d.type == 'METAL'
        scene.cycles.device = 'GPU'
    context['lamp']('Standing softbox', (65,-525,240), (0,5,12),
                    540, 300, 5.25, (1,.973,.932))
    bpy.data.objects['Felt'].visible_camera = False
    group = bpy.data.collections.new('Sprites')
    scene.collection.children.link(group)
    models = context['ROOT'] / 'models'
    extras = '--extras' in sys.argv or '--side-stick' in sys.argv
    pieces = {p.name.removesuffix('-engraved.glb'): context['read_tile'](p)
              for p in sorted(models.glob('5z-engraved.glb' if extras else '*-engraved.glb'))}
    stick = context['read_tile'](HERE.parents[1] / 'accessories/models/stick-ivory-1000.glb')

    def make_piece(code, standing, turn):
        mesh = stick if code == 'stick' else pieces['5z' if code in COAT else code]
        ob = context['obj'](code, mesh, group)
        if code in COAT:
            slot = ob.material_slots[0]
            assert slot.material['glTF slot'] == 'Apricot'
            coating = slot.material.copy()
            slot.link = 'OBJECT'
            slot.material = coating
            bsdf = slot.material.node_tree.nodes['Principled BSDF']
            bsdf.inputs['Base Color'].default_value = (*linear(COAT[code]), 1)
        flip = 180 if code in COAT else 0
        ob.rotation_euler = (radians(90 if standing else flip), 0, radians(-90*turn))
        return ob

    def sheet(codes, pose):
        for ob in list(group.objects):
            bpy.data.objects.remove(ob, do_unlink=True)
        is_stick = codes == ['stick']
        standing = pose == 'stand'
        turn = 0 if standing else int(pose)
        pitch = radians(22 if standing else 65)
        # Orthographic extents of the bounding box. Centre the two-pixel
        # safety border on the same projected baseline for every pose.
        width, depth, height = (21,28,16) if turn % 2 == 0 else (28,21,16)
        if standing:
            depth, height = height, depth
        if is_stick:
            width, depth, height = (7,66,3) if turn % 2 else (66,7,3)
        w = width * DENSITY
        h = 2 * round((depth*sin(pitch) + height*cos(pitch)) * DENSITY / 2)
        # A single row keeps lighting and reflections consistent. Outside
        # the crop, a blank tile on each end evens out edge reflections.
        cell_w = w + 2*BORDER
        sx, sy = len(codes) * cell_w, h + 2*BORDER
        if not is_stick:
            for side in [-1, 1]:
                blank = make_piece('5z', standing, turn)
                place(blank, (side*(sx+cell_w)/(2*DENSITY), depth/2, height/2))
        regions = {}
        for i, code in enumerate(codes):
            cx, cy = i*cell_w + cell_w//2, sy//2
            x = (cx-sx/2) / DENSITY
            place(make_piece(code, standing, turn), (x, depth/2, height/2))
            regions[f'{code}-{pose}'] = [cx-w//2-BORDER, cy-h//2-BORDER,
                                          cx+w//2+BORDER, cy+h//2+BORDER]
        center = (depth*sin(pitch) + height*cos(pitch))/2
        camera.rotation_euler = (radians(90)-pitch, 0, 0)
        place(camera, (0, center*sin(pitch)-500*cos(pitch), center*cos(pitch)+500*sin(pitch)))
        camera.data.ortho_scale = sx / DENSITY / 1000
        scene.render.resolution_x, scene.render.resolution_y = sx, sy
        scene.render.filepath = str(directory / 'sheet.png')
        print('Rendering', pose, codes[0], codes[-1], scene.cycles.device, flush=True)
        bpy.ops.render.render(write_still=True)
        subprocess.run([os.environ.get('HAND_PYTHON', 'python3'), SCRIPT, 'extract',
                        scene.render.filepath, json.dumps(regions)], check=True)

    sheet(['stick'], '1')
    if '--side-stick' in sys.argv:
        return
    codes = [] if extras else list(pieces)
    for pose in ['stand', '0', '1', '-1', '2']:
        for start in range(0,len(codes),8):
            sheet(codes[start:start+8], pose)
    sheet(list(COAT), '0')
    sheet(['stick'], '0')


def linear(rgb):
    for x in bytes.fromhex(rgb):
        v = x / 255
        yield v / 12.92 if v <= .04045 else ((v+.055) / 1.055)**2.4


if __name__ == '__main__':
    if sys.argv[1:2] == ['extract']:
        extract(sys.argv[2], json.loads(sys.argv[3]))
    elif '--' in sys.argv:
        render(Path(sys.argv[sys.argv.index('--')+1]))
    else:
        with tempfile.TemporaryDirectory() as folder:
            subprocess.run(['blender', '-b', '--factory-startup', '--python-exit-code', '1',
                            '-P', SCRIPT, '--', folder, *sys.argv[1:]],
                           env=dict(os.environ, HAND_PYTHON=sys.executable), check=True)
