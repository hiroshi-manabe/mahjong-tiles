"""Build one recessed mesh per tile. Millimetres internally, glTF metres on disk."""
from pathlib import Path
import sys, json, re, struct, xml.etree.ElementTree as ET
from math import pi, cos, sin, sqrt, ceil
from collections import defaultdict
import numpy as np
import shapely as sh
from scipy.spatial import Delaunay, cKDTree
from scipy.ndimage import gaussian_filter, map_coordinates
from svg.path import parse_path, Move, Close
from catalogue import CODES, DOTTED

ROOT = Path(__file__).resolve().parents[1]
ARTWORK = ROOT/'artwork'
W,H,T = 21.,28.,16.
TOP=T/2
SCALE=W/120
# Base Mahjong's physical painter measures shoulder widths and drops in
# units of the short edge. Its colored back is a fraction of tile thickness.
CORNER=.112*W
SIDE=(.060*W,.066*W)
END=(.080*W,.096*W)
BACK=(.075*W,.090*W)
CAP=T*.216/.74114
# Keep the approved Baked 中 as the front-view color reference. The
# same visible red needs different base pigments on different cut profiles.
RED=json.loads((ROOT/'src/reds.json').read_text())
RED_PROFILES={code:p for p in RED['profiles'] for code in p['tiles']}
RED_PROFILES.update({key:RED_PROFILES[base] for key,base in DOTTED.items()})

def red_pigment(code,mat,finish):
    # Preserve the separate material slot of the peacock's train on 一索.
    profile=RED['train'] if mat=='Burgundy' else RED_PROFILES[code]
    return RED['textured'] if finish=='textured' else profile[finish]

MATS={'Ivory':('fffaf0',.255),'Apricot':('f3b265',.265),
      'Indigo':('152e3c',.235),'Vermilion':(RED['face'],.235),
      'Emerald':('115344',.235),'Burgundy':(RED['face'],.235)}
# Coplanar paint and ivory can reflect the same light across the whole
# face at once. Diffuse that highlight while retaining the polished back.
FLAT_ROUGHNESS={'Ivory':.64,'Indigo':.76,'Vermilion':.76,'Emerald':.76,'Burgundy':.76}
COLORS={'#'+MATS[name][0].upper():name for name in FLAT_ROUGHNESS if name not in ('Ivory','Burgundy')}
CIRCLE_N=208
RING=np.arange(CIRCLE_N)*2*pi/CIRCLE_N
CIRC=np.stack([np.cos(RING),np.sin(RING)],axis=1)

# Calibrate the original profile first, so the outer-ring adjustment
# never changes the depth of the smaller cuts in the flower or hub.
PINZU_BASE_MEAN_MM=.225
# The pigment falloff has its own profile. This value never sets
# the depth or normals of the exported grooves.
TINT_DEPTH_MM=.490

def norm(a):
    return a / np.linalg.norm(a,axis=-1,keepdims=True)

def linear(hexcolor):
    s=np.array(list(bytes.fromhex(hexcolor)))/255.
    return np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4).tolist()+[1.]

def connect(n,levels):
    # Rings run counterclockwise. Each next ring is further up, or in.
    i=np.arange(n*(levels-1))
    j=i+1-(i%n==n-1)*n
    return np.stack([i,j,j+n,i,j+n,i+n],axis=1).reshape(-1,3)

class Solid:
    def __init__(self):
        self.parts=defaultdict(list)

    def add(self,mat,pos,ns,tris):
        pos=np.asarray(pos,dtype=float).reshape(-1,3)
        ns=np.broadcast_to(ns,pos.shape)
        idx=np.asarray(tris).reshape(-1,3)
        self.parts[mat].append((pos,ns,idx))

    def planar(self,obj,mat,z):
        if obj.is_empty: return
        triangles=sh.constrained_delaunay_triangles(obj)
        xy=sh.get_coordinates(triangles).reshape(-1,4,2)[:,:3].copy()
        a,b,c=xy.transpose(1,0,2)
        d=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(c[:,0]-a[:,0])*(b[:,1]-a[:,1])
        assert np.all(abs(d)>1e-12),d.min()
        xy[d<0]=xy[d<0,::-1]
        pos=np.column_stack([xy.reshape(-1,2),np.full(xy.size//2,z)])
        self.add(mat,pos,[0.,0.,1.],np.arange(len(pos)))

    def export(self,name,roughness,maps=None):
        buf=bytearray()
        doc={'asset':{'version':'2.0','generator':'Mahjong tiles · vector groove study',
                      'copyright':'Copyright (c) 2026 Hiroshi Manabe · MIT'},
             'scenes':[{'nodes':[0]}],'scene':0,'nodes':[{'name':name,'mesh':0}],
             'meshes':[{'primitives':[],'name':name}],'materials':[],'accessors':[],'bufferViews':[]}
        def access(x,kind,component,target,bounds=False):
            index=len(doc['bufferViews'])
            doc['bufferViews'].append({'buffer':0,'byteOffset':len(buf),'byteLength':x.nbytes,'target':target})
            buf.extend(x.tobytes());buf.extend(bytes(-len(buf)%4))
            acc={'bufferView':index,'componentType':component,'count':len(x),'type':kind}
            if bounds: acc.update(min=x.min(axis=0).tolist(),max=x.max(axis=0).tolist())
            doc['accessors'].append(acc)
            return len(doc['accessors'])-1
        def texture(stem):
            payload=(ROOT/'textures'/(stem+'.png')).read_bytes()
            i=len(doc.setdefault('images',[]))
            doc['images'].append({'name':stem,'mimeType':'image/png','bufferView':len(doc['bufferViews'])})
            doc['bufferViews'].append({'buffer':0,'byteOffset':len(buf),'byteLength':len(payload)})
            buf.extend(payload)
            buf.extend(bytes(-len(buf)%4))
            doc['samplers']=[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}]
            doc.setdefault('textures',[]).append({'source':i,'sampler':0})
            return {'index':i}
        total=0
        for mat,items in self.parts.items():
            pos,normal,tris=zip(*items)
            p=np.round(np.concatenate(pos),8)
            normal=norm(np.concatenate(normal))
            xyz=np.column_stack([p/1000.,normal]).astype('<f4')
            verts,inv=np.unique(xyz,axis=0,return_inverse=True)
            ids=inv.ravel()[np.concatenate([t+o for t,o in zip(tris,np.cumsum([0]+list(map(len,pos))))]).ravel()]
            small=len(verts)<65536
            attrs={'POSITION':access(verts[:,:3],'VEC3',5126,34962,True),
                   'NORMAL':access(verts[:,3:],'VEC3',5126,34962)}
            if mat=='Face':
                uv=.5+verts[:,:2]*np.array([1000/W,-1000/H])
                attrs['TEXCOORD_0']=access(uv.astype('<f4'),'VEC2',5126,34962)
                pbr={'baseColorFactor':[1.,1.,1.,1.],'metallicFactor':0.,
                     'roughnessFactor':roughness['Ivory'],'baseColorTexture':texture(maps['color'])}
                material={'name':name,'pbrMetallicRoughness':pbr}
                if 'normal' in maps:
                    # glTF UVs start at the upper left. Positive tangent-space
                    # Y must point toward the top of the tile (+Y in the bake).
                    tangent=np.tile(np.array([1,0,0,1],dtype='<f4'),(len(verts),1))
                    attrs['TANGENT']=access(tangent,'VEC4',5126,34962)
                    material['normalTexture']=texture(maps['normal'])
                if 'roughness' in maps:
                    pbr.update(roughnessFactor=1.,metallicRoughnessTexture=texture(maps['roughness']))
            else:
                rgb,default_roughness=MATS[mat]
                if mat in ('Vermilion','Burgundy'):
                    rgb=red_pigment(name.split('-')[0],mat,'engraved')
                material={'name':mat,'pbrMetallicRoughness':{
                    'baseColorFactor':linear(rgb),'metallicFactor':0.,
                    'roughnessFactor':roughness.get(mat,default_roughness)}}
            doc['materials'].append(material)
            doc['meshes'][0]['primitives'].append({'material':len(doc['materials'])-1,'attributes':attrs,
                'indices':access(ids.astype('<u2' if small else '<u4'),'SCALAR',5123 if small else 5125,34963)})
            total+=len(ids)//3
        doc['buffers']=[{'byteLength':len(buf)}]
        blob=json.dumps(doc,separators=(',',':')).encode();blob+=b' '*(-len(blob)%4)
        result=struct.pack('<4sIIII',b'glTF',2,28+len(blob)+len(buf),len(blob),0x4e4f534a)
        result+=blob+struct.pack('<II',len(buf),0x004e4942)+buf
        (ROOT/'models'/(name+'.glb')).write_bytes(result)
        print(name,total,'triangles,',len(result),'bytes',flush=True)

def shoulder(t,pair):
    # Quarter ellipse parameterized by normal distance below the face.
    r,d=pair
    if t>=d: return 0.,0.
    if t==0.: return r,0.
    f=t/d
    m=sqrt(f*(2-f))
    return r*(1-m),r*(1-f)/(d*m)

def outline(depth,back=False,steps=28):
    ix,kx=shoulder(depth,BACK if back else SIDE)
    iy,ky=shoulder(depth,BACK if back else END)
    r=CORNER-ix
    pos,normal=[],[]
    # A section's corner centre slides along Y as the two rolls blend.
    for q in range(4):
        sx=1 if q in (0,3) else -1
        sy=1 if q<2 else -1
        for a in np.linspace(q*pi/2,(q+1)*pi/2,steps+1):
            u,v=cos(a),sin(a)
            pos.append((sx*(W/2-CORNER)+r*u,sy*(H/2-iy-r)+r*v,
                        depth-TOP if back else TOP-depth))
            sign=-1 if back else 1
            dz=kx*(1-abs(v))+ky*abs(v)
            normal.append((u,v,sign*dz) if depth else (0.,0.,sign))
    return np.array(pos),norm(np.array(normal))

def body(mesh,compact=False):
    def curve(drop,n):
        angles=np.linspace(0,pi/2,n+1)
        if compact:
            # Sample at uniform angles on the rolled edges. Keep the shoulder
            # transitions and the cap seam at exactly the original heights.
            return np.r_[drop*(1-np.cos(angles[:-1])),drop]
        return drop*np.sin(angles)**2
    steps=8 if compact else 28
    rear=[outline(t,True,steps) for t in curve(BACK[1],7 if compact else 16)]
    heights=sorted(set(curve(END[1],9 if compact else 24))|{SIDE[1]},reverse=True)
    front=[outline(t,False,steps) for t in heights]
    seam=outline(CAP,True,steps)
    def shell(mat,rows):
        xyz,ns=zip(*rows)
        mesh.add(mat,np.concatenate(xyz),np.concatenate(ns),connect(len(xyz[0]),len(xyz)))
    shell('Apricot',rear+[seam])
    shell('Ivory',[seam]+front)
    xy=rear[0][0]; n=len(xy); i=np.arange(n)
    mesh.add('Apricot',np.vstack([xy,[0.,0.,-TOP]]),[0.,0.,-1.],
             np.column_stack([i,np.full(n,n),(i+1)%n]))
    return sh.Polygon(front[-1][0][:,:2])

def paths(d,scale,center):
    # Sample the actual SVG curves, including separate even-odd counters.
    result=[]
    for segment in parse_path(d):
        if isinstance(segment,Move):
            pts=[segment.end]
        elif isinstance(segment,Close):
            xy=np.array([[p.real,-p.imag] for p in pts])*scale+center
            result.append(sh.Polygon(xy).simplify(.0007))
        else:
            steps=max(4,ceil(segment.length(error=1e-6)*scale/.029))
            pts.extend(segment.point(i/steps) for i in range(1,steps+1))
    return result

def points_along(loop,step):
    line=sh.LineString(loop)
    n=max(12,ceil(line.length/step))
    return sh.get_coordinates(sh.line_interpolate_point(line,np.arange(n)*line.length/n))

def sample(poly,step=.065):
    return sh.Polygon(points_along(poly.exterior,step),[points_along(r,step) for r in poly.interiors])

def transforms(s):
    m=np.eye(3)
    for op,args in re.findall(r'(\w+)\(([^)]+)\)',s):
        values=list(map(float,args.replace(',',' ').split()))
        a=np.eye(3)
        if op=='translate':
            a[:2,2]=values
        elif op=='scale':
            a[0,0],a[1,1]=values[0],values[-1]
        elif op=='rotate':
            t=values[0]*pi/180
            a[:2,:2]=[[cos(t),-sin(t)],[sin(t),cos(t)]]
        else: raise ValueError(op)
        m=m@a
    return m

def polygons(obj):
    if obj.is_empty: return
    if obj.geom_type=='Polygon':
        yield obj
    elif hasattr(obj,'geoms'):
        for part in obj.geoms: yield from polygons(part)

def artwork(code):
    # Read the SVGs in this set, preserving inherited fills, local transforms
    # and even-odd counters. The coordinates on the face are in millimetres.
    root=ET.parse(ARTWORK/(code+'.svg')).getroot()[1]
    def walk(node,m,fill):
        tag=node.tag.rsplit('}',1)[-1]
        m=m@transforms(node.get('transform',''))
        fill=node.get('fill',fill)
        if tag=='g':
            for sub in node: yield from walk(sub,m,fill)
            return
        mat=COLORS[fill]
        if code=='1s' and node.get('data-part')=='train':
            assert mat=='Vermilion'
            mat='Burgundy'
        scale=np.linalg.norm(m[:2,0])
        if tag=='circle':
            c=m@np.array([float(node.get('cx','0')),float(node.get('cy','0')),1])
            r=float(node.get('r'))*scale
            n=64 if r>.5 else 36
            a=np.arange(n)*2*pi/n
            unit=np.stack([np.cos(a),np.sin(a)],axis=1)
            yield sh.Polygon(c[:2]+unit*r),mat,'dot',(c[:2],r,unit)
            return
        assert tag=='path'
        part=node.get('data-part')
        d=node.get('d')
        if part in ('outer-rim','rim') and code!='8p':
            arcs=[arc for arc in parse_path(d) if hasattr(arc,'radius')]
            outer,inner=[arc.radius.real*scale for arc in arcs[::2]]
            center=m[:2,2]
            yield sh.Polygon(CIRC*outer+center,[CIRC*inner+center]),mat,'rim',(center,inner,outer)
            return
        rings=paths(d,scale,np.zeros(2))
        # paths() samples in +Y-up coordinates. Apply remaining rotation
        # and translation, including the reflected lower pair of 八索.
        rot=m[:2,:2]@np.diag([1,-1])/scale
        shape=sh.Polygon()
        for ring in rings:
            ring=sh.transform(ring,lambda xy:xy@rot.T+m[:2,2])
            if not ring.is_valid: ring=sh.make_valid(ring)
            shape=shape.symmetric_difference(ring)
        for poly in polygons(shape): yield poly,mat,part or 'brush',None
    yield from walk(root,np.array([[SCALE,0,-W/2],[0,-SCALE,H/2],[0,0,1]]),None)

def shapes(code):
    # Keep the approved East stroke sampling and the separate plum pips
    # of the reference five. Linked rings and composite glyphs need a union.
    if code=='1z':
        face=ET.parse(ARTWORK/(code+'.svg')).getroot()[1]
        parts=[]
        for path in face[0]:
            contours=paths(path.attrib['d'],SCALE,np.array([-W/2,H/2]))
            parts.append(contours[0].difference(sh.union_all(contours[1:])))
        # Merge pen strokes before cutting, so a crossing has a single floor.
        poly=sh.union_all(parts)
        yield sample(poly),'Indigo','brush',None
        return
    if code not in ('0p','3p','4p','5p'):
        groups=defaultdict(list)
        rim_seeds=defaultdict(list)
        # Keep analytic circular cuts and merge all other overlapping
        # strokes of a given color before creating a single continuous floor.
        for obj,mat,part,params in artwork(code):
            if params is not None and code!='1s':
                yield obj,mat,part,params
            else:
                groups[mat].append(obj)
                # Keep a point inside each linked rim through the union.
                # This also picks up 八筒's separately drawn bridges.
                if part in ('rim','rims'): rim_seeds[mat].append(obj.representative_point())
        for mat,objs in groups.items():
            for p in polygons(sh.union_all(objs)):
                step=.042 if code=='1s' else (.055 if code.endswith('p') else .060)
                obj=sample(p,step)
                assert obj.is_valid,(mat,sh.is_valid_reason(obj))
                kind='detail' if code.endswith('p') or code=='1s' else 'brush'
                if any(p.covers(seed) for seed in rim_seeds[mat]): kind='linked-rim'
                yield obj,mat,kind,None
        return
    face=ET.parse(ARTWORK/(code+'.svg')).getroot()[1]
    for pip in face:
        x,y,s=map(float,re.findall(r'[0-9.]+',pip.attrib['transform']))
        center=np.array([x-60,80-y])*SCALE
        scale=SCALE*s
        master=pip[0]
        for path in master:
            mat=COLORS[path.get('fill',master.get('fill'))]
            part=path.get('data-part')
            if part=='rim':
                arcs=[arc for arc in parse_path(path.get('d')) if hasattr(arc,'radius')]
                outer,inner=[arc.radius.real*scale for arc in arcs[::2]]
                yield sh.Polygon(CIRC*outer+center,[CIRC*inner+center]),mat,'rim',(center,inner,outer)
            elif part=='flower':
                outer,hole=paths(path.get('d'),scale,center)
                yield sample(outer.difference(hole),.055),mat,'flower',None
            else:
                radius=float(path.get('r'))*scale
                c=center+np.array([float(path.get('cx','0')),-float(path.get('cy','0'))])*scale
                n=64 if radius>.5 else 36
                a=np.arange(n)*2*pi/n
                unit=np.stack([np.cos(a),np.sin(a)],axis=1)
                yield sh.Polygon(c+unit*radius),mat,'dot',(c,radius,unit)

def turned(mesh,mat,center,unit,radii,profile,deriv):
    # Revolve a meridian. Inner-to-outer ordering gives positive Z faces
    # when the circles are connected in reverse order.
    n=len(unit)
    p=np.zeros((len(radii),n,3))
    p[:,:,:2]=center+unit[None,:,:]*radii[:,None,None]
    p[:,:,2]=TOP-profile[:,None]
    normals=np.ones_like(p)
    normals[:,:,:2]=unit[None,:,:]*deriv[:,None,None]
    return p.reshape(-1,3),normals.reshape(-1,3),connect(n,len(radii))[:,::-1]

def rim(mesh,mat,center,inner,outer):
    # Rounded V section with a well-defined bottom fillet.
    centre=(inner+outer)/2
    r=(outer-inner)/2
    x=r*np.array([-1,-.74,-.45,-.25,-.13,-.06,0,.06,.13,.25,.45,.74,1])
    root=.062
    a=np.sqrt(x*x+root**2)
    depth=.98*(sqrt(r*r+root**2)-a)
    mesh.add(mat,*turned(mesh,mat,center,CIRC,centre+x,depth,-.98*x/a))

def dot(mesh,mat,center,r,unit,*,slope=.88):
    # A rounded drill tip leaves a bowl, including a horizontal tangent at its centre.
    x=np.linspace(0,r,11 if r>.5 else 8)[1:]
    k=r*.3
    maximum=slope*sqrt(r*r+k*k)
    a=np.sqrt(x*x+k*k)
    p,ns,t=turned(mesh,mat,center,unit,x,maximum-slope*a,-slope*x/a)
    n=len(unit)
    fan=np.column_stack([np.full(n,len(p)),np.arange(n),(np.arange(n)+1)%n])
    mesh.add(mat,np.vstack([p,[*center,TOP-(maximum-slope*k)]]),
             np.vstack([ns,[0.,0.,1.]]),np.vstack([t,fan]))

def carve(mesh,mat,poly,pitch,*,split_tips=False):
    # Use a signed distance field to round only the valley of the cut.
    # The field never substitutes for geometry. Boundary vertices are shared
    # exactly with the plane of the ivory, even at counters and crossings.
    loops=[poly.exterior,*poly.interiors]
    bound=np.concatenate([np.asarray(r.coords)[:-1] for r in loops])
    x0,y0,x1,y1=poly.bounds
    sh.prepare(poly)
    # A triangular lattice sampled inside the closed contour.
    yy,xx=np.mgrid[y0:y1:pitch*.8660254,x0:x1:pitch]
    xx[1::2]+=pitch*.5
    cand=np.column_stack((xx.ravel(),yy.ravel()))
    cand=cand[sh.contains_xy(poly,*cand.T)]
    cand=cand[cKDTree(bound).query(cand)[0]>.78*pitch]
    # Protect all counter and outline edges. At tight brush corners a
    # Delaunay edge can cut across a tip. Reinsert only the missed segments
    # as two half edges and use the same vertices for the ivory surround.
    for attempt in range(12):
        points=np.vstack([bound,cand])
        tri=Delaunay(points).simplices
        tri=tri[sh.contains_xy(poly,*points[tri].mean(axis=1).T)]
        # On the approved 七萬 and 九萬 meshes, narrow tips were split
        # during edge recovery. Keep the slivers for that step only so
        # palette changes reproduce the same vertices and triangulation.
        a,b,c=points[tri].transpose(1,0,2)
        det=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(c[:,0]-a[:,0])*(b[:,1]-a[:,1])
        if not split_tips: tri=tri[det>1e-10]
        edges=np.sort(np.concatenate((tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]])),axis=1)
        edges,counts=np.unique(edges,axis=0,return_counts=True)
        found=set(map(tuple,edges[counts==1]))
        start=0
        rings=[]
        for loop in loops:
            pts=np.asarray(loop.coords)[:-1]
            seq=np.arange(len(pts))+start
            add=[i for i,j in zip(seq,np.roll(seq,-1)) if (min(i,j),max(i,j)) not in found]
            if add:
                idx=np.array(add)-start
                pts=np.insert(pts,idx+1,(pts[idx]+pts[(idx+1)%len(pts)])/2,axis=0)
            rings.append(pts)
            start+=len(seq)
        if sum(map(len,rings))==len(bound):
            assert len(found)==len(bound)
            if split_tips: assert np.all(det>1e-10)
            break
        bound=np.vstack(rings)
        poly=sh.Polygon(rings[0],rings[1:])
        loops=[poly.exterior,*poly.interiors]
        sh.prepare(poly)
    else: raise ValueError('Unresolved boundary in '+str(poly.bounds))
    # Sample distances near the cuts only. Numerical normals are sampled
    # from the same smooth field, avoiding triangulation patterns in glints.
    spacing=.016
    origin=np.array([x0-.35,y0-.35])
    samples=np.concatenate([points_along(r,.006) for r in loops])
    gy,gx=np.mgrid[origin[1]:y1+.36:spacing,origin[0]:x1+.36:spacing]
    field=np.full(gx.shape,-.32)
    near=sh.contains_xy(poly.buffer(.32),gx,gy)
    field[near]=cKDTree(samples).query(np.column_stack((gx[near],gy[near])))[0]
    field[near & ~sh.contains_xy(poly,gx,gy)]*=-1
    d=gaussian_filter(field,.052/spacing)
    d=.73*np.tanh(1.05*d/.73)
    dy,dx=np.gradient(d,spacing)
    grid=((points-origin)/spacing).T[::-1]
    values=lambda f:map_coordinates(f,grid,order=1)
    depth=np.maximum(.0005,values(d))
    depth[:len(bound)]=0.
    ns=np.column_stack((values(dx),values(dy),np.ones(len(points))))
    mesh.add(mat,np.column_stack((points,TOP-depth)),ns,tri)
    return poly

def linked_rim_profile(depth):
    # Ordinary arcs on 六筒–九筒 are about 0.385 mm deep. Ease the
    # additional cut out at the wider joins, retaining their existing
    # 0.64+ mm floors. Return the local slope for the vertex normals.
    arc=.385
    start,end=.33,.64
    def weight(t): return 1-t*t*(3-2*t)
    gain=(TINT_DEPTH_MM/arc-1)/weight((arc-start)/(end-start))
    t=np.clip((depth-start)/(end-start),0.,1.)
    scale=1+gain*weight(t)
    slope=scale-depth*gain*6*t*(1-t)/(end-start)
    assert np.all(slope>0)
    return depth*scale,slope

def shape_circles(mesh,rims,tint):
    # Integrate the depth over the projected pigment area. Each triangle
    # is linear, so its mean depth is the mean of its three vertices.
    cuts=[part for mat in COLORS.values() for part in mesh.parts.get(mat,())]
    area2=volume2=0.
    for xyz,_,tri in cuts:
        a,b,c=xyz[tri].transpose(1,0,2)
        weight=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(c[:,0]-a[:,0])*(b[:,1]-a[:,1])
        area2+=weight.sum()
        volume2+=np.sum(weight*(TOP-(a[:,2]+b[:,2]+c[:,2])/3))
    gain=np.clip(PINZU_BASE_MEAN_MM*area2/volume2,1.,1.55)
    assert rims
    for mat in COLORS.values():
        for i,(xyz,ns,tri) in enumerate(mesh.parts.get(mat,())):
            # The shoulders and mouth of the cut stay fixed. Transform the
            # smooth normals by the inverse transpose of the Z scaling.
            depth=(TOP-xyz[:,2])*gain
            normals=ns*[gain,gain,1.]
            kind=rims.get((mat,i)) if tint else None
            if kind=='rim':
                scale=TINT_DEPTH_MM/depth.max()
                depth*=scale
                normals[:,:2]*=scale
            elif kind=='linked-rim':
                depth,slope=linked_rim_profile(depth)
                normals[:,:2]*=slope[:,None]
            xyz[:,2]=TOP-depth
            mesh.parts[mat][i]=(xyz,normals,tri)

def make(code, *, tint=False):
    base=DOTTED.get(code,code)
    items=list(shapes(base))
    mesh=Solid()
    face=body(mesh)
    outlines=[]
    rims={}
    for obj,mat,shape,params in items:
        if shape=='rim': rim(mesh,mat,*params)
        elif shape=='dot': dot(mesh,mat,*params)
        else:
            obj=carve(mesh,mat,obj,.068 if shape=='brush' else .055,
                      split_tips=code in ('7m','9m'))
        if shape in ('rim','linked-rim'): rims[mat,len(mesh.parts[mat])-1]=shape
        outlines.append(obj)
    # Calibrate the original circles before drilling the optional dot.
    # Its area must not change the depth or normals of the five pips.
    if base.endswith('p'): shape_circles(mesh,rims,tint)
    if code in DOTTED:
        mark=ET.parse(ARTWORK/(code+'.svg')).find('.//{*}circle[@data-part="red-dot"]')
        x,y,r=(float(mark.get(k)) for k in ('cx','cy','r'))
        center=np.array([x-60,80-y])*SCALE
        angles=np.arange(64)*2*pi/64
        unit=np.stack([np.cos(angles),np.sin(angles)],axis=1)
        outlines.append(sh.Polygon(center+unit*(r*SCALE)))
        # A broad, shallow bowl of about 0.50 mm at the center.
        dot(mesh,COLORS[mark.get('fill')],center,r*SCALE,unit,slope=.55)
    ink=sh.union_all(outlines)
    assert (ink.is_empty or face.contains(ink)) and ink.is_valid, code
    assert abs(sum(obj.area for obj in outlines)-ink.area)<1e-7, code+' ink overlap'
    mesh.planar(face.difference(ink),'Ivory',TOP)
    mesh.export(code+'-engraved',{})
