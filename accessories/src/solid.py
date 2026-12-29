"""Analytic millimetre geometry and a small self-contained PBR glTF writer."""
from collections import defaultdict
from pathlib import Path
import json, struct
import numpy as np
import shapely as sh

ROOT = Path(__file__).resolve().parents[1]

def save_svg(name, source):
    path = ROOT / 'svg' / (name+'.svg')
    path.parent.mkdir(exist_ok=True)
    source = '\n'.join(line.rstrip() for line in source.splitlines())
    path.write_text(source.strip()+'\n', encoding='utf8')

def unit(a):
    return a/np.linalg.norm(a,axis=-1,keepdims=True)

def connect(n, levels):
    i = np.arange(n*(levels-1))
    j = i+1-(i%n==n-1)*n
    return np.stack([i,j,j+n,i,j+n,i+n],axis=1).reshape(-1,3)

def circle(n):
    a = np.arange(n)*2*np.pi/n
    return np.stack((np.cos(a),np.sin(a)),axis=1)

def disk(x,y,r,n=64):
    return sh.Polygon(circle(n)*r+[x,y])

def bowl(m,mat,x,y,z,r,depth,n=64,up=True):
    """A rounded blind hole. Its rim vertices match the returned polygon."""
    u = circle(n)
    levels = 10
    t = np.arange(1,levels+1)/levels
    sign = 1 if up else -1
    # Parabolic wall, horizontal at the bottom.
    xy = t[:,None,None]*r*u[None,:,:]+[x,y]
    h = z-sign*depth*(1-t**2)
    p = np.c_[xy.reshape(-1,2), np.repeat(h,n)]
    ns = np.c_[(-2*depth/r*t[:,None,None]*u).reshape(-1,2),np.full(n*levels,sign)]
    i = np.arange(n)
    fan = np.stack([np.full(n,len(p)),i,(i+1)%n],axis=1)
    f = np.vstack((connect(n,levels)[:,::-1],fan))
    m.add(mat,np.vstack((p,[x,y,z-sign*depth])),np.vstack((ns,[0,0,sign])),f if up else f[:,::-1])
    return sh.Polygon(xy[-1])

def plate(m,mat,w,h,t,radius,bevel):
    """Rounded rectangle side with a true quarter-round at each shoulder."""
    assert 0<bevel<min(t/2,radius) and radius<min(w,h)/2
    c = np.array([[1,1],[-1,1],[-1,-1],[1,-1]])*([w/2-radius,h/2-radius])
    ang = np.concatenate([np.linspace(i,i+1,17)*np.pi/2 for i in range(4)])
    u = np.round(np.stack((np.cos(ang),np.sin(ang)),axis=1),13)
    pos, ns = [], []
    for top in [-1,1]:
        for angle in np.linspace(0,np.pi/2,9)[::top]:
            s,cs = np.round([np.sin(angle),np.cos(angle)],13)
            xy = c.repeat(17,axis=0) + u*(radius-bevel+bevel*cs)
            z = top*(t/2-bevel+bevel*s)
            pos.append(np.c_[xy,np.full(len(u),z)])
            ns.append(np.c_[u*cs, np.full(len(u),top*s)])
    m.add(mat,np.vstack(pos),np.vstack(ns),connect(len(u),len(pos)))
    return sh.Polygon(xy)

class Solid:
    def __init__(self):
        self.parts=defaultdict(list)
        self.materials={}

    def material(self,name,color,roughness=.2,ior=1.57):
        s=np.array(list(bytes.fromhex(color.lstrip('#'))))/255.
        assert s.shape==(3,)
        rgb=np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4)
        self.materials[name]={'name':name,'pbrMetallicRoughness':{
             'baseColorFactor':[*rgb.tolist(),1.],'metallicFactor':0.,'roughnessFactor':roughness},
             'extensions':{'KHR_materials_ior':{'ior':ior}}}

    def add(self,mat,positions,normals,triangles):
        p=np.array(positions,dtype=float).reshape(-1,3)
        ns=np.broadcast_to(normals,p.shape).copy()
        f=np.array(triangles,dtype=int).reshape(-1,3)
        self.parts[mat].append((p,ns,f))

    def planar(self,mat,polygon,z,up=True):
        if polygon.is_empty: return
        tri=sh.constrained_delaunay_triangles(polygon)
        xy=sh.get_coordinates(tri).reshape(-1,4,2)[:,:3].copy()
        a,b,c=xy.transpose(1,0,2)
        area=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0])
        xy[(area<0)==up]=xy[(area<0)==up,::-1]
        p=np.c_[xy.reshape(-1,2),np.full(xy.size//2,z)]
        self.add(mat,p,[0.,0.,1. if up else -1.],np.arange(len(p)))

    def save(self,name):
        path=ROOT/'models'/(name+'.glb')
        path.parent.mkdir(exist_ok=True)
        buf=bytearray()
        doc={'asset':{'version':'2.0','generator':'Japanese Mahjong · accessories','copyright':'MIT'},
             'extensionsUsed':['KHR_materials_ior'],'scenes':[{'nodes':[0]}],'scene':0,
             'nodes':[{'name':name,'mesh':0}],'meshes':[{'primitives':[],'name':name}],
             'materials':[],'accessors':[],'bufferViews':[]}
        def access(data,semantic):
            idx=len(doc['accessors'])
            vector=semantic!='indices'
            doc['bufferViews'].append({'buffer':0,'byteOffset':len(buf),'byteLength':data.nbytes,
                                      'target':34962 if vector else 34963})
            attr={'bufferView':idx,'componentType':5126 if vector else (5123 if data.itemsize==2 else 5125),
                  'count':len(data),'type':'VEC3' if vector else 'SCALAR'}
            if semantic=='POSITION':
                attr.update(min=data.min(axis=0).tolist(),max=data.max(axis=0).tolist())
            doc['accessors'].append(attr)
            buf.extend(data.tobytes())
            buf.extend(b'\0'*(-len(buf)%4))
            return idx
        total=0
        for mat,parts in self.parts.items():
            p,n,t=zip(*parts)
            xyz=np.round(np.vstack(p),9)/1000
            norm=unit(np.vstack(n))
            assert np.isfinite(norm).all() and np.isfinite(xyz).all(),mat
            data,inv=np.unique(np.c_[xyz,norm].astype('<f4'),axis=0,return_inverse=True)
            ids=inv.ravel()[np.vstack([f+i for f,i in zip(t,np.cumsum([0]+list(map(len,p))))]).ravel()]
            faces=ids.astype('<u2' if len(data)<65536 else '<u4')
            attrs={k:access(a,k) for k,a in [('POSITION',data[:,:3]),('NORMAL',data[:,3:])]}
            prim={'material':len(doc['materials']),'attributes':attrs,'indices':access(faces,'indices')}
            doc['materials'].append(self.materials[mat])
            doc['meshes'][0]['primitives'].append(prim)
            total+=len(ids)//3
        doc['buffers']=[{'byteLength':len(buf)}]
        meta=json.dumps(doc,separators=(',',':'),ensure_ascii=False).encode()
        meta+=b' '*(-len(meta)%4)
        header=struct.pack('<4sIII4s',b'glTF',2,28+len(meta)+len(buf),len(meta),b'JSON')
        path.write_bytes(header+meta+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
        print(name,total,'triangles',path.stat().st_size,'bytes',flush=True)
        return path
