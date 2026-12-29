// Usage: npm run build:site. Only the public assets and generated site go into _site.
import {mkdir,rm,readFile,writeFile,copyFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {raster} from '../src/cut.mjs';
import {build as two} from './two/build.mjs';
import {build as three} from './three/build.mjs';
import {build as extras} from './extras/build.mjs';
import {build as scenes} from './scenes/build.mjs';
import {build as hand} from './hand/build.mjs';
import {build as gallery} from './gallery/build.mjs';
import {catalog,editable} from './scenes/catalog.mjs';
import {home,wrap} from './template.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const out=join(root,'_site');
await rm(out,{recursive:true,force:true});
await mkdir(out);

// Keep the asset paths stable. Individual downloads use the same files as the viewers.
let count=0;
async function assets(dir,extension){
  const src=join(root,dir),dest=join(out,'assets',dir);
  for(const file of await readdir(src,{withFileTypes:true})){
    if(file.isDirectory())await assets(join(dir,file.name),extension);
    if(!file.isFile()||!file.name.endsWith(extension))continue;
    await mkdir(dest,{recursive:true});
    await copyFile(join(src,file.name),join(dest,file.name));
    count++;
  }
}
const views=['flat','engraved','faces','upright','laid'];
for(const dir of [...views,'dotted','alternate','accessories/svg',...views.map(d=>'solitaire/'+d)])
  await assets(dir,'.svg');
for(const dir of ['3d/models','accessories/models','solitaire/3d/models'])await assets(dir,'.glb');
await copyFile(join(root,'LICENSE'),join(out,'LICENSE.txt'));
await writeFile(join(out,'.nojekyll'),'');
for(const item of ['mark.svg','3d.webp','accessories.webp','solitaire.webp','hand-flat.webp','hand-3d.webp'])
  await copyFile(join(root,'site/art',item),join(out,item));

// The 2D cover is a sheet of actual upright SVGs, rendered at build time.
let sheet='<svg xmlns="http://www.w3.org/2000/svg" width="450" height="360"><defs><linearGradient id="mat" x2=".4" y2="1"><stop stop-color="#0e5045"/><stop offset="1" stop-color="#03342e"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#mat)"/>';
for(const [i,code] of ['3m','5p','2s','1s','7z','1z'].entries()){
 const data=await readFile(join(root,'upright/engraved',code+'.svg'),'utf8');
 const png=raster(data,2).asPng().toString('base64');
 const x=58+115*(i%3),y=29+151*Math.floor(i/3);
 sheet+='<rect x="'+(x+.8)+'" y="'+(y+5)+'" width="103" height="139" rx="9" fill="#021e18" opacity=".55"/><image x="'+x+'" y="'+y+'" width="105" height="140" href="data:image/png;base64,'+png+'"/>';
}
await writeFile(join(out,'2d.png'),raster(sheet+'</svg>',2).asPng());
await writeFile(join(out,'index.html'),home());
for(const build of [two,three,extras,scenes,gallery])await build({root,out});
for(const name of ['2d','3d','accessories','solitaire','scenes']){
 const page=join(out,name,'index.html');
 const html=wrap(await readFile(page,'utf8'),name);
 if(!html.includes('class="mt-nav"')||!html.includes('const nav=')||html.length>1024**2)throw Error(name+' page failed validation');
 await writeFile(page,html);
}
await hand({root,out});
console.log('Built four viewers, the hand editor and the scene editor with '+count+' SVGs and GLBs, plus '+catalog.length+' PNGs ('+editable.length+' editable) in _site/');
