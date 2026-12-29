import {build} from 'esbuild';
import {readFileSync as read, existsSync, writeFileSync, renameSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const here=fileURLToPath(new URL('.',import.meta.url));
const root=resolve(here,process.argv[2]||'..');
const output=resolve(here,process.argv[3]||root+'/index.html');
const tiles=[
  ['1f','梅','Plum'],['2f','蘭','Orchid'],['3f','菊','Chrysanthemum'],['4f','竹','Bamboo'],
  ['1t','春','Spring'],['2t','夏','Summer'],['3t','秋','Autumn'],['4t','冬','Winter'],
  ['5z-frame','白板','White Dragon']
];
const formats=['faces','flat','engraved','upright/flat','upright/engraved','laid/flat','laid/engraved'];
const finishes=['textured','baked','normal','engraved'];
const art=tiles.map(([id,jp,name])=>({id,jp,name,files:Object.fromEntries(formats.map(dir=>
  [dir,'data:image/svg+xml;base64,'+read(resolve(root,dir,id+'.svg')).toString('base64')]))}));
const models=[];
for(const [id] of tiles)for(const f of finishes){
  const key=id+'-'+f;
  const data=read(resolve(root,'3d/models/'+key+'.glb'));
  if(data.readUInt32LE(0)!==0x46546c67||data.readUInt32LE(4)!==2||data.readUInt32LE(8)!==data.length)throw Error('Invalid GLB '+key);
  models.push('<script type="application/octet-stream" id="glb-'+key+'">'+gzipSync(data,{level:6}).toString('base64')+'</script>');
}
const {outputFiles}=await build({absWorkingDir:here,entryPoints:['client.js'],target:'es2020',
  format:'iife',bundle:true,write:false,minify:true,legalComments:'inline'});
const license=read(existsSync(root+'/LICENSE')?root+'/LICENSE':resolve(here,'../../LICENSE'),'utf8')+
    '\nThree.js\n'+read(here+'node_modules/three/LICENSE','utf8');
const html=read(here+'page.html','utf8').replace('<!--LICENSE-->',()=>'<!--\n'+license+'-->')
  .replace('/*ART*/',()=>JSON.stringify(art)).replace('<!--MODELS-->',()=>models.join('\n'))
  .replace('/*CLIENT*/',()=>outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script'));
const temp=output+'.'+process.pid+'.tmp';
writeFileSync(temp,html);
renameSync(temp,output);
console.log(output,tiles.length*formats.length+' SVGs · '+models.length+' GLBs · '+(Buffer.byteLength(html)/1048576).toFixed(1)+' MiB');
