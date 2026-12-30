"""Render the hand editor's 41° camera plate in Blender 5.2.

Run blender -b --factory-startup --python-exit-code 1 -P site/hand/table/render.py
from the repository root. No Blender dependency is needed to build Pages.
Distances in the model and camera setup are in millimetres.
"""

from math import atan2, cos, hypot, pi, radians, sin
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

job = Path(__file__).resolve().parent
repo = job.parents[2]
source = repo / '3d/src/studio.py'
scope = {'__file__': str(source)}
exec(  # noqa: S102  Reuse only the model loader and rig from the local studio.
    compile(source.read_text().split('# Separate catalogue labels')[0], str(source), 'exec'), scope
)
studio, cam, rig = scope['studio'], scope['cam'], scope['rig']
place, aim, lamp, bg = scope['place'], scope['aim'], scope['lamp'], scope['bg']
scope['setup'](studio)
studio.camera = cam
art = bpy.data.collections.new('Table controls')
studio.collection.children.link(art)


def center():

    verts, faces, slots, materials = [], [], [], []

    def finish(name, rgb, rough=0.38, metal=0.0, glow=0.0):
        mat = bpy.data.materials.new('Console · ' + name)
        mat.diffuse_color = (*rgb, 1)
        bs = mat.node_tree.nodes.get('Principled BSDF').inputs
        bs['Base Color'].default_value = (*rgb, 1)
        bs['Roughness'].default_value = rough
        bs['Metallic'].default_value = metal
        if glow:
            bs['Emission Color'].default_value = (*rgb, 1)
            bs['Emission Strength'].default_value = glow
        materials.append(mat)
        return len(materials) - 1

    body = finish('Graphite', (0.018, 0.02, 0.026), 0.32)
    trim = finish('Black chrome', (0.087, 0.097, 0.115), 0.24, 0.65)
    silver = finish('Satin nickel', (0.43, 0.44, 0.42), 0.29, 0.76)
    dark = finish('Recess', (0.005, 0.006, 0.009), 0.46)
    well = finish('Matte rubber', (0.19, 0.225, 0.22), 0.8)
    key = finish('Ivory', (0.78, 0.75, 0.65), 0.27)
    ink = finish('Printed tick', (0.36, 0.39, 0.40))
    status = finish('Amber', (1.0, 0.19, 0.012), 0.23, 0.05, 1.1)
    standby = finish('Unlit', (0.075, 0.028, 0.019), 0.24)
    green = finish('Jade', (0.028, 0.78, 0.41), 0.25, 0.04, 0.85)

    def outline(w, h, r, steps=10, straight=0):
        # Each section runs counterclockwise from one tangent to the next.
        xy = []
        for i, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
            cx, cy = sx * (w / 2 - r), sy * (h / 2 - r)
            for j in range(steps + 1):
                a = (i + j / steps) * pi / 2
                xy.append((cx + r * cos(a), cy + r * sin(a)))
            x, y = xy[-1]
            for j in range(1, straight + 1):
                k = 1 - 2 * j / (straight + 1)
                xy.append((cx * k, y) if i % 2 == 0 else (x, cy * k))
        return xy

    def face(ids, mat):
        faces.append(ids)
        slots.append(mat)

    def ring(last, points, z, mat):
        ids = list(range(len(verts), len(verts) + len(points)))
        verts.extend((x * 0.001, y * 0.001, z * 0.001) for x, y in points)
        if last:
            assert len(last) == len(ids)
            for i in range(len(ids)):
                face((last[i - 1], last[i], ids[i], ids[i - 1]), mat)
        return ids

    loop = None
    for half, radius, z, mat in [
        (58.5, 6, -0.1, dark),
        (58.5, 6, 0.28, dark),
        (58.25, 5.75, 0.62, trim),
        (57.8, 5.3, 0.83, body),
        (56.8, 4.3, 0.93, body),
        (56.36, 3.86, 0.93, trim),
        (56.1, 3.6, 0.78, dark),
        (55.65, 3.15, 0.78, dark),
        (55.35, 2.85, 1.02, trim),
        (54.95, 2.45, 1.09, body),
    ]:
        edge = outline(2 * half, 2 * half, radius, 14, 56)
        loop = ring(loop, edge, z, mat)
    # A single surface from the outer rim down to the dice bed.
    angles = [atan2(y, x) for x, y in edge]
    for radius, z, mat in [
        (35.8, 1.09, body),
        (35.44, 1.09, trim),
        (34.9, 0.85, dark),
        (34.2, 0.85, dark),
        (33.9, 1.42, trim),
        (33.12, 1.86, silver),
        (32.55, 1.96, silver),
        (31.5, 1.96, trim),
        (31.24, 2, silver),
        (30.75, 1.95, trim),
        (30.0, 1.42, trim),
        (29.5, 0.68, dark),
        (28.9, 0.28, dark),
        (26.5, 0.25, dark),
        (25.9, 0.25, trim),
        (25.6, 0.25, well),
    ]:
        loop = ring(loop, [(radius * cos(a), radius * sin(a)) for a in angles], z, mat)
    face(loop, well)

    def control(x, y, a, w, h, r, profile):
        last = None
        for inset, z, mat in profile:
            border = outline(w - 2 * inset, h - 2 * inset, r - inset)
            pts = [(x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)) for u, v in border]
            last = ring(last, pts, z, mat)
        face(last, mat)

    for seat in range(4):
        theta = seat * pi / 2

        def detail(x, y, width, height, radius, profile, twist=0, theta=theta):
            control(
                x * cos(theta) - y * sin(theta),
                y * cos(theta) + x * sin(theta),
                theta + twist,
                width,
                height,
                radius,
                profile,
            )

        # Each seat has a low convex start key and three tiny lenses.
        detail(
            -1.8,
            -45.2,
            20.6,
            8.2,
            4.0,
            [
                (0.0, 1.10, dark),
                (0.28, 1.24, trim),
                (0.95, 1.24, dark),
                (1.08, 1.61, key),
                (1.4, 1.86, key),
                (2.0, 1.94, key),
            ],
        )
        for i in range(3):
            led = status if seat == 0 and i == 0 else green if i == 2 else standby
            detail(
                11.5 + 3.8 * i,
                -45.2,
                2.42,
                2.42,
                1.2,
                [(0.0, 1.1, dark), (0.24, 1.26, trim), (0.42, 1.31, led)],
            )
        detail(-17.6, -45.2, 6.4, 0.46, 0.2, [(0.0, 1.11, ink)])
        detail(-17.6, -45.2, 0.46, 2.36, 0.2, [(0.0, 1.12, ink)])
        detail(
            -48.0,
            -48.0,
            4.2,
            4.2,
            2.09,
            [(0.0, 1.1, dark), (0.35, 1.14, dark), (0.65, 1.28, trim), (0.86, 1.31, trim)],
        )
        detail(-48.0, -48.0, 2.25, 0.44, 0.2, [(0.0, 1.33, dark)], 0.64 + seat * 0.38)

    mesh = bpy.data.meshes.new('Dice well')
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    for mat in materials:
        mesh.materials.append(mat)
    mesh.polygons.foreach_set('material_index', slots)
    console = bpy.data.objects.new('Central dice well', mesh)
    art.objects.link(console)

    mesh = scope['read_tile'](repo / 'accessories/models/die.glb')

    def die(x, y, angle, tilt):
        ob = scope['obj']('die', mesh, art)
        ob.rotation_euler = (radians(tilt), 0, radians(angle))
        matrix = ob.rotation_euler.to_matrix()
        z = min((matrix @ Vector(v)).z for v in ob.bound_box)
        place(ob, (x, y, -12.23 - z * 1000))
        return ob

    die(-8.7, 3.7, -19, 0)
    return die(9.1, -3.2, 14, 90)


prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.refresh_devices()
if any(d.type == 'METAL' for d in prefs.devices):
    prefs.compute_device_type = 'METAL'
    for d in prefs.devices:
        d.use = d.type == 'METAL'
    studio.cycles.device = 'GPU'
studio.render.use_persistent_data = True
studio.cycles.samples = 26
studio.cycles.max_bounces = 5
studio.cycles.diffuse_bounces = 3
studio.cycles.glossy_bounces = 3
studio.cycles.adaptive_threshold = 0.018
studio.cycles.use_denoising = True
studio.cycles.sample_clamp_indirect = 3
studio.render.image_settings.file_format = 'WEBP'
studio.render.image_settings.color_mode = 'RGB'
studio.render.image_settings.quality = 88
studio.view_settings.exposure = -1.41
cam.data.type = 'PERSP'
cam.data.sensor_width = 36
cam.data.sensor_fit = 'HORIZONTAL'
cam.data.shift_x = cam.data.shift_y = 0
cam.data.dof.use_dof = True
cam.data.dof.aperture_blades = 9
cam.data.clip_end = 10
# Room light, a long window, and a pair of ceiling fixtures.
for ob in list(rig.objects):
    if ob.type == 'LIGHT':
        bpy.data.objects.remove(ob, do_unlink=True)
bg.inputs['Strength'].default_value = 0.21
lamp('Soft window', (-575, -250, 578), (15, 25, 0), 345, 575, 23.4, (0.86, 0.941, 1))
lamp('Ceiling', (-120, 290, 900), (0, 50, 0), 740, 155, 8.95, (1, 0.958, 0.905))
lamp('Far fixture', (405, 372, 650), (-10, 45, 0), 500, 94, 5.2, (1, 0.928, 0.81))
lamp('Edge reflection', (660, -160, 390), (0, -120, 0), 104, 370, 2.45, (0.88, 0.954, 1))
lamp('Light on faces', (64, -662, 308), (0, -235, 10), 475, 245, 6.2, (1, 0.96, 0.916))

mat = bpy.data.materials['Felt  ·  bottle green']
tree = mat.node_tree
nodes = tree.nodes
link = tree.links.new
bs = nodes['Principled BSDF']
bs.inputs['Sheen Weight'].default_value = 0.055
bs.inputs['Sheen Tint'].default_value = (0.18, 0.55, 0.43, 1)
uv = next(n for n in nodes if n.type == 'TEX_COORD')
lo, hi = next(n for n in nodes if n.type == 'VALTORGB').color_ramp.elements
lo.color = (0.005, 0.044, 0.055, 1)
hi.color = (0.021, 0.193, 0.19, 1)
fine = next(n for n in nodes if n.type == 'TEX_NOISE')
fine.inputs['Scale'].default_value = 1090
fine.inputs['Roughness'].default_value = 0.72
bump = next(n for n in nodes if n.type == 'BUMP')
bump.inputs['Strength'].default_value = 0.28
bump.inputs['Distance'].default_value = 0.000094
macro = nodes.new('ShaderNodeTexNoise')
macro.inputs['Scale'].default_value = 24
macro.inputs['Detail'].default_value = 6
link(uv.outputs['Object'], macro.inputs['Vector'])
mix = nodes.new('ShaderNodeMixRGB')
mix.inputs[0].default_value = 0.125
link(fine.outputs['Fac'], mix.inputs[1])
link(macro.outputs['Fac'], mix.inputs[2])
link(mix.outputs['Color'], next(n for n in nodes if n.type == 'VALTORGB').inputs[0])


def finish(name, color, rough, metal=0, coat=0):
    m = bpy.data.materials.new(name)
    i = m.node_tree.nodes['Principled BSDF'].inputs
    i['Base Color'].default_value = (*color, 1)
    i['Roughness'].default_value = rough
    i['Metallic'].default_value = metal
    i['Coat Weight'].default_value = coat
    i['Coat Roughness'].default_value = 0.18
    return m


def turn(s, x, y):
    return [(x, y), (-y, x), (-x, -y), (y, -x)][s]


def block(m, x, y, z, w, d, h, r=0, a=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x * 0.001, y * 0.001, z * 0.001))
    ob = bpy.context.object
    ob.name = m.name
    ob.scale = (w * 0.001, d * 0.001, h * 0.001)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.rotation_euler[2] = radians(a)
    ob.data.materials.append(m)
    if r:
        bevel = ob.modifiers.new('Rolled edge', 'BEVEL')
        bevel.width = r * 0.001
        bevel.segments = 5 if r > 1 else 3
        bevel.harden_normals = True
    return ob


def disk(m, x, y, z, r, h):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=96, radius=r * 0.001, depth=h * 0.001, location=(x * 0.001, y * 0.001, z * 0.001)
    )
    o = bpy.context.object
    o.data.materials.append(m)
    b = o.modifiers.new('Radius', 'BEVEL')
    b.width = 0.00022
    b.segments = 4
    b.harden_normals = True
    return o


# The outer room and frame lie below the cloth. Leave the dice cup open.
felt_obj = bpy.data.objects['Felt']
felt_obj.scale.x = felt_obj.scale.y = 0.313
# Texture coordinates are in the unscaled mesh's space.
fine.inputs['Scale'].default_value *= 0.313
macro.inputs['Scale'].default_value *= 0.313
outer = finish('Table body', (0.006, 0.01, 0.014), 0.51)
floor = finish('Room', (0.027, 0.022, 0.019), 0.78)
block(floor, 0, 0, -635, 12000, 12000, 16)
block(outer, 0, 0, -56, 702, 702, 79, 9)
top = block(outer, 0, 0, -8.2, 702, 702, 15, 5)
seam = finish('Shadow inside slot', (0.003, 0.011, 0.013), 0.68)
rubber = finish('Rubber', (0.004, 0.025, 0.022), 0.56)
rail = finish('Blue black lacquer', (0.009, 0.021, 0.046), 0.23, 0.18, 0.46)
steel = finish('Brushed aluminum', (0.47, 0.54, 0.58), 0.32, 0.72)
pearl = finish('Die surround', (0.5, 0.516, 0.496), 0.33, 0.28)
orange = finish('Switches', (0.96, 0.279, 0.015), 0.31, 0.05, 0.2)
rail_tree = rail.node_tree
n = rail_tree.nodes
cloud = n.new('ShaderNodeTexNoise')
cloud.inputs['Scale'].default_value = 26
cloud.inputs['Detail'].default_value = 7
cloud.inputs['Roughness'].default_value = 0.79
cloud.inputs['Distortion'].default_value = 0.5
rail_tree.links.new(n.new('ShaderNodeTexCoord').outputs['Object'], cloud.inputs['Vector'])
var = n.new('ShaderNodeValToRGB')
var.color_ramp.elements[0].color = (0.005, 0.013, 0.024, 1)
var.color_ramp.elements[0].position = 0.3
var.color_ramp.elements[1].color = (0.03, 0.066, 0.124, 1)
var.color_ramp.elements[1].position = 0.733
rail_tree.links.new(cloud.outputs['Fac'], var.inputs[0])
rail_tree.links.new(var.outputs[0], n['Principled BSDF'].inputs['Base Color'])


def line(x, y, x2, y2, width=0.61, m=seam):
    return block(
        m,
        (x + x2) / 2,
        (y + y2) / 2,
        0.024,
        hypot(x2 - x, y2 - y),
        width,
        0.046,
        0,
        atan2(y2 - y, x2 - x) * 180 / pi,
    )


# The editor tracks the tiles only. Leave the score windows unlit.
smoked = finish('Tinted glass', (0.009, 0.007, 0.01), 0.22, 0.15, 0.16)
for s in range(4):

    def border(x, y, z, w, d, h, m, r, s=s):
        block(m, *turn(s, x, y), z, w, d, h, r, s * 90)

    def cut(x, y, x2, y2, w=0.6, s=s):
        line(*turn(s, x, y), *turn(s, x2, y2), w)

    # Butt joints of the automatic table's four lifting panels.
    cut(-146, -146, 146, -146, 0.55)
    cut(65, -65, 141, -141, 1.37)
    cut(141, -141, 141, -146, 0.87)
    for k in (-1, 1):
        cut(-172, -215 + 16 * k, 205, -215 + 16 * k, 0.79)
        cut(k * 188.5 + 16.5, -231, k * 188.5 + 16.5, -199, 0.82)
    border(0, -311, 2.5, 622, 7, 6, rubber, 1)
    border(0, -332, 3, 628, 38, 10, rail, 3)
    border(332, -332, 3.6, 38.2, 38.2, 11.4, rail, 3.8)
    border(332, -332, 9.6, 23, 23, 1.1, steel, 0.55)
    border(332, -332, 10.1, 21, 21, 0.73, outer, 0.29)
    border(0, -316, 7.55, 620, 1.4, 1, steel, 0.42)
    border(0, -347, 7.9, 624, 1, 0.45, steel, 0.16)
    border(0, -333, 8.02, 138, 23, 1.1, steel, 0.52)
    border(0, -333, 8.43, 136, 21, 0.9, outer, 0.42)
    for u in (-42, -14, 14, 42):
        border(u, -333, 8.94, 25, 10, 0.44, smoked, 0.17)

plate = block(pearl, 0, 0, 0.05, 137, 137, 1.1, 0.5)
second = center()
for ob in [felt_obj, plate, top]:
    # Open a hole for a physical cup in the tabletop and trim.
    bpy.ops.mesh.primitive_cylinder_add(vertices=112, radius=0.0292, depth=0.036)
    cutter = bpy.context.object
    mod = ob.modifiers.new('Opening', 'BOOLEAN')
    mod.object = cutter
    mod.operation = 'DIFFERENCE'
    mod.solver = 'EXACT' if ob.name != 'Felt' else 'FLOAT'
    bpy.context.view_layer.objects.active = ob
    for m in list(ob.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.data.objects.remove(cutter, do_unlink=True)
console = bpy.data.objects['Central dice well']
for vertex in console.data.vertices:
    if vertex.co.xy.length < 0.0264:
        vertex.co.z -= 0.0125
console.data.update()

# The two dice share a mesh with different finishes.
for slot in second.material_slots:
    bs = slot.material.node_tree.nodes['Principled BSDF']
    color = bs.inputs['Base Color'].default_value
    c = (0.66, 0.007, 0.009, 1) if color[1] > 0.25 else (0.95, 0.93, 0.89, 1)
    m = slot.material.copy()
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = c
    slot.link = 'OBJECT'
    slot.material = m
for s in range(4):
    block(orange, *turn(s, -1.8, -45.2), 1.97, 16.8, 5.1, 0.54, 0.26, s * 90)
    block(rubber, *turn(s, 0, -63.35), 0.62, 70, 8.32, 0.28, 0.13, s * 90)
# Give the dice well a thin optically clear cover.
glass = finish('Lens', (0.98, 0.985, 0.99), 0.12)
gi = glass.node_tree.nodes['Principled BSDF'].inputs
gi['Transmission Weight'].default_value = 1
gi['IOR'].default_value = 1.45
# Use a thin transparent pane to keep the dice visible even at low angles.
g = glass.node_tree
tran = g.nodes.new('ShaderNodeBsdfTransparent')
mixG = g.nodes.new('ShaderNodeMixShader')
mixG.inputs[0].default_value = 0.16
g.links.new(tran.outputs[0], mixG.inputs[1])
g.links.new(g.nodes['Principled BSDF'].outputs[0], mixG.inputs[2])
g.links.new(mixG.outputs[0], g.nodes['Material Output'].inputs[0])
disk(glass, 0, 0, 1.34, 29, 0.57)

# Reproduce this projection in the editor with the same full-frame view.
alt, az = radians(41), radians(-4)
target = Vector((0, -47, 12))
dist = 1080
width = 641
pos = target + dist * Vector((sin(az) * cos(alt), -cos(az) * cos(alt), sin(alt)))
place(cam, pos)
aim(cam, target * 0.001)
cam.data.lens = dist * 36 / width
cam.data.dof.focus_distance = (dist - 91) * 0.001
cam.data.dof.aperture_fstop = 11
studio.render.resolution_x = 2880
studio.render.resolution_y = 2000
bpy.context.view_layer.update()
for s in range(4):
    x, y = turn(s, 0, -63.35)
    uv = world_to_camera_view(studio, cam, Vector((x, y, 0.79)) * 0.001)
    print('Riichi position', s, round(uv.x * 2880, 3), round((1 - uv.y) * 2000, 3), flush=True)
print('Camera', pos, 'mm', cam.data.lens, 'mm lens', studio.cycles.device, flush=True)
studio.render.filepath = str(job / 'cloth.webp')
bpy.ops.render.render(write_still=True)
