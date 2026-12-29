import {readFileSync} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {text,arrow,wrap} from '../template.mjs';
import {catalog,sections} from '../scenes/catalog.mjs';

const local=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const icon=path=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
const edit=icon('M15 5l4 4M4 20l5-1L21 7l-4-4L5 15z');
const download=icon('M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5');
const expand=icon('M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5');
const close=icon('M5 5l14 14M19 5 5 19');

function card({key,en,ja,size,alpha,count}){
 const {width,height}=size?{width:size[0],height:size[1]}:JSON.parse(local('../scenes/data/'+key+'-positions.json'));
 const url='../scenes/'+key;
 return `<article data-id="${key}" class="${alpha?'transparent ':''}${width<height?'portrait':''}">
 <button class="photo" type="button" aria-haspopup="dialog">
 <img src="${url}.webp" width="${width}" height="${height}" loading="lazy" alt="">
 <span class="sr">${text('Preview '+en,ja+'をプレビュー')}</span><span class="expand">${expand}</span>
 </button>
 <div class="caption"><div><h3>${text(en,ja)}</h3>
 <div class="dimensions">${width} × ${height}${alpha?' · '+text('Transparent','透過'):''}</div></div>
 <div class="actions">
 ${count?`<a class="edit" href="../scenes/?scene=${key}" data-mt-link>${edit}${text('Edit','編集')}<span class="sr"> ${text(en,ja)}</span></a>`:''}
 <a class="save" href="${url}.png" download>${download}PNG<span class="sr"> ${text(en,ja)}</span></a>
 </div></div>
 </article>`;
}
function filter({key,en,ja,items}){
 return `<a href="#${key}" data-filter="${key}">${text(en,ja)} <small>${items.length}</small></a>`;
}

export async function build({out}){
 const filters=[{key:'all',en:'All',ja:'すべて',items:catalog},...sections];
 const page=wrap(`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mahjong image gallery · Mahjong Tiles</title>
<meta name="description" content="Download Japanese mahjong table scenes, transparent cutouts, hand layouts, patterns and overlays as PNGs or edit the tiles online.">
<style>${local('style.css')}</style>
</head><body>
<main>
 <header><div>
 <h1>${text('Mahjong image gallery','麻雀素材ギャラリー')}</h1>
 <p>${text('Preview an image, download the original PNG or choose Edit to change the tiles.','画像を選ぶと拡大できます。PNGでそのまま保存したり、「編集」から牌を差し替えたりできます。')}</p>
 </div><a class="resume" data-mt-link href="../scenes/">${text('Open scene editor','素材エディターを開く')}${arrow}</a></header>
 <nav class="filters" aria-label="Categories">${filters.map(filter).join('')}</nav>
 ${sections.map(({key,en,ja,items})=>`<section data-section="${key}">
 <h2>${text(en,ja)}</h2>
 <div class="grid">${items.map(card).join('')}</div></section>`).join('')}
 <footer><span>${text('Use and modify the images under the','画像の利用・加工については')} <a href="../LICENSE.txt">${text('MIT License','MITライセンス')}</a>${text('.','をご覧ください。')}</span>
 <a href="#top">${text('Back to top','ページ上部へ')} ↑</a></footer>
</main>
<dialog aria-labelledby="zoom-title">
 <button class="close" type="button" autofocus>${close}<span class="sr">${text('Close','閉じる')}</span></button>
 <div class="viewer">
 <img alt="" id="large">
 <button class="prev" type="button">${arrow}<span class="sr">${text('Previous','前へ')}</span></button>
 <button class="next" type="button">${arrow}<span class="sr">${text('Next','次へ')}</span></button>
 </div>
 <div class="details">
 <div id="info" aria-live="polite"></div>
 <button type="button" class="surface" aria-pressed="false">${text('Dark background','暗い背景')}</button>
 </div>
</dialog>
<script>${local('gallery.js')}</script>
</body></html>`,'gallery');
 const dir=join(out,'gallery');
 await mkdir(dir,{recursive:true});
 await writeFile(join(dir,'index.html'),page);
}
