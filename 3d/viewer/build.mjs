// Write one self-contained HTML file. Each GLB stays independently compressed
// until the user selects that tile. Stream the large section one model at a time.
import { build } from 'esbuild';
import { readFileSync as read, writeSync, openSync, closeSync, renameSync, rmSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const directory=resolve(process.argv[2] || '../models');
const target=resolve(process.argv[3] || '../index.html');
const artwork=resolve(process.argv[4] || resolve(directory,'../artwork'));
const template=read('page.html','utf8');
const finishes=Array.from(template.matchAll(/data-finish="([a-z]+)"/g),m=>m[1]);
if (finishes.join('/')!=='textured/baked/normal/engraved') throw new Error('Expected four finishes.');
const suits=['Characters','Circles','Bamboo','Honors','Red fives','Dotted'];
const honors=['East','South','West','North','White dragon','Green dragon','Red dragon'];
const ranks=['Red five','One','Two','Three','Four','Five','Six','Seven','Eight','Nine'];
const tiles=[];
function button(code){
  const rank=Number(code[0]), suit=code[1];
  const kind=suit==='s'?'bamboo':suit==='p'?'circle':'character';
  const number=code.endsWith('-dotted')?'Dotted red five':ranks[rank];
  const label=suit==='z'?honors[rank-1]:number+' '+kind+(rank===1||suit==='s'?'':'s');
  const svg=read(resolve(artwork,code+'.svg'));
  const jp=svg.toString().match(/<title>([^<>&"]+)<\/title>/)?.[1];
  if(!jp) throw new Error('Missing tile name for '+code);
  const title=jp+' · '+label+(code==='5z'?' (blank)':'')+' · '+code;
  const active=code==='1z';
  tiles.push(code);
  return '<button type="button" data-tile="'+code+'" data-jp="'+jp.replace('（ポッチ付き）','')+'" data-name="'+label+
    '" aria-label="'+title+'" title="'+title+'" aria-pressed="'+active+'" tabindex="'+(active?0:-1)+'">'+
    '<img alt="" draggable="false" src="data:image/svg+xml;base64,'+svg.toString('base64')+'"></button>';
}
const picker=suits.map((suit,i)=>{
  const codes=i<4?Array.from({length:i===3?7:9},(_,r)=>(r+1)+'mpsz'[i]):
    ['0m','0p','0s'].map(code=>i===4?code:code+'-dotted');
  const group=i===5?'Dotted red fives':suit;
  return '<div class="family'+(i>=4?' red':'')+'" role="group" aria-label="'+group+'"><span>'+suit+
    '</span><div class="row">'+codes.map(button).join('')+'</div></div>';
}).join('\n');
const {outputFiles}=await build({
  absWorkingDir:process.cwd(),entryPoints:['client.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2020',legalComments:'inline'
});
const license=read('../LICENSE','utf8')+'\nThree.js\n'+read('node_modules/three/LICENSE','utf8');
const code=outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script');
const [intro,outro]=template.replace('<!--THREE-->',()=>'<!-- Models and viewer\n'+license+'-->')
  .replace('<!--TILES-->',()=>picker).replace('/*CLIENT*/',()=>code).split('<!--MODELS-->');
const tmp=target+'.'+process.pid+'.tmp';
try {
  const fd=openSync(tmp,'w');
  try {
    writeSync(fd,intro);
    for(const tile of tiles)for(const finish of finishes){
      const key=tile+'-'+finish;
      const bytes=read(resolve(directory,key+'.glb'));
      if (bytes.readUInt32LE(0)!==0x46546c67 || bytes.readUInt32LE(4)!==2 || bytes.readUInt32LE(8)!==bytes.length)
        throw new Error('Invalid GLB container '+key);
      writeSync(fd,'<script type="application/octet-stream" id="model-'+key+'">'+gzipSync(bytes).toString('base64')+'</script>\n');
    }
    writeSync(fd,outro);
  }finally{closeSync(fd)}
  renameSync(tmp,target);
}finally{rmSync(tmp,{force:true})}
console.log('Bundled '+tiles.length*finishes.length+' GLBs into '+target+' ('+Math.ceil(statSync(target).size/1024)+' KiB).');
