import {catalog,featured} from './scenes/catalog.mjs';
import {withHandDefaults,handFragment,parseNotation} from './hand/state.mjs';
import {buildMeld} from './hand/layout.mjs';
import {readFileSync} from 'node:fs';
const local=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const repo='https://github.com/hiroshi-manabe/mahjong-tiles';
const viewers=[
  ['2d','2D tiles','2D麻雀牌','2D','2D','Compare flat and engraved SVGs in three views.','3つの向きで、彫りありと彫りなしのSVGを比較。'],
  ['3d','3D tiles','3D麻雀牌','3D','3D','Rotate four finishes together and move the light.','光を動かしながら、4種類の仕上げを同じ角度で比較。'],
  ['accessories','Accessories','麻雀用品','Accessories','麻雀用品','Scoring sticks, dice, table markers and chips.','点棒、サイコロ、起家マーク、焼き鳥マーク、チップ。'],
  ['solitaire','Mahjong Solitaire','上海用の追加牌','Solitaire','上海用の牌','Four flowers, four seasons and a framed White Dragon.','四君子、季節牌、青い飾り枠の白板。']
];
const hand=['hand','Hand editor','手牌エディター','Hand','手牌'];
const gallery=['gallery','Image gallery','麻雀素材','Gallery','素材'];
const defs=[...viewers,hand,gallery];

// The cover art and editable examples use exactly the same tiles.
export function handExample(view){
 return handFragment(withHandDefaults({
  ...parseNotation('234m406p3477s + 5s'),melds:[buildMeld('pon','across','7z')],
  view,indicators:['4p'],indicatorWall:true,back:'yellow',bg:'transparent',riichi:false
 }));
}
function handPreview(view){
 const flat=view==='flat';
 return `<a class="hand-preview" href="./hand/${handExample(view)}" data-mt-link>
 <span class="hand-caption">${text(flat?'Flat':'3D',flat?'平面':'立体')}${arrow}</span>
 <span class="visually-hidden">${text('Open this hand in the editor','この手牌をエディターで開く')}</span>
 <img src="./hand-${view}.webp" width="1858" height="${flat?342:396}" alt="">
 </a>`;
}
function sceneLink({key,en,ja,alpha}){
 return `<a class="shelf" href="./scenes/?scene=${key}" data-mt-link>
 <div class="picture${alpha?' cutout':''}"><img loading="lazy" src="./scenes/${key}.webp" alt=""></div>
 <span class="scene-name">${text(en,ja)}${arrow}</span>
 </a>`;
}
export const text=(en,ja)=>'<span class="mt-en">'+en+'</span><span class="mt-ja">'+ja+'</span>';
export const arrow='<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15m-6.5-6.5L19 12l-6.5 6.5"/></svg>';
const external='<svg aria-hidden="true" width="14" height="14" fill="none" viewBox="0 0 16 16" stroke="currentColor" stroke-width="1.5"><path d="M4 12l8-8M4 4h8v8"/></svg>';
// The URLs in both READMEs can override the browser language. Persist only
// an explicit choice, and keep links usable when storage is unavailable.
const lang=`(()=>{
  const key='mahjong-tiles.language',query=new URL(location.href).searchParams;
  let value=query.get('lang');
  try {
    if(value==='en'||value==='ja')localStorage.setItem(key,value);
    else value=localStorage.getItem(key);
  }catch{}
  document.documentElement.lang=['en','ja'].includes(value)?value:(/^ja/i.test(navigator.language)?'ja':'en');
  window.mahjongPage={
    query,
    select(params){
      const url=new URL(location.href);
      for(const [key,value] of Object.entries(params)){
        if(value==null)url.searchParams.delete(key);
        else url.searchParams.set(key,value);
      }
      if(url.href===location.href)return;
      // Browsers can rate-limit history updates when a key is held down.
      try{history.replaceState(null,'',url)}catch{}
      for(const a of document.querySelectorAll('.mt-nav [hreflang]')){
        url.searchParams.set('lang',a.hreflang);
        a.href=url.href;
      }
    }
  };
})();`;
const navScript=`window.mahjongPage.refreshNav=()=>{
  const lang=document.documentElement.lang;
  const nav=document.querySelector('.mt-nav');
  nav.setAttribute('aria-label',lang==='ja'?'メインメニュー':'Main menu');
  for(const link of nav.querySelectorAll('[hreflang]')){
    const url=new URL(location.href);
    url.searchParams.set('lang',link.hreflang);
    link.href=url.href;
    if(link.hreflang===lang)link.setAttribute('aria-current','true');
    else link.removeAttribute('aria-current');
  }
  for(const a of document.querySelectorAll('[data-mt-link]')){
    const url=new URL(a.href);url.searchParams.set('lang',lang);a.href=url.href;
  }
};
window.mahjongPage.refreshNav();`;
function nav(id,prefix){
 const current=key=>id===key||id==='scenes'&&key==='gallery'?' aria-current="page"':'';
 return `<nav class="mt-nav"><div class="mt-bar">
 <a href="${prefix}" data-mt-link class="mt-id"${current('')}><img alt="" width="25" height="31" src="${prefix}mark.svg"/>${text('Mahjong Tiles','麻雀牌')}</a>
 <div class="mt-sections">${defs.map(([key,title,jp,short,shortJp])=>`<a href="${prefix}${key}/" data-mt-link${current(key)}><span class="mt-full">${text(title,jp)}</span><span class="mt-short">${text(short,shortJp)}</span></a>`).join('')}</div>
 <div class="mt-links">
  <div class="mt-lang"><a lang="en" hreflang="en" href="?lang=en" aria-label="English">EN</a><a lang="ja" hreflang="ja" href="?lang=ja">日本語</a></div>
  <a class="mt-git" href="${repo}">GitHub ${external}</a>
 </div></div></nav>`;
}
export function wrap(html,id){
 const prefix=id?'../':'./';
 const head=`<script>${lang}</script>
 <meta name="theme-color" content="#f8f7f0">
 <link rel="icon" type="image/svg+xml" href="${prefix}mark.svg">
 <style>${local('shared.css')}</style>`;
 if(!html.includes('</head>')||!html.includes('<body>'))throw Error('Page template changed '+id);
 return html.replace('</head>',()=>head+'\n</head>').replace('<body>',()=>'<body>\n'+nav(id,prefix))
  .replace('</body>',()=>'<script>'+navScript+'</script>\n</body>');
}
export function home(){
 return wrap(`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Japanese Mahjong Tiles</title>
<meta name="description" content="Build a hand and river in flat or 3D view, customize a scene, or download Japanese mahjong tiles and accessories as SVGs and 3D models.">
<style>${local('home.css')}</style></head>
<body>
<main class="gallery">
 <div class="intro">
 <h1>${text('Japanese Mahjong Tiles','麻雀牌と麻雀用品')}</h1>
 <p>${text('Explore the collection and save individual tiles as SVGs or 3D models.','牌や小物を見比べて、SVGや3Dモデルを1点ずつ保存できます。')}</p>
 </div>
 <div class="shelves">
 ${viewers.map(([key,en,ja,,,info,infoJa])=>`<a class="shelf" href="./${key}/" data-mt-link>
 <div class="picture"><img width="900" height="720" src="./${key}.${key==='2d'?'png':'webp'}" alt=""></div>
 <h2>${text(en,ja)}${arrow}</h2><p>${text(info,infoJa)}</p>
 </a>`).join('')}
 </div>
 <section id="hand-editor" class="hand-showcase" aria-labelledby="hand-title">
 <div class="hand-copy">
 <h2 id="hand-title">${text(hand[1],hand[2])}</h2>
 <p>${text('Make a hand diagram with melds, discards and dora indicators for a lesson or a puzzle.','副露や河、ドラ表示牌を組み合わせて、解説や<span class="puzzle">「何切る？」</span>に使える手牌画像を作れます。')}</p>
 <div class="hand-actions">
 <a class="hand-start" href="./hand/" data-mt-link>${text('Build a hand','手牌を作る')}${arrow}</a>
 <a class="hand-example" href="./hand/${handExample('3d')}" data-mt-link>${text('View example','作例を見る')}</a>
 </div></div>
 ${handPreview('flat')}
 ${handPreview('3d')}
 </section>
 <section class="scenes" aria-labelledby="scenes-title">
 <div class="scene-heading">
 <div class="scenes-copy">
 <h2 id="scenes-title">${text(gallery[1],gallery[2])}</h2>
 <p>${text('Download a PNG or swap the tiles in the scene editor.','卓上風景や透過カットを選び、牌を差し替えてPNGで保存できます。')}</p>
 </div>
 <a href="./gallery/" class="hand-start" data-mt-link>${text('Browse all '+catalog.length+' images','素材をすべて見る（'+catalog.length+'点）')}${arrow}</a>
 </div>
 <div class="table-scenes">
 ${featured.map(sceneLink).join('')}
 </div>
 </section>
 <div class="colophon">
 <a href="${repo}/releases/latest"><svg width="17" height="17" viewBox="0 0 20 20" stroke="currentColor" fill="none" stroke-linecap="round" stroke-width="1.6" aria-hidden="true"><path d="M10 2v11m-4-4 4 4 4-4M3 13v4h14v-4"/></svg>${text('Offline viewers & downloads','オフライン版・素材一式')}</a>
 <a href="${repo}/blob/main/LICENSE">${text('MIT License','MITライセンス')} ${external}</a>
 </div></main>
 <script>if(document.documentElement.lang==='ja')document.title='麻雀牌と麻雀用品 · ビューアーと素材エディター'</script>
</body></html>`,'');
}
