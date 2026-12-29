"""Validate geometry, physical SVG sizes and face coverage. Write manifest.json."""
from pathlib import Path
from xml.etree import ElementTree as ET
import struct, json, sys
import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
from solid import ROOT
from dice import AXES

items={}
def add(stem,size,art=None,**info):
    items[stem]=dict(sizeMm=size,glb=f'models/{stem}.glb',
                     svg=[f'svg/{n}.svg' for n in art or [stem]],**info)
for family in ['ivory','color']:
    for amount in [100,500,1000,5000,10000]:
        if family=='ivory' and amount==500:continue
        add(f'stick-{family}-{amount}',[66,7,3],points=amount)
add('stick-black',[66,7,3],optional=True,usage='negative balance')
add('die',[12,12,12],[f'die-{k}' for k in AXES],
    faces={str(k):dict(normal=out.tolist(),up=up.tolist()) for k,(out,up) in AXES.items()})
add('dealer',[55,25,6],['dealer-east','dealer-south'],backRotationY=180)
add('yakitori',[30,25,5],['yakitori','yakitori-back'],backRotationY=180)
for color in ('red','yellow','blue','green','white'):
    add('chip-'+color,[26,26,2.4])

def triangles(rec):
    path=ROOT/rec['glb']
    data=path.read_bytes()
    magic,ver,size,n,tag=struct.unpack_from('<4sIII4s',data)
    assert (magic,ver,size,tag)==(b'glTF',2,len(data),b'JSON')
    doc=json.loads(data[20:20+n])
    assert len(doc['meshes'])==1 and 'uri' not in doc['buffers'][0]
    def read(i):
        a=doc['accessors'][i]
        view=doc['bufferViews'][a['bufferView']]
        dtype={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']]
        width=1 if a['type']=='SCALAR' else 3
        return np.frombuffer(data,dtype,width*a['count'],28+n+view['byteOffset']).reshape(-1,width)
    parts=[]
    for part in doc['meshes'][0]['primitives']:
        pos=read(part['attributes']['POSITION']).astype(float)*1000
        normal=read(part['attributes']['NORMAL'])
        ids=read(part['indices']).reshape(-1,3)
        assert np.allclose(np.linalg.norm(normal,axis=1),1)
        assert np.isfinite(pos).all() and ids.max()<len(pos)
        t=pos[ids]
        v=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])
        assert (np.einsum('ij,ij->i',v,normal[ids].mean(axis=1))>0).all(),(path,'inverted faces')
        parts.append(t)
    t=np.vstack(parts)
    rec['triangles']=len(t)
    points,mapping=np.unique(t.reshape(-1,3),axis=0,return_inverse=True)
    half=np.array(rec['sizeMm'])/2
    assert np.allclose(points.min(0),-half,rtol=0,atol=.00001) and np.allclose(points.max(0),half,rtol=0,atol=.00001)
    count=len(points)
    a=mapping.ravel()
    nxt=np.roll(np.arange(len(a)).reshape(-1,3),-1,axis=1).ravel()
    b=a[nxt]
    ab,ba=a*count+b,b*count+a
    i,j=ab.argsort(),ba.argsort()
    assert np.all(np.diff(ab[i])>0) and np.array_equal(ab[i],ba[j]),(path,'unpaired seam')
    def components(x,y,n):
        graph=csr_matrix((np.ones(len(x)),(x,y)),shape=(n,n))
        return connected_components(graph,directed=False,return_labels=False)
    assert count-len(a)//2+len(t)==2 and components(a,b,count)==1
    assert components(i,nxt[j],len(a))==count
    print(path.stem,len(t),'triangles, closed solid')
    return points

def check_stick(points):
    # Check both faces away from the dots and the ends. The crown drops
    # 0.12 mm at the shoulders, leaving 0.86 mm of straight wall.
    y,z = points[(np.abs(points[:,0])>12) & (np.abs(points[:,0])<30),1:].T
    face = np.abs(y)<=2.55+1e-5
    for sign in (-1,1):
        assert np.any(face & (sign*z>0) & (np.abs(y)<1e-5))
        side=z[np.isclose(y,sign*3.5,atol=1e-5,rtol=0)]
        np.testing.assert_allclose([side.min(),side.max()],[-.43,.43],atol=1e-5)
    np.testing.assert_allclose(np.abs(z[face]),1.5-.12*(y[face]/2.55)**2,atol=1e-5)

def verify():
    assert {p.name for p in (ROOT/'models').glob('*.glb')}=={k+'.glb' for k in items}
    seen=set()
    for stem,rec in items.items():
        points=triangles(rec)
        if stem.startswith('stick-'):
            check_stick(points)
        for artwork in rec['svg']:
            doc=ET.parse(ROOT/artwork).getroot()
            mm=rec['sizeMm'][:2]
            assert [float(doc.get(k).removesuffix('mm')) for k in ['width','height']]==mm
            assert all(doc.get(k).endswith('mm') for k in ('width','height'))
            assert list(map(float,doc.get('viewBox').split()))[2:]==mm
            assert not any(el.tag.split('}')[-1] in ('image','script','text') for el in doc.iter())
            seen.add(artwork)
    assert seen=={'svg/'+p.name for p in (ROOT/'svg').glob('*.svg')}
    output={'units':'metres','front':'+Z','up':'+Y','objects':items}
    (ROOT/'manifest.json').write_text(json.dumps(output,ensure_ascii=False,indent=2)+'\n')
    print('Verified',len(items),'models and',len(seen),'SVG faces')
if __name__=='__main__':verify()
