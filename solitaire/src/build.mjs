// Use the Japanese set's ivory, recessed ink, and glossy wrappers unchanged.
import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join,resolve} from 'node:path';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const repo=resolve(process.env.MAHJONG_REPO||'..');
const {raster,engrave}=await import(pathToFileURL(join(repo,'src/cut.mjs')));
const {frames,glossy}=await import(pathToFileURL(join(repo,'src/views.mjs')));
const blank=read(join(repo,'src/ivory.svg'),'utf8').split('</svg>')[0];
const ids=['1f','2f','3f','4f','1t','2t','3t','4t','5z-frame'];
const data={};
for(const dir of ['','upright/','laid/']) for(const style of ['flat','engraved'])mkdirSync(dir+style,{recursive:true});
for (const code of ids){
  const file='faces/'+code+'.svg';
  if(!existsSync(file))continue;
  const art=read(file,'utf8'),label=art.match(/<title>(.*?)<\/title>/)[1];
  const marks=art.match(/<g data-layer="face"[\s\S]*<\/g>/)[0];
  const body=blank.replace('Ivory tile',label).replaceAll('ivory','ivory-'+code);
  const flat=body+marks+'\n</svg>\n';
  const shadow='<defs><filter id="depth-'+code+'" filterUnits="userSpaceOnUse" x="0" y="0" width="120" height="160" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="1.9" result="falloff"/><feFlood flood-color="#171922" flood-opacity=".24"/><feComposite in2="falloff" operator="in"/></filter></defs>\n<use xlink:href="#marks-'+code+'" filter="url(#depth-'+code+')"/>\n';
  const paint=marks.replaceAll('#9C292E','#BD2024');
  const cut=body.replace('<svg ','<svg xmlns:xlink="http://www.w3.org/1999/xlink" ')+shadow+paint+'\n<g opacity=".95">'+engrave(marks)+'</g>\n</svg>\n';
  data[code]={label,flat,cut};
}
for(const [view,rows] of Object.entries({classic:data,...glossy(frames,data,false)})){
  const dir=view==='classic'?'':view+'/';
  for(const [code,{flat,cut}] of Object.entries(rows)){
    write(dir+'flat/'+code+'.svg',flat);write(dir+'engraved/'+code+'.svg',cut);
  }
}
console.log('Exported',Object.keys(data).length,'designs');
