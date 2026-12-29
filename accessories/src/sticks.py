"""Two-sided Japanese scoring sticks. All dimensions are millimetres."""
import numpy as np
import shapely as sh
from scipy.spatial import Delaunay

import solid

WIDTH, HEIGHT, THICKNESS = 66, 7, 3
CORNER, END, LONG = 1.03, .54, .95
CROWN = .12  # Drop per face from the centerline to the long shoulder.
X, Y, Z = np.array([WIDTH, HEIGHT, THICKNESS]) / 2
FACE_HALF = Y - LONG
IVORY = 'edeae5'
PIGMENTS = {'ink':'142431', 'red':'aa2930', 'white':'fffaf1'}
COLORS = {100:'f0f2f4', 500:'24945d', 1000:'2676b9', 5000:'f8c736', 10000:'c63439'}
DEBT = '262934'


def pips(points, color=None):
    """Return the x, y, radius and paint of each pip, with the origin at center."""
    if points == 100:
        return [(x, y, .87, color or 'ink') for x in (-4.2, -1.4, 1.4, 4.2) for y in (-1.37, 1.37)]
    if points == 500:
        return [(x, 0, .87, color) for x in (-5.6, -2.8, 0, 2.8, 5.6)]
    paint = color or 'red'
    dots = [(0, 0, 1.45, paint)]
    if points >= 5000:
        dots.extend((x, y, .79, paint) for x in (-2.57, 2.57) for y in (-1.4, 1.4))
    if points == 10000:
        dots.extend((x, 0, .79, paint) for x in (-4.75, 4.75))
        dots.extend((x, 0, 1.3, color or 'ink') for x in (-9.7, 9.7))
    return dots


def boundary():
    """Parametrize each plan corner by angle, each straight by distance.

    The four strips meet on the same ring, so the tip can keep the original
    roll even where it blends into the more rounded longitudinal edge.
    """
    centers = np.array([[1, 1], [-1, 1], [-1, -1], [1, -1]]) * [X-CORNER, Y-CORNER]
    c, a, dc, da = [], [], [], []
    for i, p in enumerate(centers):
        step = centers[(i+1) % 4] - p
        for angle in np.linspace(i, i+1, 21) * np.pi/2:
            c.append(p)
            a.append(angle)
            dc.append([0, 0])
            da.append(1)
        n = 24 if i % 2 else 44
        for v in np.arange(1, n)/n:
            c.append(p + step*v)
            a.append((i+1)*np.pi/2)
            dc.append(step/np.linalg.norm(step))
            da.append(0)
    return tuple(np.array(v) for v in (c, a, dc, da))


def shell(mesh, crown):
    c, a, dc, da = boundary()

    def sample(u, t):
        angle = a + u*da
        direction = np.stack([np.cos(angle), np.sin(angle)], axis=1)
        run = direction * [END, LONG]
        face = c + u*dc + CORNER*direction - run
        y = face[:, 1]
        rise = END + (LONG-END)*direction[:, 1]**2
        # t increases from the broad face to the straight side. At either
        # end the quarter-circle is tangent to its neighbouring surface.
        s, cos = np.sin(t), np.cos(t)
        xy = face + s*run
        z = Z - rise*(1-cos) - crown*(y/FACE_HALF)**2
        # Match the crown's slope at the join, keeping the side height fixed.
        z -= (2*crown*y/FACE_HALF**2)*run[:, 1]*s*cos**3
        return np.c_[xy, z]

    points, normals = [], []
    eps = 1.e-5
    for t in np.linspace(0, np.pi/2, 17):
        p = sample(0, t)
        du = sample(eps, t) - sample(-eps, t)
        dt = sample(0, t+eps) - sample(0, t-eps)
        n = solid.unit(np.cross(dt, du))
        if t == 0:
            n = solid.unit(np.c_[np.zeros(len(a)), 2*crown*p[:, 1]/FACE_HALF**2, np.ones(len(a))])
        points.append(p)
        normals.append(n)

    def mirror(rings):
        return np.concatenate([np.array(rings)*[1,1,-1], rings[::-1]]).reshape(-1,3)
    mesh.add('resin', mirror(points), mirror(normals), solid.connect(len(a), len(points)*2))
    return points[0][:, :2].round(10)


def surface(mesh, rim, marks, crown):
    """Triangulate the broad faces and bend each recessed dot with its rim."""
    pigments = solid.Solid()
    holes = []
    for x, y, r, paint in marks:
        hole = solid.bowl(pigments, paint, x, y, Z, r, r*.23, n=48 if r > 1 else 32)
        holes.append(hole)
    region = sh.Polygon(rim, [h.exterior for h in holes])
    assert region.is_valid
    xy = [rim] + [np.array(h.exterior.coords)[:-1] for h in holes]
    if crown:
        # Interior vertices keep the long spans from bridging the crown.
        x, y = np.meshgrid(np.linspace(-32.05, 32.05, 105), np.linspace(-2.33, 2.33, 21))
        xy.append(np.c_[x.ravel(), y.ravel()][sh.contains_xy(region.buffer(-.12), x, y).ravel()])
    xy = np.vstack(xy)
    faces = Delaunay(xy).simplices
    mid = xy[faces].mean(axis=1)
    faces = faces[sh.contains_xy(region, *mid.T)]
    # One boundary per bowl, plus the outside rim.
    assert len(faces) == 2*len(xy) - len(rim) - sum(len(h.exterior.coords)-1 for h in holes) + 2*len(holes)-2
    pigments.add('resin', np.c_[xy, np.full(len(xy), Z)], [0,0,1], faces)
    for paint, parts in pigments.parts.items():
        for vertices, ns, triangles in parts:
            p, n = vertices.copy(), ns.astype(float)
            p[:, 2] -= crown*(p[:, 1]/FACE_HALF)**2
            # Inverse transpose of the bend, including on the painted bowls.
            n[:, 1] += n[:, 2]*2*crown*p[:, 1]/FACE_HALF**2
            mesh.add(paint, p, n, triangles)
            mesh.add(paint, p*[1,1,-1], n*[1,1,-1], triangles[:, ::-1])


def model(stem, resin, dots, crown=CROWN):
    m = solid.Solid()
    m.material('resin', resin, .205)
    for pigment in sorted({dot[-1] for dot in dots}):
        m.material(pigment, PIGMENTS[pigment], .32, 1.49)
    rim = shell(m, crown)
    surface(m, rim, dots, crown)
    m.save(stem)


def gradient(name, stops, *, across=False):
    axis = 'x2="1" y2="0"' if across else 'x2="0" y2="1"'
    lines = [f'    <linearGradient id="{name}" {axis}>']
    for pos, color, alpha in stops:
        lines.append(f'      <stop offset="{pos:g}" stop-color="#{color}" stop-opacity="{alpha:g}"/>')
    return '\n'.join([*lines, '    </linearGradient>'])


def front(stem, title, resin, dots):
    # A soft reflection spreads across the crown. The lower shoulder
    # catches a narrower strip, with the darkest shading at the outside edge.
    light, shade = 'fffdf7', '10182a'
    edge = gradient(stem+'-edge', [
        (0, shade, .36), (.026, shade, .14), (.065, shade, .045),
        (.105, light, .055), (.138, light, .21), (.19, light, .34),
        (.25, light, .275), (.335, light, .125), (.465, light, .016),
        (.59, shade, .008), (.74, shade, .035), (.85, shade, .095),
        (.879, shade, .125), (.902, light, .03), (.916, light, .33),
        (.93, light, .065), (.95, shade, .13), (.982, shade, .27),
        (1, shade, .48)])
    tip = gradient(stem+'-tip', [
        (0, shade, .32), (.003, light, .01), (.006, light, .45),
        (.0105, light, .06), (.022, light, 0), (.98, shade, 0),
        (.991, shade, .035), (.993, light, .21), (.996, shade, .09),
        (1,shade,.47)], across=True)
    defs = f'''{edge}
{tip}
    <radialGradient id="{stem}-cup" cx=".68" cy=".77" r=".79">
      <stop offset="0" stop-color="#fffaf3" stop-opacity=".44"/>
      <stop offset=".125" stop-color="#fffaf3" stop-opacity=".165"/>
      <stop offset=".42" stop-color="#070911" stop-opacity=".045"/>
      <stop offset=".72" stop-color="#070911" stop-opacity=".20"/>
      <stop offset="1" stop-color="#070911" stop-opacity=".60"/>
    </radialGradient>
    <radialGradient id="{stem}-lip">
      <stop offset=".78" stop-color="#0d0c10" stop-opacity="0"/>
      <stop offset=".94" stop-color="#0d0c10" stop-opacity=".12"/>
      <stop offset="1" stop-color="#0d0c10" stop-opacity=".45"/>
    </radialGradient>'''
    marks = []
    for x, y, r, paint in dots:
        # Avoid double antialiasing against the neighboring resin. The
        # colored disc defines the boundary, with the reflection inside it.
        marks.append(f'''    <g transform="translate({WIDTH/2+x:g} {HEIGHT/2-y:g})">
      <circle r="{r:g}" fill="#{PIGMENTS[paint]}"/>
      <circle r="{r:g}" fill="url(#{stem}-cup)"/>
      <circle r="{r:g}" fill="url(#{stem}-lip)"/>
    </g>''')
    points = '\n'.join(marks)
    rect = f'width="{WIDTH}" height="{HEIGHT}" rx="{CORNER}"'
    solid.save_svg(stem, f'''<svg xmlns="http://www.w3.org/2000/svg" width="{WIDTH}mm" height="{HEIGHT}mm" viewBox="0 0 {WIDTH} {HEIGHT}" role="img">
  <title>{title}</title>
  <defs>
{defs}
  </defs>
  <g data-layer="body">
    <rect {rect} fill="#{resin}"/>
    <rect {rect} fill="url(#{stem}-edge)"/>
    <rect {rect} fill="url(#{stem}-tip)"/>
    <rect x=".06" y=".06" width="65.88" height="6.88" rx=".97" fill="none" stroke="#17141a" stroke-opacity=".12" stroke-width=".12"/>
    <path d="M.43 1.28 Q.41 .43 1.32 .43 M64.66 6.58 Q65.56 6.58 65.56 5.75" fill="none" stroke="#fffefe" stroke-width=".14" stroke-linecap="round" opacity=".57"/>
  </g>
  <g data-layer="pips">
{points}
  </g>
</svg>''')


def build():
    variants = [(f'stick-ivory-{v}', f'白点棒 {v:,}点', IVORY, pips(v))
                for v in (100, 1000, 5000, 10000)]
    for v, body in COLORS.items():
        ink = 'ink' if v in (100, 5000) else 'white'
        variants.append((f'stick-color-{v}', f'カラー点棒 {v:,}点', body, pips(v, ink)))
    variants.append(('stick-black', '箱下点棒', DEBT, pips(10000, 'white')))
    for stem, title, resin, dots in variants:
        front(stem, title, resin, dots)
        model(stem, resin, dots)


if __name__ == '__main__':
    build()
