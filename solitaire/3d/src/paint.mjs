// The face and baked maps use the same source paths and engraved layers as the SVGs.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const [repo,source,work,...codes]=process.argv.slice(2);
const {raster}=await import(pathToFileURL(join(repo,'src','cut.mjs')));
for(const code of codes){
  const face=readFileSync(join(source,'faces',code+'.svg'),'utf8');
  const engraved=readFileSync(join(source,'engraved',code+'.svg'),'utf8');
  const start=engraved.indexOf('<g data-layer="face"');
  if(start<0 || !engraved.includes('data-layer="engraving"')) throw Error('Missing layers in '+code);
  const ink='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160">'+
    engraved.slice(start,engraved.lastIndexOf('</svg>'))+'</svg>';
  for(const [suffix,s] of [['face',face],['ink',ink]]){
    const map=raster(s,8);
    if(map.width!==960 || map.height!==1280)throw Error(code+' has a nonstandard viewport');
    writeFileSync(join(work,code+'.'+suffix),map.pixels);
  }
}
