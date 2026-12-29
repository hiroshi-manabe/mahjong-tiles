import {access,copyFile,mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const text=name=>readFile(new URL(name,import.meta.url),'utf8');
const json=async name=>JSON.parse(await text(name));

// Keep original PNGs directly downloadable. Only the selected scene fetches
// its full-size render, blank surfaces and visibility mask.
export async function build({root,out}){
  const target=join(out,'scenes');
  await mkdir(join(target,'data'),{recursive:true});
  const data=async name=>{
    const path='data/'+name;
    await copyFile(new URL(path,import.meta.url),join(target,path));
    return path;
  };
  const {tiles}=JSON.parse(await readFile(join(root,'3d/manifest.json'),'utf8'));
  const uv=await json('data/texture.json');
  assert.deepEqual(Object.keys(uv).sort(),Object.keys(tiles).sort());
  const assets={scenes:{},picker:{},names:{},uv,atlas:await data('texture.webp')};
  for(const [code,tile] of Object.entries(tiles)){
    // Use the same small tile thumbnails as the 2D viewer.
    const path='../2d/thumb/'+(code.endsWith('-dotted')?'dotted-':'')+'flat-'+code.slice(0,2)+'.png';
    await access(join(target,path));
    assets.picker[code]=path;
    assets.names[code]=tile.name;
  }
  for(const [key,count] of Object.entries({scatter:39,river:38,win:14})){
    for(const suffix of ['.png','.webp']){
      const name=key+suffix;
      await copyFile(join(root,'scenes',name),join(target,name));
    }
    const scene=await json('data/'+key+'-positions.json');
    assert.equal(scene.items.length,count);
    assert.equal(new Set(scene.items.map(s=>s.id)).size,count);
    for(const slot of scene.items){
      assert.ok(assets.picker[slot.code] && slot.H.length===9 && slot.path.startsWith('M'));
    }
    assets.scenes[key]={...scene,base:key+'.png',
      clean:await data(key+'-clean.webp'),map:await data(key+'-mask.png')};
  }
  const [html,css,renderer,editor]=await Promise.all(
    ['editor.html','editor.css','renderer.js','editor.js'].map(text));
  const page=html.replace('@@STYLE@@',()=>css)
    .replace('@@DATA@@',()=>JSON.stringify(assets).replaceAll('<','\\u003c'))
    .replace('@@APP@@',()=>renderer+'\n'+editor);
  assert(!/@@[A-Z]+@@/.test(page));
  await writeFile(join(target,'index.html'),page);
}
