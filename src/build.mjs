import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { east } from './east.mjs';
import { honors } from './honors.mjs';
import { red as redInk, engravedReds } from './reds.mjs';
import { manzu } from './manzu.mjs';
import { souzu } from './souzu.mjs';
import { circles } from './circles.mjs';
import { draw, plans } from './joined.mjs';
import { engrave, raster } from './cut.mjs';
import { frames, glossy } from './views.mjs';
import { previews } from './previews.mjs';

const base=new URL('../',import.meta.url);
const read=path=>readFileSync(new URL(path,base),'utf8');
const write=(path,data)=>writeFileSync(new URL(path,base),data);
function makeFolders(prefix, folders) {
  for (const dir of folders) mkdirSync(new URL(prefix + dir,base), {recursive:true});
}
makeFolders('', ['flat','engraved','faces']);
const shell=read('src/ivory.svg').split('</svg>')[0];
const open='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160" role="img">';
const marksFrom=path=>read(path).match(/<g data-layer="face"[^>]*>([\s\S]+)<\/g>\s*<\/svg>/)[1].trim();
const suits={m:manzu,p:{'1p':marksFrom('src/1p.svg'),'2p':marksFrom('src/2p.svg'),'8p':marksFrom('src/8p.svg'),...circles},s:souzu,z:{'1z':east,...honors}};
const sets={m:'萬',p:'筒',s:'索'};
const ids=Object.keys(suits).map(k=>Array.from(k==='z'?'1234567':'1234567890',i=>i+k));
const titles=code=>code[1]==='z'?' 東南西北白發中'[+code[0]]:
    (code[0]==='0'?'赤五':' 一二三四五六七八九'[+code[0]])+sets[code[1]];
const data={};
function body(code,label) {
  return shell.replace('Ivory tile',label).replaceAll('ivory','ivory-'+code);
}

// An unobtrusive, centered falloff models light absorbed in the ivory
// adjacent to the painted grooves. No displaced shadow outside the mark.
function ambient(code,amount,spread) {
  return `<defs>
    <filter id="ivory-depth-${code}" filterUnits="userSpaceOnUse" x="0" y="0" width="120" height="160" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="${spread}" result="falloff"/>
      <feFlood flood-color="#171922" flood-opacity="${amount}"/>
      <feComposite in2="falloff" operator="in"/>
    </filter>
  </defs>
  <use xlink:href="#marks-${code}" filter="url(#ivory-depth-${code})"/>`;
}
function exportTile(code,label,marks,dir='') {
  if(!marks && code!=='5z') throw Error('Blank '+code);
  const face='<g data-layer="face" id="marks-'+code+'">\n'+marks+'\n</g>';
  const baseSVG=body(code,label);
  const flat=baseSVG+face+'\n</svg>\n';
  const transparent=open+'\n<title>'+label+'</title>\n'+face+'\n</svg>\n';
  const isPinzu=code[1]==='p';
  const lettering=code[1]==='m' || code[1]==='z';
  const cutFace=engravedReds(code,face);
  const shade=ambient(code,isPinzu ? .49 : .275, isPinzu ? 2.2 : 2.05);
  if (/undefined|NaN|Infinity/.test(marks)) throw Error("Invalid mark "+code);
  const cut=marks ? baseSVG.replace('<svg ','<svg xmlns:xlink="http://www.w3.org/1999/xlink" ')+
    shade+'\n'+cutFace+'\n<g opacity="'+(isPinzu ? .86 : .95)+'">'+
    engrave(marks,{lettering,pinzu:isPinzu})+'</g>\n</svg>\n' : flat;
  write(dir+'flat/'+code+'.svg',flat);
  write(dir+'engraved/'+code+'.svg',cut);
  write(dir+'faces/'+code+'.svg',transparent);
  return {label,flat,cut};
}
for(const code of ids.flat()) data[code]=exportTile(code,titles(code),suits[code[1]][code]);
makeFolders('alternate/', ['flat','engraved','faces']);
exportTile('7p-linked','七筒',draw(plans['7p-linked']),'alternate/');

// Fit the dot into each design's open space, in the original 120 × 160
// coordinates. Adding it before engraving keeps its light and depth consistent.
const dots = {'0m':[22,29], '0p':[20,79], '0s':[60,140]};
makeFolders('dotted/', ['flat','engraved','faces']);
const red = {};
for (const [code,[cx,cy]] of Object.entries(dots)) {
  const dot = `<circle data-part="red-dot" cx="${cx}" cy="${cy}" r="7" fill="${redInk}"/>`;
  red[code] = exportTile(code, titles(code), suits[code[1]][code]+'\n'+dot, 'dotted/');
}

const views = glossy(frames, data);
const dottedViews = glossy(frames, red, false);
for (const [prefix, groups] of [['', views], ['dotted/', dottedViews]]) {
  for (const [view, set] of Object.entries(groups)) {
    const dir = prefix + view + '/';
    makeFolders(dir, ['flat','engraved']);
    for (const [code, {flat,cut}] of Object.entries(set)) {
      if (code === 'back') {
        write(dir+'back.svg',flat);
      } else {
        write(dir+'flat/'+code+'.svg',flat);
        write(dir+'engraved/'+code+'.svg',cut);
      }
    }
  }
}

const previous=body('old','五筒')+marksFrom('src/earlier-five.svg')+'</svg>';
if (existsSync(new URL('src/viewer.html',base))) {
  const payload=JSON.stringify({ids,data,previous,frames,red}).replaceAll('<','\\u003c');
  write('index.html',read('src/viewer.html')
    .replace('/*@glossy*/',()=>glossy.toString()).replace('/*@payload*/',()=>payload));
}

// Lay out each independently rendered SVG on the same background.
function sheet(name,rows,width,columns,ratio=1){
  const step=width+width/16, high=width*4/3+width/10;
  const padding=Math.round(width*.25), W=Math.round(step*columns-width/16+padding*2), H=Math.round(high*rows.length-width/10+padding*2);
  let out=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs><radialGradient id="mat" cx=".46" cy="0" r=".87"><stop offset="0" stop-color="#25584E"/><stop offset="1" stop-color="#123E37"/></radialGradient></defs>
    <rect width="100%" height="100%" fill="url(#mat)"/>`;
  rows.forEach((row,y)=>row.forEach((doc,x)=>{
    const left=padding+step*(x+(columns-row.length)/2),top=padding+y*high;
    out+=`<g transform="translate(${left} ${top}) scale(${width/120})"><rect x="1" y="4" width="118" height="158" rx="10" fill="#071C15" opacity=".34"/>`;
    out+=doc.replace('<svg ', '<svg width="120" height="160" ').replaceAll(/(marks-|ivory-depth-|ivory-)([0-9]?[zspm]|old)\b/g,'$1$2-'+y+'-'+x);
    out+='</g>';
  }));
  write(name,raster(out+'</svg>',ratio).asPng());
}
sheet('set.png',ids.map(row=>row.map(key=>data[key].cut)),120,10,1.5);
sheet('circles.png',[ids[1].map(key=>data[key].cut)],132,10,1.6);
sheet('pair.png',[[data['1z'].flat,data['1z'].cut,data['5p'].flat,data['5p'].cut]],240,4,1.5);
sheet('five.png',[[previous,data['5p'].flat,data['5p'].cut]],240,3,1.5);
previews(write, ids, views, dottedViews);
console.log('Wrote '+Object.keys(data).length+' designs in three views, both backs and dotted red fives.');
if (existsSync(new URL('comparison-67/viewer.mjs',base))) await import('../comparison-67/viewer.mjs');
