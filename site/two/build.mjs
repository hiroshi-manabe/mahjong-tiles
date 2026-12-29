import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

// Rasterize only the small picker. The large comparison and all downloads use
// the original SVGs, so the browser never needs a whole suit of engraved paths.
export async function build({root,out}){
  const {raster}=await import(pathToFileURL(join(root,'src/cut.mjs')));
  const dest=join(out,'2d');
  await mkdir(join(dest,'thumb'),{recursive:true});
  const suits=['m','p','s','z'];
  const codes=suits.flatMap(suit=>[...(suit==='z'?'1234567':'1234567890')].map(rank=>rank+suit));
  const names={};
  for(const id of codes){
    const source=await readFile(join(root,'faces',id+'.svg'),'utf8');
    names[id]=source.match(/<title>([^<]+)<\/title>/)[1];
  }
  for(const view of ['','upright/','laid/']){
    for(const style of ['flat/','engraved/']){
      const variants=codes.map(id=>view+style+id);
      for(const suit of suits.slice(0,3))variants.push('dotted/'+view+style+'0'+suit);
      if(!view)variants.push('alternate/'+style+'7p-linked');
      if(view&&style==='flat/')variants.push(view+'back');
      for(const file of variants){
        const data=await readFile(join(root,file+'.svg'),'utf8');
        await writeFile(join(dest,'thumb',file.replaceAll('/','-')+'.png'),raster(data,1).asPng());
      }
    }
  }
  const source=async name=>readFile(new URL(name,import.meta.url),'utf8');
  const style=await source('style.css');
  const script=(await source('client.js')).replace('/*TILES*/',()=>JSON.stringify(names));
  const html=(await source('page.html'))
    .replace('/*STYLE*/',()=>style).replace('/*SCRIPT*/',()=>script);
  await writeFile(join(dest,'index.html'),html);
}
