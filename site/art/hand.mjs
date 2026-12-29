// Refresh the two gallery images from actual editor exports. Only this
// optional step needs Playwright and its Chromium browser.
import {chromium} from 'playwright';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {build} from '../hand/build.mjs';
import {handExample} from '../template.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const out=await mkdtemp(join(tmpdir(),'mahjong-hand-art-'));
try{
 await build({root,out,standalone:true});
 const browser=await chromium.launch();
 try{
  for(const view of ['flat','3d']){
   const page=await browser.newPage();
   const url=pathToFileURL(join(out,'index.html'));
   url.search='?view=image';
   url.hash=handExample(view);
   await page.goto(url.href);
   const data=await page.locator('#art[data-ready=true]').evaluate(canvas=>{
    const image=document.createElement('canvas');
    image.width=canvas.width/2;
    image.height=Math.ceil(canvas.height/2);
    const ctx=image.getContext('2d');
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(canvas,0,0,image.width,image.height);
    return image.toDataURL('image/webp',.95);
   });
   await writeFile(new URL('hand-'+view+'.webp',import.meta.url),Buffer.from(data.split(',')[1],'base64'));
  }
 }finally{await browser.close()}
}finally{await rm(out,{recursive:true,force:true})}
