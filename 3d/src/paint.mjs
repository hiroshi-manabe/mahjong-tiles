// Draw only the paint and the reflections. The mesh supplies the ivory.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { raster, engrave } from '../../src/cut.mjs';
import { engravedReds } from '../../src/reds.mjs';

const svg = s => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160">'+s+'</svg>';
const read = path => readFileSync(new URL(path,import.meta.url),'utf8');
const output = process.argv[2];
for (const code of process.argv.slice(3)) {
  if (!/^(?:[0-9][mpsz]|0[mps]-dotted)$/.test(code)) throw Error('Unexpected tile '+code);
  let face=read('../artwork/'+code+'.svg'), ink;
  if (code[1]==='p') {
    // Four circle designs are fitted to the flat region of the 3D face.
    const marks=face.match(/<g data-layer="face"[\s\S]*<\/g>/)[0];
    face=svg(marks);
    ink=svg(engravedReds(code,marks)+'<g opacity=".86">'+engrave(marks,{pinzu:true})+'</g>');
  } else {
    const dir=code.endsWith('-dotted') ? '../../dotted/engraved/' : '../../engraved/';
    const source=read(dir+code.slice(0,2)+'.svg');
    const start=source.indexOf('<g data-layer="face"');
    if(start<0 || !source.includes('data-layer="engraving"')) throw Error('Missing paint on '+code);
    ink=svg(source.slice(start,source.lastIndexOf('</svg>')));
  }
  for (const [suffix,source] of [['face',face],['ink',ink]]) {
    const image=raster(source,8);
    if(image.width!==960 || image.height!==1280) throw Error('Unexpected size for '+code);
    writeFileSync(join(output,code+'.'+suffix),image.pixels);
  }
}
