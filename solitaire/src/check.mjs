import {readFileSync as read} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const repo=resolve(process.env.MAHJONG_REPO||'..');
const {raster}=await import(pathToFileURL(join(repo,'src/cut.mjs')));
const codes=['1f','2f','3f','4f','1t','2t','3t','4t','5z-frame'];
for (const code of codes) {
  const base=read('faces/'+code+'.svg','utf8');
  const marks=base.match(/<g data-layer="face"[\s\S]*<\/g>/)[0];
  for(const view of ['faces','flat','engraved','upright/flat','upright/engraved','laid/flat','laid/engraved']){
    const data=read(view+'/'+code+'.svg','utf8');
    assert(!/<(?:image|script|text)\b|NaN|undefined|Infinity/.test(data));
    assert(data.includes(view.endsWith('engraved')?marks.replaceAll('#9C292E','#BD2024'):marks));
    assert.equal(data.includes('data-layer="engraving"'),view.endsWith('engraved'));
    if(code==='5z-frame')assert(data.includes('#1C4C89'));
    const image=raster(data,1);
    assert.equal(image.width,120);
    assert.equal(image.height,view.startsWith('laid')?180:160);
    const alpha=image.pixels.filter((v,i)=>i%4===3&&v>120).length/(image.width*image.height);
    if(view==='faces'){
      assert(alpha>.10&&alpha<.4,code+' ink '+alpha);
      if(code==='5z-frame')assert.equal(image.pixels[4*(80*120+60)+3],0);
      console.log(code,(alpha*100).toFixed(1)+'% ink');
    }else assert(alpha>.87);
  }
}
console.log('63 SVGs verified');
