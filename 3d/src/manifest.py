"""List the four independent GLBs for each code, with measured triangle counts."""
import json, struct
from pathlib import Path
from xml.etree import ElementTree as ET

root=Path(__file__).resolve().parents[1]
finishes=('textured','baked','normal','engraved')
tiles={}
for suit in 'mpsz':
    for rank in ('1234567' if suit=='z' else '1234567890'):
        code=rank+suit
        title=ET.parse(root/'artwork'/(code+'.svg')).find('{*}title').text
        variants={}
        for finish in finishes:
            path=root/'models'/f'{code}-{finish}.glb'
            with path.open('rb') as f:
                tag,v,size,n,kind=struct.unpack('<4sIII4s', f.read(20))
                assert tag==b'glTF' and v==2 and size==path.stat().st_size and kind==b'JSON'
                doc=json.loads(f.read(n))
            count=sum(doc['accessors'][p['indices']]['count']//3 for p in doc['meshes'][0]['primitives'])
            variants[finish]={'file':path.relative_to(root).as_posix(),'triangles':count}
        tiles[code]={'name':title,'redFive':rank=='0','models':variants}
manifest={'sizeMm':[21,28,16],'units':'metres','front':'+Z','up':'+Y','tiles':tiles}
(root/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
