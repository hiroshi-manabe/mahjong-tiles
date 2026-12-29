"""A twelve-millimetre white Japanese die. One model and all six SVG faces."""
from itertools import product
import numpy as np
import shapely as sh
from solid import Solid, bowl, save_svg, unit

HALF, ROUND = 6., 1.52
FLAT = HALF - ROUND
WHITE = 'edeae5'
SPOTS = {
    1: [(0,0)],
    2: [(-1,-1),(1,1)],
    3: [(-1,-1),(0,0),(1,1)],
    4: list(product((-1,1),repeat=2)),
    5: [*product((-1,1),repeat=2),(0,0)],
    6: list(product((-1,1),(-1,0,1)))
}

# Facing south with the 1 on top, 2 is west and 5 is east.
X,Y,Z = np.eye(3)
AXES = {1:(Z,Y), 2:(-X,Z), 3:(-Y,Z), 4:(Y,Z), 5:(X,Z), 6:(-Z,Y)}

def marks(face):
    for i,j in SPOTS[face]:
        yield i*2.86,j*2.86,1.77 if face==1 else 1.06

def patch(m,points,norms,faces):
    """Orient a curved patch toward its exterior normals."""
    f = np.array(faces)
    a,b,c = points[f].transpose(1,0,2)
    d = (np.cross(b-a,c-a)*norms[f[:,0]]).sum(axis=1)
    assert abs(d).min()>1e-8
    f[d<0] = f[d<0,::-1]
    m.add('Resin',points,norms,f)

def shoulders(m,n=12):
    # Integer barycentric samples give the spherical corner and its
    # three cylindrical rolls identical boundary vertices and tangents.
    grid = {(i,j):[i,j,n-i-j] for i in range(n+1) for j in range(n+1-i)}
    idx = {k:v for v,k in enumerate(grid)}
    triangles = []
    for i,j in grid:
        if i+j<n:
            triangles.append([idx[i,j],idx[i+1,j],idx[i,j+1]])
        if i+j+1<n:
            triangles.append([idx[i+1,j],idx[i+1,j+1],idx[i,j+1]])
    u = unit(np.array(list(grid.values()),float))
    for signs in product((-1,1),repeat=3):
        patch(m,(FLAT+ROUND*u)*signs,u*signs,triangles)
    a = np.arange(n+1)
    arc = unit(np.stack([a,n-a],axis=1))
    tri = []
    for i in range(n):
        j=i+n+1
        tri.extend([[i,j,j+1],[j+1,i+1,i]])
    for axis in range(3):
        cols = [k for k in range(3) if k!=axis]
        for signs in product((-1,1),repeat=2):
            ns = np.zeros((2*n+2,3))
            ns[:,cols] = np.tile(arc*signs,(2,1))
            p = ROUND*ns
            p[:,cols] += FLAT*np.array(signs)
            p[:,axis] = np.repeat([-FLAT,FLAT],n+1)
            patch(m,p,ns,tri)

def build():
    m=Solid()
    m.material('Resin',WHITE,.182)
    m.material('Red','b62229',.315)
    m.material('Ink','15191c',.34)
    shoulders(m)
    for face,(out,up) in AXES.items():
        basis = np.stack([np.cross(up,out),up,out])
        side = Solid()
        holes = [bowl(side,'Red' if face==1 else 'Ink',x,y,HALF,r,
                      .38 if face==1 else .265,n=48) for x,y,r in marks(face)]
        panel = sh.box(-FLAT,-FLAT,FLAT,FLAT).difference(sh.union_all(holes))
        side.planar('Resin',panel,HALF)
        for mat,parts in side.parts.items():
            for p,ns,t in parts:
                m.add(mat,p@basis,ns@basis,t)
        save_svg(f'die-{face}',drawing(face))
    return m.save('die')

def drawing(face):
    # Highlights bend around the rolled edges. The brightest part of a
    # recessed pip is opposite the reflection on the surrounding plastic.
    stops = ('731317','b01e27','d7423d','ff9990') if face==1 else ('060a0c','111619','282f34','869098')
    spots = ''.join(f'    <circle cx="{6+x:g}" cy="{6-y:g}" r="{r}"/>\n' for x,y,r in marks(face))
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="12mm" height="12mm" viewBox="0 0 12 12" role="img">
  <title>サイコロ・{face}</title>
  <defs>
    <linearGradient id="face" x2="0" y2="1">
      <stop stop-color="#b1adaa"/><stop offset=".035" stop-color="#e3e0da"/>
      <stop offset=".10" stop-color="#f3f1eb"/><stop offset=".20" stop-color="#{WHITE}"/>
      <stop offset=".84" stop-color="#{WHITE}"/><stop offset=".905" stop-color="#e4e0db"/>
      <stop offset=".96" stop-color="#cecac5"/><stop offset="1" stop-color="#918d89"/>
    </linearGradient>
    <linearGradient id="edge">
      <stop stop-color="#5a5147" stop-opacity=".24"/><stop offset=".045" stop-color="#fffbeb" stop-opacity=".18"/>
      <stop offset=".15" stop-color="#fffbeb" stop-opacity="0"/><stop offset=".84" stop-color="#374458" stop-opacity="0"/>
      <stop offset=".965" stop-color="#374458" stop-opacity=".116"/><stop offset="1" stop-color="#30333d" stop-opacity=".35"/>
    </linearGradient>
    <radialGradient id="pip" cx=".30" cy=".18" r=".92" fx=".28" fy=".1">
      <stop stop-color="#{stops[0]}"/><stop offset=".66" stop-color="#{stops[1]}"/>
      <stop offset=".795" stop-color="#{stops[2]}"/><stop offset=".86" stop-color="#{stops[3]}"/>
      <stop offset=".935" stop-color="#{stops[2]}"/><stop offset="1" stop-color="#{stops[1]}"/>
    </radialGradient>
  </defs>
  <rect width="12" height="12" rx="{ROUND}" fill="url(#face)"/>
  <rect width="12" height="12" rx="{ROUND}" fill="url(#edge)"/>
  <g fill="none" stroke-linecap="round">
    <path d="M.91 1Q1.2.67 1.78.67H10.2Q10.88.67 11.13 1" stroke="#fff" stroke-width=".15" opacity=".87"/>
    <path d="M.91 1.14Q.6 1.42.6 1.97V9.9Q.6 10.41.77 10.66" stroke="#fffdf6" stroke-width=".18" opacity=".84"/>
    <path d="M11.27 1.7V10.12M10.95 10.9Q10.61 11.22 10.12 11.22H1.78Q1.3 11.22.99 10.96" stroke="#faffff" stroke-width=".12" opacity=".65"/>
    <path d="M11.07 10.71Q11.25 10.49 11.29 10.12" stroke="#fff" stroke-width=".22" opacity=".83"/>
  </g>
  <g fill="url(#pip)" data-value="{face}">
{spots}  </g>
</svg>"""

if __name__=='__main__':
    build()
