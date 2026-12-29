'use strict';
(() => {
const $ = id => document.getElementById(id);
const assets = JSON.parse($('data').textContent);
$('data').remove();
const {scenes,names,picker,colors}=assets;
const renderer=makeRenderer(assets,$('scene'));
let language=document.documentElement.lang;
const messages = {
  brand:['麻雀牌','Mahjong Tiles'], title:['麻雀素材エディター','Scene editor'], source:['元のPNG','Original PNG'], copy:['コピー','Copy image'],download:['PNGを保存','Save PNG'],
  undo:['元に戻す','Undo'],redo:['やり直す','Redo'],reset:['初期状態に戻す','Reset'],preset:['手牌の例','Example hands'],
  turnTile:['選択牌を180°','Tile 180°'],turnScene:['画像全体を180°','Scene 180°'],
  faceDown:['裏向き','Face down'],conceal:['選択した牌を裏向きにする','Turn the selected tile face down'],reveal:['選択した牌を表向きにする','Turn the selected tile face up'],
  howReveal:['「裏向き」を解除すると絵柄が見えます。','Turn off “Face down” to reveal this tile.'],
  backColor:['牌の背色','Back color'],
  rotateTile:['選択した牌を180°回転','Rotate selected tile 180°'],rotateScene:['画像全体を180°回転','Rotate entire image 180°'],
  rotated:['上下逆','Rotated 180°'],
  picker:['差し替える牌','Replace with'],how:['画像か下の一覧で牌を選び、差し替えます。','Select a tile in the image or tray, then choose a replacement.'],
  m:['萬子','Characters'],p:['筒子','Circles'],s:['索子','Bamboo'],z:['字牌','Honors'],red:['赤五','Red fives'],dot:['赤五・ポッチ付き','Dotted fives'],
  drawn:['ツモ牌','Winning tile'],slot:['枚目','Tile'],strip:['選択できる牌','Editable tiles'],show:['選択枠を表示','Show selection'],hide:['選択枠を隠す','Hide selection'],
  load:['読み込み中…','Loading…'],fail:['画像を読み込めませんでした。場面を選び直してください。','Could not load the image. Select the scene again.'],
  copied:['画像をコピーしました','Image copied'],copyFail:['コピーできませんでした。PNGを保存してください。','Clipboard unavailable. Use Save PNG instead.'],
  exportFail:['保存できませんでした','Could not save the image'],custom:['編集中の手牌','Custom hand'],
  original:['国士無双','Thirteen Orphans'],dragons:['大三元','Big Three Dragons'],gates:['純正九蓮宝燈','Pure Nine Gates'],green:['緑一色','All Green'],
  notation:['手牌を入力','Enter tiles'],notationHelp:['例　19m19p19s1234567z + 7z　最後の1枚がツモ牌です。赤五は 0、ポッチ付きは 0* で入力できます。','Example  19m19p19s1234567z + 7z. The last tile is the winning tile. Use 0 for a red five or 0* for a dotted red five.'],
  invalid:['m・p・s・z を使い、ツモ牌を含めて14枚入力してください。','Enter 14 tiles using m, p, s and z, including the winning tile.'],
  tabs:['場面を選ぶ','Choose a scene'],wall:['牌山あり','With a tile wall'],open:['牌山なし','Without a tile wall'],
  seats:['牌の場所','Position'],self:['自家','You'],right:['下家','Right'],opposite:['対面','Across'],left:['上家','Left'],near:['手前の手牌','Foreground hand'],
  shuffle:['シャッフル','Shuffle'],discardsOnly:['捨て牌を混ぜる','Shuffle discards'],mixRiver:['捨て牌だけをシャッフル','Shuffle discards only'],
  cancel:['キャンセル','Cancel'],apply:['反映する','Apply']
};
const t = key => messages[key][language==='ja'?0:1];
// Each view has its own history, including the most recent selection.
const states={};
for(const [id,scene] of Object.entries(scenes)){
  const initial=scene.items.map(s=>s.code);
  messages[id]=scene.label;
  const start=scene.initial;
  scene.initialDown=new Set(scene.items.flatMap((s,i)=>s.down?[i]:[]));
  states[id]={initial,start,current:start,step:0,history:[{hand:initial,focus:start,turned:new Set(),down:scene.initialDown,upsideDown:false,color:'yellow'}]};
}
let mode,state,slots,current,active,hover,timeout,ready=false,outlined=true,generation=0;
const stage=document.querySelector('.stage'), tabs=[...document.querySelectorAll('[data-scene]')];
const snapshot=()=>state.history[state.step];
const currentHand=()=>snapshot().hand;
const hands={
  get original(){return state.initial},
  dragons:'2m 3m 4m 5p 5z 5z 5z 6z 6z 6z 7z 7z 7z 5p'.split(' '),
  gates:'1m 1m 1m 2m 3m 4m 5m 6m 7m 8m 9m 9m 9m 0m'.split(' '),
  green:'2s 3s 4s 2s 3s 4s 6s 6s 6s 8s 8s 6z 6z 6z'.split(' ')
};
const enHonors=['East','South','West','North','White Dragon','Green Dragon','Red Dragon'];
function tileName(k){
  if(language==='ja')return names[k];
  if(k[1]==='z')return enHonors[+k[0]-1];
  const n=k[0]==='0'?(k.includes('-')?'Dotted red 5':'Red 5'):k[0];
  return n+' · '+t(k[1]);
}
const label=(el,v)=>{el.title=v; el.setAttribute('aria-label',v)};
function position(i){
  const g=slots[i].group;
  if(g==='drawn')return t(g);
  const seat=mode==='river'?t(g)+' ':'';
  const num=i-slots.findIndex(s=>s.group===g)+1;
  if(language==='ja')return seat+num+t('slot');
  return mode==='river'?(g==='near'?'Hand':t(g))+' · '+num:t('slot')+' '+num;
}
const strip=[], choices=new Map();
function element(tag,parent,cls=''){
  const e=document.createElement(tag);
  if(cls)e.className=cls;
  parent.append(e);return e;
}
function tileButton(parent,key){
  const btn=element('button',parent,'tile');
  const img=element('img',btn);
  img.draggable=false; img.alt='';img.src=picker[key];
  return btn;
}
const svgNS='http://www.w3.org/2000/svg';
function svgNode(tag,cls){
  const e=document.createElementNS(svgNS,tag);e.setAttribute('class',cls);$('targets').append(e);return e;
}
function hint(i){
  hover.setAttribute('d',i!=null&&i!==current&&outlined?slots[i].path:'');
}
function select(i){
  state.current=current=i;outlined=true;sync();
}
function bind(el,i){
  el.dataset.slot=i;
  el.addEventListener('click',()=>select(i));
  el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hint(i)});
  el.addEventListener('pointerleave',()=>hint(null));
}
function targets(){
  $('targets').replaceChildren();$('strip').replaceChildren();strip.length=0;
  for(const [i,slot] of slots.entries()){
    const path=svgNode('path','hit');path.setAttribute('d',slot.path);bind(path,i);
    const btn=tileButton($('strip'),slot.code);bind(btn,i);strip.push(btn);
    btn.onkeydown=e=>{
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault();select((i+(e.key==='ArrowRight'?1:slots.length-1))%slots.length);strip[current].focus();
      }
    };
  }
  active=svgNode('path','marker');active.id='active';
  hover=svgNode('path','marker');hover.id='hover';
}
const seats=new Map();
const swatches=new Map();
for(const [color,{label:caption,thumb}] of Object.entries(colors)){
  const key='back-'+color;
  messages[key]=caption;
  const btn=element('button',$('backColors'));
  btn.dataset.color=color;
  const img=element('img',btn);
  img.src=thumb;img.alt='';img.draggable=false;
  element('span',btn).dataset.t=key;
  btn.onclick=()=>{
    if(snapshot().color!==color)commit(currentHand(),current,{color});
  };
  swatches.set(color,btn);
}
for(const name of new Set(scenes.river.items.map(item=>item.group))){
  const b=element('button',$('seats'));b.dataset.t=name;seats.set(name,b);
  b.onclick=()=>{if(slots[current].group!==name)select(slots.findIndex(s=>s.group===name))};
}
const reds=()=>['0m','0p','0s'];
function group(id,codes,parent){
  const box=element('div',parent);
  const heading=element('h3',box);heading.dataset.t=id;heading.id='group-'+id;
  const row=element('div',box,'faces');row.setAttribute('role','group');row.setAttribute('aria-labelledby',heading.id);
  for(const k of codes){
    const btn=tileButton(row,k);choices.set(k,btn);btn.dataset.key=k;
    btn.onclick=()=>{
      const hand=currentHand().slice();hand[current]=k;
      // A direct choice shows the chosen face, even if the tile was hidden.
      const down=snapshot().down;
      if(!down.has(current))return commit(hand,current);
      const remaining=new Set(down);remaining.delete(current);
      commit(hand,current,{down:remaining});
    };
  }
}
for(const s of 'mpsz')group(s,Array.from({length:s==='z'?7:9},(_,i)=>(i+1)+s),$('groups'));
const last=element('div',$('groups'),'reds');
group('red',reds(),last);group('dot',reds().map(k=>k+'-dotted'),last);
function notify(text){
  clearTimeout(timeout);$('toast').textContent=text;$('toast').hidden=false;
  timeout=setTimeout(()=>$('toast').hidden=true,2900);
}
function sync(){
  const {hand,turned,down,upsideDown,color}=snapshot();
  const back=colors[color].thumb;
  for(const [id,b] of swatches)b.setAttribute('aria-pressed',String(color===id));
  const icon=$('faceDown').firstElementChild;
  if(icon.dataset.color!==color){icon.src=back;icon.dataset.color=color}
  const hidden=down.has(current);
  const faceLabel=(k,i)=>down.has(i)?t('faceDown'):tileName(k)+(turned.has(i)?' · '+t('rotated'):'');
  if(scenes[mode].hand){
    const key=Object.keys(hands).find(id=>hands[id].join()===hand.join())||'custom';
    $('preset').value=key;
    $('preset').querySelector('[value=custom]').hidden=key!=='custom';
  }
  $('undo').disabled=!state.step;
  $('redo').disabled=state.step===state.history.length-1;
  const originalSides=slots.every((s,i)=>down.has(i)===!!s.down);
  $('reset').disabled=color==='yellow'&&!upsideDown&&!turned.size&&originalSides&&hand.join()===state.initial.join();
  $('how').textContent=t(hidden?'howReveal':'how');
  $('faceDown').setAttribute('aria-pressed',String(hidden));
  $('faceDown').title=t(hidden?'reveal':'conceal');
  $('rotateTile').disabled=hidden;
  $('rotateTile').setAttribute('aria-pressed',String(!hidden&&turned.has(current)));
  $('rotateScene').setAttribute('aria-pressed',String(upsideDown));
  $('targets').classList.toggle('turned',upsideDown);
  $('thumbnail').classList.toggle('turned',upsideDown);
  $('selection').textContent=position(current)+'　'+(hidden?t('faceDown'):tileName(hand[current]));
  $('visibility').setAttribute('aria-pressed',String(outlined));label($('visibility'),t(outlined?'hide':'show'));
  active.setAttribute('d',outlined?slots[current].path:'');hint(null);
  const g=slots[current].group;
  for(const [name,btn] of seats)btn.setAttribute('aria-pressed',String(g===name));
  for(const [i,btn] of strip.entries()){
    const k=hand[i];btn.hidden=mode==='river'&&slots[i].group!==g;
    const covered=down.has(i);
    if(btn.dataset.key!==k||btn.hasAttribute('data-down')!==covered||(covered&&btn.dataset.color!==color)){
      btn.firstChild.src=covered?back:picker[k];
      if(covered)btn.dataset.color=color;else delete btn.dataset.color;
      btn.dataset.key=k;btn.toggleAttribute('data-down',covered);
    }
    btn.firstChild.classList.toggle('turned',!covered&&turned.has(i));
    btn.setAttribute('aria-pressed',String(current===i));label(btn,position(i)+' · '+faceLabel(k,i));
  }
  for(const [k,b] of choices)b.setAttribute('aria-pressed',String(!hidden&&hand[current]===k));
  $('scene').setAttribute('aria-label',t(mode)+(upsideDown?' · '+t('rotated'):'')+' · '+t('backColor')+' '+t('back-'+color)+' · '+hand.map(faceLabel).join(', '));
}
function updateLabels(){
  const m=scenes[mode];
  $('sceneTitle').textContent=t(mode);
  label($('sceneMenu').querySelector('summary'),t('tabs')+' · '+t(mode));
  $('source').href=m.base;
  const size=m.width+' × '+m.height;
  label($('source'),t('source')+' · '+t(mode)+' · '+size);
  label($('export'),t('download')+' · '+size);
  label($('shuffle'),t(mode==='river'?'mixRiver':'shuffle'));
}
function locale(lang){
  language=lang;
  document.documentElement.lang=lang;document.title=t('title')+' · '+t('brand');
  for(const e of document.querySelectorAll('[data-t]'))e.textContent=t(e.dataset.t);
  for(const id of ['undo','redo','reset','copy','preset','strip','tabs','seats','rotateTile','rotateScene'])label($(id),t(id));
  if(mode)updateLabels();
  label($('codes'),t('notation'));
  for(const [k,b] of choices)label(b,tileName(k));
  $('preset').replaceChildren();
  for(const k of [...Object.keys(hands),'custom']){
    const o=new Option(t(k),k);o.disabled=k==='custom';$('preset').add(o);
  }
  if(active)sync();
}
function paint(){
  if(ready)renderer.render(snapshot());
}
async function openScene(key){
  const rev=++generation;
  ready=false;mode=key;state=states[mode];current=state.current;outlined=true;
  const m=scenes[mode];slots=m.items;
  window.mahjongPage.select({scene:mode});
  document.querySelector('main').className=mode+(m.hand?' hand':'');
  $('thumbnail').src=mode+'.webp';
  $('preset').parentNode.hidden=$('entry').hidden=!m.hand;
  $('shuffle').lastElementChild.dataset.t=mode==='river'?'discardsOnly':'shuffle';
  $('shuffle').lastElementChild.textContent=t($('shuffle').lastElementChild.dataset.t);
  $('shuffle').hidden=m.hand;$('seats').hidden=mode!=='river';
  for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.scene===mode));
  stage.style.aspectRatio=m.width+' / '+m.height;
  stage.setAttribute('aria-busy','true');
  $('export').disabled=$('copy').disabled=true;
  $('targets').setAttribute('viewBox','0 0 '+m.width+' '+m.height);
  $('loading').hidden=false;$('loading').dataset.t='load';$('loading').textContent=t('load');
  targets();updateLabels();sync();
  try{
    if(!await renderer.setup(m)||rev!==generation)return;
    ready=true;paint();
    $('loading').hidden=true;stage.setAttribute('aria-busy','false');
    $('export').disabled=$('copy').disabled=false;
  }catch(err){
    if(rev!==generation)return;
    ready=false;console.error(err);$('loading').dataset.t='fail';$('loading').textContent=t('fail');
  }
}
// Orientation and visibility belong to positions, including when loading a
// whole hand. Never mutate the sets shared by earlier undo entries.
function commit(hand,i,changes={}){
  const prev=snapshot();
  const {turned,down,upsideDown,color}={...prev,...changes};
  if(color===prev.color&&upsideDown===prev.upsideDown&&turned===prev.turned&&down===prev.down&&hand.join()===prev.hand.join()){select(i);return}
  const {history,step}=state;
  history[step].focus=current;
  history.length=step+1;history.push({hand,focus:i,turned,down,upsideDown,color});
  if(history.length>150)history.shift();
  state.step=history.length-1;
  if((prev.upsideDown!==upsideDown||prev.color!==color)&&i===current)sync();else select(i);
  paint();
}
function move(d){
  if(!state.history[state.step+d])return;
  state.step+=d;select(state.history[state.step].focus);paint();
}
$('shuffle').onclick=()=>{
  const {down}=snapshot();
  const ids=slots.flatMap((s,i)=>s.group==='near'||down.has(i)?[]:[i]);
  const hand=currentHand().slice();
  for(let i=ids.length-1;i>0;i--){
    const a=ids[i],b=ids[Math.floor(Math.random()*(i+1))];
    [hand[a],hand[b]]=[hand[b],hand[a]];
  }
  commit(hand,current);
};
const menu=$('sceneMenu');
function closeMenu(restoreFocus=false){
  menu.open=false;
  if(restoreFocus)menu.querySelector('summary').focus({preventScroll:true});
}
document.addEventListener('pointerdown',e=>{
  if(menu.open&&!menu.contains(e.target))closeMenu();
});
document.addEventListener('focusin',e=>{
  if(menu.open&&!menu.contains(e.target))closeMenu();
});
for(const b of tabs)b.onclick=()=>{
  closeMenu(true);
  const key=b.dataset.scene;
  if(mode!==key||!ready)openScene(key);
};
$('preset').onchange=e=>{const next=hands[e.target.value];if(next)commit(next.slice(),13)};
$('undo').onclick=()=>move(-1);$('redo').onclick=()=>move(1);
$('reset').onclick=()=>commit(state.initial,state.start,{turned:new Set(),down:scenes[mode].initialDown,upsideDown:false,color:'yellow'});
$('faceDown').onclick=()=>{
  const down=new Set(snapshot().down);
  if(down.has(current))down.delete(current);else down.add(current);
  commit(currentHand(),current,{down});
};
$('rotateTile').onclick=()=>{
  const turned=new Set(snapshot().turned);
  if(turned.has(current))turned.delete(current);else turned.add(current);
  commit(currentHand(),current,{turned});
};
$('rotateScene').onclick=()=>{
  commit(currentHand(),current,{upsideDown:!snapshot().upsideDown});
};
$('visibility').onclick=()=>{outlined=!outlined;sync()};
// Change languages in place so the active edits and undo stacks survive.
for(const link of document.querySelectorAll('.mt-nav [hreflang]')){
  link.addEventListener('click',e=>{
    if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    const lang=link.hreflang;
    locale(lang);
    try{localStorage.setItem('mahjong-tiles.language',lang)}catch{}
    window.mahjongPage.select({lang});
    window.mahjongPage.refreshNav();
  });
}
window.addEventListener('keydown',e=>{
  if($('notation').open)return;
  if(menu.open&&e.key==='Escape'){closeMenu(true);return}
  if((e.ctrlKey||e.metaKey)&&!e.altKey){
    if(e.key.toLowerCase()==='z'){e.preventDefault();move(e.shiftKey?1:-1)}
    if(e.key.toLowerCase()==='y'){e.preventDefault();move(1)}
  }else if(e.key==='Escape'){outlined=false;sync()}
});
function notation(hand){
  const first=hand.slice(0,-1);
  let out='';
  const rank=k=>k[0]+(k.includes('-')?'*':'');
  for(const [i,k] of first.entries()){
    out+=rank(k);
    if(first[i+1]?.[1]!==k[1])out+=k[1];
  }
  return out+' + '+rank(hand[13])+hand[13][1];
}
function readHand(text){
  const str=text.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
  const blocks=str.split('+');if(blocks.length>2)return;
  const out=[];
  for(const [index,block] of blocks.entries()){
    let rest=block;
    while(rest.length){
      const part=rest.match(/^((?:0\*?|[1-9])+)([mpsz])/);
      if(!part)return;
      for(const digit of part[1].match(/0\*?|[1-9]/g)){
        const code=digit[0]+part[2]+(digit.length>1?'-dotted':'');
        if(!choices.has(code)||out.length===14)return;
        out.push(code);
      }
      rest=rest.slice(part[0].length);
    }
    if(blocks.length===2&&index===0&&out.length!==13)return;
  }
  return out.length===14?out:undefined;
}
$('entry').onclick=()=>{
  $('codes').value=notation(currentHand());$('codeError').textContent='';
  $('notation').showModal();$('codes').select();
};
$('editForm').onsubmit=e=>{
  e.preventDefault();
  const next=readHand($('codes').value);
  if(!next){$('codeError').textContent=t('invalid');$('codes').focus();return}
  $('notation').close();commit(next,13);
};
$('cancel').onclick=()=>$('notation').close();
const png=()=>new Promise((resolve,reject)=>$('scene').toBlob(b=>b?resolve(b):reject(new Error('PNG')),'image/png'));
$('export').onclick=async()=>{
  try{
    // Don't reveal a concealed tile in the downloaded file name.
    const suffix=scenes[mode].hand&&!snapshot().down.size
      ?(mode==='foreground'?'standing-':'')+notation(currentHand()).replace(' + ','-').replaceAll('*','d')
      :mode;
    const name='mahjong-'+suffix+'.png';
    const bytes=await png();
    const a=document.createElement('a');a.href=URL.createObjectURL(bytes);a.download=name;
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }catch{notify(t('exportFail'))}
};
if(navigator.clipboard?.write&&window.ClipboardItem){
  $('copy').hidden=false;
  $('copy').onclick=async()=>{
    try{await navigator.clipboard.write([new ClipboardItem({'image/png':png()})]);notify(t('copied'))}
    catch{notify(t('copyFail'))}
  };
}
const requested=new URLSearchParams(location.search).get('scene');
locale(language);
openScene(Object.hasOwn(scenes,requested)?requested:'scatter');
})();
