import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join,resolve} from 'node:path';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const repo=resolve(process.env.MAHJONG_REPO||'..');
const {raster}=await import(pathToFileURL(join(repo,'src/cut.mjs')));
const rows=[['1f','2f','3f','4f'],['1t','2t','3t','4t'],['6z','5z-frame','7z']];
const dir=process.argv[2]||'upright/engraved', S=Number(process.argv[4]||3);
const height=dir.startsWith('laid')?180:160;
const w=562,h=(height+11)*3+21;
let out='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><defs><linearGradient id="mat" x2=".4" y2="1"><stop stop-color="#23594f"/><stop offset="1" stop-color="#0e3831"/></linearGradient></defs><rect width="100%" height="100%" fill="'+(dir==='faces'?'#fdfbf6':'url(#mat)')+'"/>';
for(const [j,row] of rows.entries())for(const [i,id] of row.entries()){
 const path=join(id.length===2&&id.endsWith('z')?repo:'.',dir,id+'.svg');
 if(!existsSync(path))continue;
 const x=22+133*(i+(4-row.length)/2),y=15+(height+11)*j;
 const img=raster(read(path,'utf8'),S).asPng();
 if(dir!=='faces')out+='<rect x="'+(x+1)+'" y="'+(y+4)+'" width="118" height="'+(height-2)+'" rx="10" fill="#071e18" opacity=".47"/>';
 out+='<image x="'+x+'" y="'+y+'" width="120" height="'+height+'" href="data:image/png;base64,'+img.toString('base64')+'"/>';
}
write(process.argv[3]||'preview.png',raster(out+'</svg>',S).asPng());
