// Bundle each model once, even when several SVGs correspond to one object.
import {build} from 'esbuild';
import {readFileSync as read,existsSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const assets=resolve(process.argv[2]||'..');
const file=resolve(process.argv[3]||assets+'/index.html');
const groups=[];
function group(name, id){
  const items=[];
  groups.push({name,id,items});
  return (svg,title,jp,short,model=svg,side=0)=>items.push({svg,title,jp,short,model,side});
}
for(const name of ['Ivory','Color']){
  const item=group(name,name.toLowerCase());
  for(const value of [10000,5000,1000,500,100]){
    if(value===500&&name==='Ivory')continue;
    const digits=value.toLocaleString('en-US');
    item('stick-'+name.toLowerCase()+'-'+value,digits+' points · '+name.toLowerCase(),'点棒',digits);
  }
  if(name==='Color'&&existsSync(assets+'/models/stick-black.glb'))
    item('stick-black','Negative balance','箱下点棒','Black');
}
const die=group('Dice','dice');
for(let i=1;i<=6;i++)die('die-'+i,'Die · '+i,'サイコロ',String(i),'die',i);
const chip=group('Chips','chips');
for(const color of ['red','yellow','green','blue','white'])
   chip('chip-'+color,'Chip · '+color,'チップ',color);
const dealer=group('Dealer','dealer');
dealer('dealer-east','Dealer · East','起家','East','dealer');
dealer('dealer-south','Dealer · South','起家','South','dealer',-1);
const bird=group('Yakitori','bird');
bird('yakitori','Yakitori · front','焼き鳥','Front');
bird('yakitori-back','Yakitori · back','焼き鳥','Back','yakitori',-1);
const all=groups.flatMap(g=>g.items);
let files='';
for(const model of new Set(all.map(e=>e.model))){
  const b=read(assets+'/models/'+model+'.glb');
  if(b.readUInt32LE(0)!==0x46546c67||b.readUInt32LE(4)!==2||b.readUInt32LE(8)!==b.length)throw Error('Bad GLB '+model);
  const json=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
  const accessors=json.meshes.flatMap(m=>m.primitives.map(p=>json.accessors[p.attributes.POSITION]));
  const size=[0,1,2].map(k=>Number(((Math.max(...accessors.map(a=>a.max[k]))-Math.min(...accessors.map(a=>a.min[k])))*1000).toFixed(2)));
  files+='<script type="application/octet-stream" id="model-'+model+'" data-size="'+size.join(' ')+'">'+b.toString('base64')+'</script>\n';
}
for(const item of all)item.src='data:image/svg+xml;base64,'+read(assets+'/svg/'+item.svg+'.svg').toString('base64');
const {outputFiles}=await build({entryPoints:['client.js'],bundle:true,write:false,minify:true,legalComments:'inline',format:'iife',target:'es2020'});
const license=read('../LICENSE','utf8')+'\nThree.js\n'+read('node_modules/three/LICENSE','utf8');
const code=outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script');
const html=read('page.html','utf8').replace('<!--LICENSE-->',()=>'<!--\n'+license+'-->')
 .replace('<!--FILES-->',()=>files).replace('/*ART*/',()=>JSON.stringify(groups)).replace('/*CLIENT*/',()=>code);
writeFileSync(file,html);
console.log(file,all.length,'SVGs',new Set(all.map(a=>a.model)).size,'GLBs',Math.ceil(Buffer.byteLength(html)/1024),'KiB');
