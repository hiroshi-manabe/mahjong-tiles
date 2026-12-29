"""Reversible East/South plaque and original yakitori token. Dimensions in mm."""
from math import ceil
from pathlib import Path
from xml.etree import ElementTree as ET
import numpy as np
import shapely as sh
from shapely import affinity
from svg.path import parse_path, Move, Close
from solid import ROOT, Solid, plate, save_svg

ORANGE='ff8619'
INK='1b2027'

# Coordinates for a custom line drawing are tenths of a millimetre.
# The chicken, the skewer and the four kana are all drawn as paths.
BIRD=[
    # The ring handle, shank and point project from behind the chicken.
    (4.2,'M64 191 L112 149 M69 197 L119 154 M201 79 L244 43 L235 60 L211 83'),
    (4.2,'M63 190 C51 179 32 190 35 204 C38 220 59 223 68 209 Q73 199 63 190 Z'),
    (3.9,'M68 177 L83 195 M216 60 L231 76'),
    # Head, breast, rear and three tail feathers.
    (4.9,'M94 98 C89 77 99 59 116 57 C132 54 144 65 149 85 Q168 81 181 92 C195 72 210 72 211 84 Q211 90 202 98 C223 85 234 104 210 111 C229 112 223 132 195 125 C187 151 153 166 128 156 C106 149 96 135 98 113'),
    (4.4,'M94 98 L73 107 L98 113'),
    (3.8,'M94 113 C77 130 96 136 98 123'),
    (4.2,'M106 60 C88 48 100 36 111 48 C108 25 128 25 125 46 C142 30 151 52 131 60'),
    (0,'M107 86 A5.2 5.2 0 1 0 117.4 86 A5.2 5.2 0 1 0 107 86 Z'),
    (3.8,'M128 127 C117 114 129 100 144 104 C153 108 169 111 180 103 C177 113 174 119 167 122 Q172 135 157 134 Q146 146 128 127 Z'),
    (3.2,'M137 115 Q146 123 156 119'),
    (3.8,'M128 156 L123 174 L111 176 M123 174 L130 181 M161 157 L168 169 L182 166 M168 169 L169 176'),
    (2.9,'M115 133 l2 3 M182 117 l-2 3 M150 145 l3 -1'),
    # Hand-lettered やきとり
    (4.1,'M133 200 Q155 188 157 196 Q160 205 147 204 M137 191 L145 215 M146 188 l4 4'),
    (4.1,'M169 195 Q180 195 188 191 M167 202 Q178 203 190 198 M176 187 Q180 199 186 205 L180 205 M171 207 Q166 216 185 214'),
    (4.1,'M204 189 Q204 196 209 201 M220 196 Q196 204 204 212 Q208 216 221 213'),
    (4.1,'M236 190 Q233 200 236 203 L240 198 M249 190 Q253 209 239 215')
]

def lines(d):
    pts=[]
    for segment in parse_path(d):
        if isinstance(segment,Move):
            if pts: yield np.array(pts)
            pts=[(segment.end.real,segment.end.imag)]
        else:
            n=max(1,ceil(segment.length(error=1e-5)/.5))
            for i in range(1,n+1):
                p=segment.point(i/n)
                pts.append((p.real,p.imag))
    if pts: yield np.array(pts)

def bird():
    parts=[]
    for width,d in BIRD:
        for pts in lines(d):
            xy=(pts-[150,125])*[.1,-.1]
            if width:
                shape=sh.LineString(xy).buffer(.05*width,quad_segs=6)
            else:
                shape=sh.Polygon(xy)
            parts.append(shape)
    return sh.union_all(parts).simplify(.009)

def glyph(code):
    parts=[]
    for p in ET.parse(ROOT/'artwork'/(code+'.svg')).findall('.//{*}path'):
        shape=sh.Polygon()
        for pts in lines(p.get('d')):
            shape=shape.symmetric_difference(sh.Polygon(pts*[1,-1]).buffer(0))
        parts.append(shape)
    design=sh.union_all(parts)
    x0,y0,x1,y1=design.bounds
    scale=18.3/(y1-y0)
    design=affinity.translate(design,-(x1+x0)/2,-(y1+y0)/2)
    return affinity.scale(design,scale,scale,origin=(0,0)).simplify(.005).buffer(.027,quad_segs=5)

def contours(shape):
    for part in sh.get_parts(shape):
        yield part.exterior
        yield from part.interiors

def outline(shape):
    def subpath(line):
        xy=np.array(line.coords)[:-1]
        return 'M'+' '.join(f'{x:.4f},{-y:.4f}' for x,y in xy)+'Z'
    return ' '.join(map(subpath,contours(shape)))

def face(name,title,w,h,r,art):
    """Gloss catches on the short edge rolls and the far wall of each cut."""
    x,y=w/2,h/2
    rect=f'<rect x="{-x}" y="{-y}" width="{w}" height="{h}" rx="{r}"'
    def lighting(key,across,stops):
        attr='x2="1" y2="0"' if across else 'x2="0" y2="1"'
        extent=w if across else h
        colors=''.join(f'\n      <stop offset="{((p/extent)%1 if p!=extent else 1):.6f}" stop-color="#{color}" stop-opacity="{a}"/>' for p,color,a in stops)
        return f'<linearGradient id="{name}-{key}" {attr}>{colors}\n    </linearGradient>'
    cool='51220b'
    light='fff8e8'
    side=lighting('side',True,[(0,cool,.51),(.22,cool,.12),(.45,light,.13),(.7,light,.45),(.84,light,.10),(1.9,light,0),
                                  (-2.5,cool,0),(-.88,cool,.07),(-.72,light,.20),(-.58,cool,.08),(-.23,cool,.17),(w,cool,.48)])
    cap=lighting('cap',False,[(0,cool,.42),(.21,cool,.08),(.52,light,.12),(.79,light,.5),(.95,light,.07),(2.3,light,0),
                                 (-3,cool,0),(-1.15,cool,.03),(-.82,light,.3),(-.66,cool,.03),(-.32,cool,.22),(h,cool,.52)])
    defs=marks=''
    if art is not None:
        d=outline(art)
        defs=f'<path id="{name}-art" d="{d}" fill-rule="evenodd"/>\n    <clipPath id="{name}-open"><use href="#{name}-art" clip-rule="evenodd"/></clipPath>'
        offset=.047 if name=='yakitori' else .12
        marks=f'''<g data-layer="ink">
    <use href="#{name}-art" fill="#07121c"/>
    <g clip-path="url(#{name}-open)">
      <use href="#{name}-art" fill="#39424a" transform="translate({offset} {offset})"/>
      <use href="#{name}-art" fill="#{INK}" transform="translate(0 {offset*1.7})"/>
    </g>
  </g>'''
    save_svg(name,f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w}mm" height="{h}mm" viewBox="{-x} {-y} {w} {h}" role="img">
  <title>{title}</title>
  <defs>
    {cap}
    {side}
    {defs}
  </defs>
  <g data-layer="body">
    {rect} fill="#{ORANGE}"/>
    {rect} fill="url(#{name}-side)"/>
    {rect} fill="url(#{name}-cap)"/>
    <g fill="none" stroke="#fff9ec" stroke-linecap="round">
      <path d="M{-x+.77} {-y+3.2} Q{-x+.67} {-y+.62} {-x+3.1} {-y+.79}" stroke-width=".23" opacity=".69"/>
      <path d="M{x-2.8} {y-.81} Q{x-.67} {y-.69} {x-.76} {y-3.05}" stroke-width=".17" opacity=".74"/>
    </g>
  </g>
  {marks}
</svg>''')

def engrave(m,art,z,back,thin):
    """Cut the enamel into the surface, maintaining a common boundary."""
    depth=.078 if thin else .27
    # A small shoulder on the inside of each groove catches a second reflection.
    # Constrained triangulation keeps the strokes intact at counters and tips.
    inner=art.buffer(-(.063 if thin else .168),quad_segs=3).simplify(.006)
    xy=lambda g: sh.get_coordinates(sh.constrained_delaunay_triangles(g)).reshape(-1,4,2)[:,:3].copy()
    for outside,inside in [(art,inner),(inner,None)]:
        points=xy(outside-inside if inside is not None else outside)
        a,b,c=points.transpose(1,0,2)
        area=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0])
        points[area<0]=points[area<0,::-1]
        pts=points.reshape(-1,2)
        recess=np.full(len(pts),depth)
        if inside is not None:
            boundary={tuple(p) for p in sh.get_coordinates(art)}
            recess[[tuple(p) in boundary for p in pts]]=0.
        pos=np.c_[pts,z-recess]
        if back: pos*=(-1,1,-1)
        a,b,c=pos.reshape(-1,3,3).transpose(1,0,2)
        normal=np.cross(b-a,c-a)
        m.add('Enamel',pos,np.repeat(normal,3,axis=0),np.arange(len(pts)))

def build():
    for name,w,t,r,items in [
        ('dealer',55,6,2.6,[('dealer-east','起家マーク・東',glyph('1z')),('dealer-south','起家マーク・南',glyph('2z'))]),
        ('yakitori',30,5,2.35,[('yakitori','焼き鳥マーク',bird()),('yakitori-back','焼き鳥マーク・裏',None)])]:
        m=Solid()
        m.material('Tangerine',ORANGE,.194,1.49)
        m.material('Enamel',INK,.32,1.48)
        surface=plate(m,'Tangerine',w,25,t,r,1.12)
        for back,(key,title,art) in enumerate(items):
            plane=surface
            if art is not None:
                art=sh.set_precision(art,.0001)
                assert art.is_valid and surface.contains(art)
                engrave(m,art,t/2,back,name=='yakitori')
                plane=surface.difference(affinity.scale(art,-1,1,origin=(0,0)) if back else art)
            m.planar('Tangerine',plane,(-1 if back else 1)*t/2,up=not back)
            face(key,title,w,25,r,art)
        m.save(name)

if __name__=='__main__':
    build()
