import {sections,catalog} from './catalog.mjs';
import {copyFile,mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {raster} from '../../src/cut.mjs';

const text=name=>readFile(new URL(name,import.meta.url),'utf8');
const json=async name=>JSON.parse(await text(name));

// Broad, evenly lit midtones sampled from Japanese tile sets. Only change
// the base gradient on the small back thumbnails, retaining the rim glints.
const colors={
  yellow:['黄','Yellow','#edae47'], blue:['青','Blue','#2850b8'],
  green:['緑','Green','#07996e'], sky:['水色','Sky blue','#5ebee6'],
  black:['黒','Black','#222426']
};
function thumbnail(svg,hex){
  const rgb=hex.slice(1).match(/../g).map(v=>parseInt(v,16));
  const tint=svg.replace(/<linearGradient id="resin-upright-back"[^]*?<\/linearGradient>/,gradient=>
    gradient.replace(/#([a-f\d]{2})[a-f\d]{4}/gi,(_,red)=>{
      const scale=parseInt(red,16)/237;
      return '#'+rgb.map(v=>Math.round(v*scale).toString(16).padStart(2,'0')).join('');
    }));
  return raster(tint,1).asPng();
}

// Keep original PNGs directly downloadable. Only the selected scene fetches
// its full-size render, blank surfaces, tile backs and visibility masks.
export async function build({root,out}){
  const target=join(out,'scenes');
  await mkdir(join(target,'data'),{recursive:true});
  const data=async name=>{
    const path='data/'+name;
    // The inline tile positions must never use a cached, older visibility mask.
    const bytes=await readFile(new URL(path,import.meta.url));
    await writeFile(join(target,path),bytes);
    return path+'?v='+createHash('sha256').update(bytes).digest('hex').slice(0,12);
  };
  const {tiles}=JSON.parse(await readFile(join(root,'3d/manifest.json'),'utf8'));
  const uv=await json('data/texture.json');
  assert.deepEqual(Object.keys(uv).sort(),Object.keys(tiles).sort());
  const assets={scenes:{},picker:{},headings:{},names:{},colors:{},uv,atlas:await data('texture.webp')};
  const svg=await readFile(join(root,'upright/back.svg'),'utf8');
  for(const [id,[ja,en,hex]] of Object.entries(colors)){
    const back=id==='yellow'?await readFile(join(out,'2d/thumb/upright-back.png')):thumbnail(svg,hex);
    assets.colors[id]={label:[ja,en],rgb:hex.slice(1).match(/../g).map(v=>parseInt(v,16)),
      thumb:'data:image/png;base64,'+back.toString('base64')};
  }
  for(const [code,tile] of Object.entries(tiles)){
    // All 40 picker tiles are visible at once. Embed the 2D thumbnails so the
    // controls arrive together, with no burst of requests before a scene loads.
    const path='../2d/thumb/'+(code.endsWith('-dotted')?'dotted-':'')+'flat-'+code.slice(0,2)+'.png';
    const png=await readFile(join(target,path));
    assets.picker[code]='data:image/png;base64,'+png.toString('base64');
    assets.names[code]=tile.name;
  }
  assert.equal(new Set(catalog.map(s=>s.key)).size,catalog.length);
  for(const {key,en,ja,count,start,alpha,size} of catalog){
    for(const suffix of ['.png','.webp']){
      const name=key+suffix;
      await copyFile(join(root,'scenes',name),join(target,name));
    }
    const png=await readFile(join(target,key+'.png'));
    const dimensions=[png.readUInt32BE(16),png.readUInt32BE(20)];
    if(alpha)assert.equal(png[25],6,key+' needs an RGBA PNG');
    if(size){
      assert.deepEqual(dimensions,size);
      continue;
    }
    const scene=await json('data/'+key+'-positions.json');
    assert.deepEqual(dimensions,[scene.width,scene.height],key);
    assert.equal(scene.items.length,count,key);
    assert.equal(new Set(scene.items.map(s=>s.id)).size,count);
    for(const slot of scene.items){
      assert.ok(assets.picker[slot.code] && slot.H.length===9 && slot.path.startsWith('M'));
      assert.ok(Number.isInteger(slot.id) && slot.id>0 && slot.id<=255);
      if(slot.down)assert.equal(slot.group,'loose');
    }
    const initial=scene.items.findIndex(slot=>slot.id===start);
    assert(initial>=0);
    const hand=scene.items.some(s=>s.group==='drawn');
    if(hand)assert(count===14 && scene.items[13].group==='drawn');
    assets.scenes[key]={...scene,initial,hand,alpha,label:[ja,en],base:key+'.png',
      clean:await data(key+'-clean.webp'),map:await data(key+'-mask.png'),
      backs:await data(key+'-backs.webp'),bodies:await data(key+'-bodies.png'),
      resin:await data(key+'-resin.webp')};
  }
  const [html,css,renderer,storage,links,editor]=await Promise.all(
    ['editor.html','editor.css','renderer.js','storage.js','links.js','editor.js'].map(text));
  const groups=sections.map(({key,items,ja,en})=>{
    const heading='menu-'+key;
    assets.headings[heading]=[ja,en];
    const options=items.filter(item=>item.count).map(({key,alpha})=>
      `<button data-scene="${key}"><img alt="" loading="lazy" class="${alpha?'transparent':''}" src="${key}.webp"><span data-t="${key}"></span></button>`).join('');
    return `<h3 data-t="${heading}"></h3><div class="options">${options}</div>`;
  });
  const page=html.replace('@@SECTIONS@@',()=>groups.join(''))
    .replace('@@STYLE@@',()=>css)
    .replace('@@DATA@@',()=>JSON.stringify(assets).replaceAll('<','\\u003c'))
    .replace('@@APP@@',()=>[renderer,storage,links,editor].join('\n'));
  assert(!/@@[A-Z]+@@/.test(page));
  await writeFile(join(target,'index.html'),page);
}
