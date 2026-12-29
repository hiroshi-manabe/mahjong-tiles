import {catalogue} from './catalogue.mjs';
// Bundle each model once, even when several SVGs correspond to one object.
import {build} from 'esbuild';
import {readFileSync as read,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const assets=resolve(process.argv[2]||'..');
const file=resolve(process.argv[3]||assets+'/index.html');
const groups=catalogue(assets);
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
const {outputFiles}=await build({absWorkingDir:process.cwd(),entryPoints:['client.js'],bundle:true,write:false,minify:true,legalComments:'inline',format:'iife',target:'es2020'});
const license=read('../LICENSE','utf8')+'\nThree.js\n'+read('node_modules/three/LICENSE','utf8');
const code=outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script');
const html=read('page.html','utf8').replace('<!--LICENSE-->',()=>'<!--\n'+license+'-->')
 .replace('<!--FILES-->',()=>files).replace('/*ART*/',()=>JSON.stringify(groups)).replace('/*CLIENT*/',()=>code);
writeFileSync(file,html);
console.log(file,all.length,'SVGs',new Set(all.map(a=>a.model)).size,'GLBs',Math.ceil(Buffer.byteLength(html)/1024),'KiB');
