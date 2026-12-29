"""Unmarked 26 mm × 2.4 mm Japanese mahjong chips in five resin colors."""
import numpy as np
from solid import Solid, circle, connect, unit, save_svg

COLORS = {'red':('c63439','赤'), 'blue':('2676b9','青'), 'green':('24945d','緑'),
          'yellow':('f8c736','黄'), 'white':('f0f2f4','白')}
FLUTES = 40
# Radius, height above the midplane and height of each radial rib.
# The two concentric rails are the load-bearing surfaces on stacked chips.
PROFILE = [
    (7.92,1.015,0),(8.03,1.035,0),(8.16,1.16,0),(8.23,1.2,0),
    (8.45,1.2,0),(8.52,1.165,0),(8.66,1.035,0),(8.74,1.015,0),
    (8.96,1.015,0),(9.10,1.015,.064),(9.24,1.015,.163),
    (11.55,1.015,.163),(11.68,1.015,.068),(11.81,1.015,0),
    (11.95,1.015,0),(12.03,1.035,0),(12.17,1.165,0),(12.25,1.2,0),
    (12.68,1.2,0),(12.81,1.174,0),(12.91,1.11,0),(12.98,1.0,0),(13,.88,0)
]

def lathe():
    # Smooth shoulders meet a straight outer sleeve. Six samples per pitch
    # round the raised grips without softening the plane of the center.
    lift = np.tile([1.,1.,.09,0.,0.,.91],FLUTES)
    n = len(lift)
    spokes = circle(n)
    p = np.array([np.c_[r*spokes,z+a*lift] for r,z,a in PROFILE])
    tangents = unit(np.roll(p,-1,axis=1)-np.roll(p,1,axis=1))
    slopes = unit(np.diff(p,axis=0))
    radial = np.concatenate([slopes[:1],unit(slopes[:-1]+slopes[1:]),slopes[-1:]])
    normals = unit(np.cross(radial,tangents))
    normals[0] = [0,0,1]
    normals[-1] = np.c_[spokes,np.zeros(n)]
    both = np.concatenate((p,p[::-1]*[1,1,-1]))
    ns = np.concatenate((normals,normals[::-1]*[1,1,-1]))
    nodes = both.reshape(-1,3)
    cap = len(nodes)
    i = np.arange(n)
    fan = np.stack((i,(i+1)%n,np.full(n,cap)),axis=1)
    z = PROFILE[0][1]
    return (np.vstack((nodes,[0,0,z],[0,0,-z])),
            np.vstack((ns.reshape(-1,3),[0,0,1],[0,0,-1])),
            np.vstack((fan,connect(n,len(both))[:,::-1],
                       fan[:,::-1]+[1,cap-n,cap-n])))

def draw(color,label):
    # The narrow light and dark sides of each raised bar depend on its
    # direction relative to the same upper-left light as the outer rails.
    ribs=[]
    for i in range(FLUTES):
        angle=360*i/FLUTES
        incidence=np.cos(np.deg2rad(angle+38))
        lit=1 if incidence<0 else -1
        opacity=round(.14+.32*abs(incidence),3)
        ribs.append(f'''    <g transform="rotate({angle:g}) scale({lit} 1)" opacity="{opacity}">
      <path fill="#140f16" d="M.38-9.06.51-11.72.82-11.65.66-9.01Z"/>
      <path fill="#fffefa" d="M-.38-9.08-.51-11.72-.73-11.65-.57-9.05Z"/>
    </g>''')
    marks='\n'.join(ribs)
    stem='chip-'+color
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="26mm" height="26mm" viewBox="-13 -13 26 26" role="img">
  <title>チップ・{label}</title>
  <defs>
    <linearGradient id="{stem}-light" x1=".25" y1="0" x2=".75" y2="1">
      <stop stop-color="#fffff4" stop-opacity=".12"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/>
      <stop offset=".61" stop-color="#191b33" stop-opacity="0"/><stop offset="1" stop-color="#16192c" stop-opacity=".15"/>
    </linearGradient>
    <linearGradient id="{stem}-chamfer" x1=".14" y1=".1" x2=".86" y2=".9">
      <stop stop-color="#fff" stop-opacity=".85"/><stop offset=".135" stop-color="#fffee7" stop-opacity=".24"/>
      <stop offset=".49" stop-color="#383847" stop-opacity=".11"/><stop offset="1" stop-color="#120d1c" stop-opacity=".55"/>
    </linearGradient>
    <radialGradient id="{stem}-grip">
      <stop offset=".59" stop-color="#281620" stop-opacity="0"/>
      <stop offset=".617" stop-color="#140d17" stop-opacity=".21"/>
      <stop offset=".637" stop-color="#fff" stop-opacity=".15"/>
      <stop offset=".652" stop-color="#fff" stop-opacity=".08"/>
      <stop offset=".676" stop-color="#241d30" stop-opacity=".23"/>
      <stop offset=".715" stop-color="#120f26" stop-opacity=".04"/>
      <stop offset=".882" stop-color="#120f26" stop-opacity=".04"/>
      <stop offset=".913" stop-color="#190e27" stop-opacity=".24"/>
      <stop offset=".94" stop-color="#fff" stop-opacity=".115"/>
      <stop offset=".976" stop-color="#fff" stop-opacity=".07"/>
      <stop offset="1" stop-color="#0d0e1a" stop-opacity=".22"/>
    </radialGradient>
  </defs>
  <circle r="13" fill="#{color}"/>
  <circle r="13" fill="url(#{stem}-light)"/>
  <circle r="13" fill="url(#{stem}-grip)"/>
  <g data-part="grip">
{marks}
  </g>
  <g fill="none" stroke="url(#{stem}-chamfer)">
    <circle r="12.82" stroke-width=".27"/>
    <circle r="12.12" transform="rotate(180)" stroke-width=".20"/>
    <circle r="8.56" stroke-width=".21"/>
    <circle r="8.11" transform="rotate(180)" stroke-width=".19"/>
  </g>
</svg>"""

def build():
    profile=lathe()
    for name,(hex_color,label) in COLORS.items():
        stem='chip-'+name
        m=Solid()
        m.material('Resin',hex_color,.265)
        m.add('Resin',*profile)
        m.save(stem)
        save_svg(stem,draw(hex_color,label))

if __name__=='__main__':
    build()
