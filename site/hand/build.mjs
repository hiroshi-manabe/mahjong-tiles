import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {raster} from '../../src/cut.mjs';
import {wrap} from '../template.mjs';

const source=file=>readFile(new URL(file,import.meta.url),'utf8');
const png=(svg,size=2)=>'data:image/png;base64,'+raster(svg,size).asPng().toString('base64');
const palette={yellow:'#edae47',blue:'#2850b8',green:'#07996e',sky:'#5ebee6',black:'#222426'};

async function images(root){
  const {tiles}=JSON.parse(await readFile(join(root,'3d/manifest.json'),'utf8'));
  const images={},names={};
  for(const [code,{name}] of Object.entries(tiles)){
    const path=(code.endsWith('-dotted')?'dotted/':'')+'upright/engraved/'+code.slice(0,2)+'.svg';
    images[code]=png(await readFile(join(root,path),'utf8'));
    names[code]=name;
  }
  const back=await readFile(join(root,'upright/back.svg'),'utf8');
  for(const [color,hex] of Object.entries(palette)){
    const channels=hex.slice(1).match(/../g).map(s=>parseInt(s,16));
    const svg=back.replace(/<linearGradient id="resin-upright-back"[^]*?<\/linearGradient>/,gradient=>
      gradient.replace(/#([a-f\d]{2})[a-f\d]{4}/gi,(_,r)=>'#'+channels.map(n=>
        Math.round(n*parseInt(r,16)/237).toString(16).padStart(2,'0')).join('')));
    images[color]=png(color==='yellow'?back:svg);
  }
  const stick=await readFile(join(root,'accessories/svg/stick-ivory-1000.svg'),'utf8');
  images.stick=png(stick.replace('width="66mm" height="7mm"','width="792" height="84"'),1);
  return {images,names,palette};
}

// The sprites are pre-rendered. A normal Pages build needs only Node.
async function projected(assets,dir,standalone){
  const files=Object.keys(assets.names).flatMap(code=>
    ['stand',0,1,2,-1].map(angle=>code+'-'+angle));
  for(const code of Object.keys(palette)){
    for(const pose of [0,1,2,-1,'stand1','stand2','stand-1'])files.push(code+'-'+pose);
  }
  files.push('stick-0','stick-1');
  if(!standalone)await mkdir(join(dir,'art3d'),{recursive:true});
  const cloth=await readFile(new URL('table/cloth.webp',import.meta.url));
  assets.sprites={cloth:standalone?'data:image/webp;base64,'+cloth.toString('base64'):'table.webp'};
  if(!standalone)await writeFile(join(dir,'table.webp'),cloth);
  await Promise.all(files.map(async key=>{
    const path='art3d/'+key+'.webp';
    const bytes=await readFile(new URL(path,import.meta.url));
    if(!standalone)await writeFile(join(dir,path),bytes);
    assets.sprites[key]=standalone?'data:image/webp;base64,'+bytes.toString('base64'):path;
  }));
}

// A standalone preview uses the same bundled scripts and artwork as the site.
export async function build({root,out,standalone=false}){
  const assets=await images(root);
  const dir=standalone?out:join(out,'hand');
  await mkdir(dir,{recursive:true});
  if(!standalone){
    // Let the browser cache the artwork independently from the editor.
    await mkdir(join(dir,'art'),{recursive:true});
    for(const [key,data] of Object.entries(assets.images)){
      const path='art/'+key+'.png';
      await writeFile(join(dir,path),Buffer.from(data.split(',')[1],'base64'));
      assets.images[key]=path;
    }
  }
  await projected(assets,dir,standalone);
  const [html,css,...scripts]=await Promise.all(['hand.html','hand.css','state.mjs','row.mjs','layout.mjs','table-layout.mjs','table-paint.mjs','calls.mjs','river.mjs','indicators.mjs','editor.js'].map(source));
  const app=scripts.map(f=>f.replace(/^import .* from '\.\/.*\.mjs';$/gm,'').replace(/^export /gm,'')).join('\n');
  let page=wrap(html.replace('@@CSS@@',()=>css)
    .replace('@@DATA@@',()=>JSON.stringify(assets).replaceAll('<','\\u003c'))
    .replace('@@JS@@',()=>app),'hand');
  if(standalone){
    const mark='data:image/svg+xml;base64,'+Buffer.from(await source('../art/mark.svg')).toString('base64');
    const license=await readFile(join(root,'LICENSE'),'utf8');
    page=page.replace('<head>','<!--\n'+license+'-->\n<head>')
       .replaceAll('../mark.svg',mark).replaceAll('href="../','href="https://hiroshi-manabe.github.io/mahjong-tiles/')
       .replaceAll("'mahjong-tiles.language'", "'mahjong-tiles.hand-preview.language'")
       .replace("document.documentElement.lang=['en','ja'].includes(value)?value:(/^ja/i.test(navigator.language)?'ja':'en');","document.documentElement.lang=value==='en'?'en':'ja';");
  }
  if(!standalone&&(!page.includes('class="mt-nav"')||page.length>1024**2))throw Error('hand page failed validation');
  await writeFile(join(dir,'index.html'),page);
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const root=fileURLToPath(new URL('../../',import.meta.url));
  await build({root,out:process.argv[2]||join(root,'_site'),standalone:!!process.argv[2]});
}
