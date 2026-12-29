"""Small tools for drawing the bonus tiles. All dimensions use the 120 x 160 face."""
from pathlib import Path
import math
import numpy as np
import shapely as sh
from shapely import affinity as aff
from svg.path import parse_path, Move, Close, Line

ROOT = Path(__file__).resolve().parents[1]
RED, BLUE, GREEN, INK = '#9C292E', '#1C4C89', '#115344', '#152E3C'
def merge(*shapes):
    return sh.union_all(shapes)

def ellipse(x,y,rx,ry=None,angle=0):
    area=aff.scale(sh.Point(0,0).buffer(1,quad_segs=24),rx,ry or rx)
    return aff.translate(aff.rotate(area,angle),x,y)

def move(g,x,y,angle=0,scale=1):
    return aff.translate(aff.rotate(aff.scale(g,scale,scale,origin=(0,0)),angle,origin=(0,0)),x,y)

def points(d):
    out=[]
    for segment in parse_path('M'+d):
        if isinstance(segment,Move):out.append([segment.end.real,segment.end.imag])
        elif not isinstance(segment,Close):
            n=1 if isinstance(segment,Line) else max(7,math.ceil(segment.length(error=1e-4)/.55))
            for t in range(1,n+1):
                p=segment.point(t/n)
                out.append([p.real,p.imag])
    return np.array(out)

def shape(d):
    return sh.Polygon(points(d)).buffer(0)

def pen(d,w=2):
    path=sh.LineString(points(d))
    if isinstance(w,(int,float)):
        return path.buffer(w/2,quad_segs=6)
    # Interpolate the pressure along the path. A round nib blends the joins.
    u=np.linspace(0,1,max(6,1+math.ceil(path.length/.48)))
    pts=sh.get_coordinates(sh.line_interpolate_point(path,u,normalized=True))
    r=np.interp(u,np.linspace(0,1,len(w)),w)/2
    return sh.union_all(sh.buffer(sh.points(pts),r,quad_segs=5))

def blade(x,y,x1,y1,x2,y2,width):
    """A single tapered leaf on a quadratic centre line."""
    a,b,c=map(np.array,[(x,y),(x1,y1),(x2,y2)])
    mid=(c-a)/np.linalg.norm(c-a)
    normal=np.array([-mid[1],mid[0]])*width/2
    t=np.linspace(0,1,44)[:,None]
    spine=(1-t)**2*a+2*(1-t)*t*b+t**2*c
    half=normal*(np.sin(t*np.pi)**.83)*(1.18-.40*t)
    return sh.Polygon(np.vstack([spine+half,(spine-half)[-2:0:-1]])).buffer(0)

def polygons(area):
    return [p for p in sh.get_parts(area) if p.geom_type=='Polygon' and p.area>.55]

def smooth(g):
    return g.buffer(.26,quad_segs=5).buffer(-.49,quad_segs=5).buffer(.23,quad_segs=5)

def ring(coords):
    def fmt(v):return ('%.2f'%v).rstrip('0').rstrip('.')
    return 'M'+'L'.join(fmt(x)+' '+fmt(y) for x,y in list(coords)[:-1])+'Z'

class Drawing:
    def __init__(self,code,name):
        self.code=code
        self.name=name
        self.layers=[]

    def add(self,color,*objects,space=1.12):
        self.layers.append((color,merge(*objects),space))

    def save(self):
        # Keep a sliver of ivory between different colours, as on cut tiles.
        pieces={}
        for color,area,gap in self.layers:
            for other in pieces:
                if color!=other:
                    pieces[other]=pieces[other].difference(area.buffer(gap))
            pieces[color]=pieces.get(color,sh.Polygon()).union(area)
        paths=[]
        for color,g in pieces.items():
            g=sh.set_precision(smooth(g).simplify(.085),.01)
            polys=polygons(g)
            x0,y0,x1,y1=g.bounds
            assert 9<=x0<x1<=111 and 11<=y0<y1<=149,(self.code,color,g.bounds)
            for p in sorted(polys,key=lambda z:(z.bounds[1],z.bounds[0])):
                d=ring(p.exterior.coords)+''.join(ring(r.coords) for r in p.interiors if sh.Polygon(r).area>.52)
                paths.append(f'<path fill="{color}" fill-rule="evenodd" d="{d}"/>')
        (ROOT/'faces').mkdir(exist_ok=True)
        svg=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160" role="img">',
             f'<title>{self.name}</title>',f'<g data-layer="face" id="marks-{self.code}">',*paths,'</g>','</svg>']
        (ROOT/'faces'/(self.code+'.svg')).write_text('\n'.join(svg)+'\n',encoding='utf-8')
        print(self.code,self.name,len(paths),'paths')
