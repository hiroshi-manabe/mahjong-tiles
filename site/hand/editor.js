const $=id=>document.getElementById(id);
const {images,names,palette,sprites}=JSON.parse($('data').textContent);
$('data').remove();
const root=document.documentElement,viewOnly=root.dataset.view==='image';
let lang=root.lang;
const labels={
  title:['手牌エディター','Hand editor'],share:['共有','Share'],save:['PNGを保存','Save PNG'],copy:['コピー','Copy image'],
  close:['閉じる','Close'],undo:['元に戻す','Undo'],redo:['やり直す','Redo'],preview:['画像表示','Preview'],exit:['編集に戻る','Back to editor'],
  examples:['牌姿の例','Examples'],puzzle:['何切る','Puzzle'],open:['副露あり','Calls'],riichi:['リーチ','Riichi'],
  winMode:['和了方法','Win method'],normal:['通常','In play'],tsumo:['ツモ和了','Tsumo'],ron:['ロン和了','Ron'],
  tsumoTag:['ツモ','Tsumo'],ronTag:['ロン','Ron'],winTile:['和了牌','Winning tile'],blankWin:['和了','Win'],
  toWin:['和了牌にする','Set as winning tile'],nextWin:['次の1枚が和了牌になります。','The next tile is the winning tile.'],
  movedToWin:['手牌の末尾を和了牌に移します。','The last tile becomes the winning tile.'],
  usedWin:['和了牌を含む','includes winning tile'],
  flat:['平面','Flat'],'3d':['立体','3D'],real:['写実','Realistic'],river:['河','River'],
  realSample:['副露のある四家の作例を開く ↗','Open a table with calls ↗'],
  tableDora:['表示牌は下家側に並びます。','Indicators appear on the right side of the table.'],
  riverMode:['河','Rivers'],none:['なし','None'],single:['一家','One'],four:['四家','Four'],
  riverSeat:['編集する河','River to edit'],self:['自家','You'],tsumogiri:['ツモ切り','Tsumogiri'],
  showOpponents:['他家の手牌を表示','Show opponents’ hands'],meldSeat:['副露・暗槓を編集する人','Player for melds'],
  opponentHint:['他家の手牌を押しても面子を追加できます。','You can also tap an opponent’s concealed tiles to add a meld.'],
  calledDiscard:['鳴かれた牌','Called'],calledHint:['鳴かれた牌に斜線を付けます。','Hatch a discard that was called.'],
  fourExample:['四家の例','Fill all four'],
  riverRotate:['河を180°回転','Rotate river 180°'],riverClear:['河を消去','Clear river'],riverExample:['例を使う','Use example'],
  riverNotation:['河を入力','Enter discards'],markRiichi:['横向き','Sideways'],
  riverStart:['牌を選ぶと河に追加できます。','Choose tiles to add discards.'],
  riverHelp:['捨て牌にリーチ・ツモ切り・鳴きの印を付けられます。','Mark discards for riichi, tsumogiri or calls.'],
  riverHint:['捨てた順に牌を選びます。6枚ごとに改行します。','Choose discards in order. Each row holds six tiles.'],
  riverFull:['河がいっぱいです。牌を選ぶと差し替えられます。','River full. Select a discard to replace it.'],
  riverPrevious:['1つ前に移動','Move earlier'],riverNext:['1つ後に移動','Move later'],
  riverText:['捨てた順に入力します。萬子 m・筒子 p・索子 s・字牌 z。赤五は 0、ポッチ付きは 0* です。','Enter discards in order. Use m, p, s and z for characters, circles, bamboo and honors, 0 for red fives and 0* for dotted fives.'],
  chi:['チー','Chi'],pon:['ポン','Pon'],daiminkan:['大明槓','Open kan'],kakan:['加槓','Added kan'],ankan:['暗槓','Closed kan'],
  sort:['理牌','Sort'],notation:['手牌を入力','Enter tiles'],clear:['全消去','Clear'],apply:['反映する','Apply'],
  append:['手牌','Hand'],draw:['ツモ牌','Draw'],riichiStick:['リーチ棒','Riichi stick'],
  separateDraw:['ツモ牌を離す','Separate draw'],
  separateHint:['オフにすると、ツモ牌も含めて理牌できます。','Turn off to include the draw when sorting.'],
  indicators:['ドラ表示牌','Dora indicators'],indicator:['ドラ表示牌','Dora indicator'],
  doraTag:['ドラ','Dora'],uraTag:['裏ドラ','Ura'],showUra:['裏ドラを表示','Show ura-dora'],
  ura:['裏ドラ表示牌','Ura-dora indicators'],uraTile:['裏ドラ表示牌','Ura-dora indicator'],
  uraHelp:['上段の表示牌に対応する裏ドラ表示牌を選びます。','Choose one ura indicator per exposed dora indicator.'],
  uraStart:['「ドラ表示牌」で上段の牌を先に選びます。','Select Dora indicators to fill the top row first.'],
  uraFull:['下段の表示牌を選ぶと差し替えられます。','Select a lower indicator to replace it.'],
  uraClear:['裏ドラ表示牌をすべて消去','Clear all ura indicators'],
  indicatorWall:['王牌を表示','Show dead wall'],nextIndicator:['槓ドラ表示牌を追加','Add kan indicator'],
  indicatorsOnly:['表示牌は手牌の右に並びます。','Indicators beside the hand'],
  indicatorsCenter:['表示牌は卓の中央に並びます。','Indicators in the center of the table'],
  indicatorHelp:['めくった牌を選びます。槓ドラを含めて5枚まで。','Choose the tiles turned face up. Add up to five, including kan indicators.'],
  indicatorFull:['5枚あります。表示牌を選ぶと差し替えられます。','All five indicators are in use. Select one to replace it.'],
  indicatorClear:['ドラ表示牌をすべて消去','Clear all dora indicators'],
  cancel:['キャンセル','Cancel'],blankDraw:['ツモ','Draw'],next:['次の牌を追加','Add the next tile'],
  tiles:['牌の選択','Tiles'],calls:['副露・暗槓','Melds'],backs:['牌の背色','Tile backs'],bg:['PNGの背景','Background'],
  countHint:['槓子は3枚として数えます。','Each kan counts as three tiles.'],
  transparent:['透明','Transparent'],felt:['緑の卓','Felt'],white:['白','White'],yellow:['黄','Yellow'],blue:['青','Blue'],green:['緑','Green'],sky:['水色','Sky blue'],black:['黒','Black'],
  earlier:['左へ移動','Move left'],later:['右へ移動','Move right'],remove:['削除','Remove'],toDraw:['ツモ牌にする','Set as draw'],toHand:['手牌に戻す','Return to hand'],
  hint:['牌を選ぶと差し替えや移動ができます。','Select a tile to replace or move it.'],
  nextDraw:['手牌が揃いました。次の1枚はツモ牌になります。','The next tile goes in the draw position.'],
  complete:['牌を選んで差し替え。面子を選ぶと組み替えられます。','Select a tile to replace it or a meld to edit it.'],
  callHint:['手牌の中から使える牌を移し、足りない分だけ補います。','Melds use matching tiles first and add only what’s missing.'],
  onlyEdit:['新しい面子を作るには、手牌に空きを作ってください。','Remove tiles to make room for another meld.'],
  fourGroups:['面子は4組までです。上の面子を選ぶと編集できます。','All four melds are in use. Select a meld above to edit it.'],
  noRoom:['空きが足りません。手牌を減らすか、今ある牌で面子を作れます。','Remove tiles first, or form a meld from tiles already in the hand.'],
  promote:['ポンを加槓に変更','Upgrade pon to kan'],convert:['面子にする','Form meld'],
  movedToDraw:['手牌の末尾をツモ牌に移します。','The last tile moves to the draw position.'],
  usedDraw:['ツモ牌を含む','includes draw'],recover:['以前の枚数超過の状態はスキップしました。','Skipped earlier hands that exceeded the tile limit.'],
  m:['萬子','Characters'],p:['筒子','Circles'],s:['索子','Bamboo'],z:['字牌','Honors'],red:['赤五','Red fives'],dotted:['ポッチ付き','Dotted'],
  addMeld:['面子を追加','Add a meld'],editMeld:['面子を編集','Edit meld'],add:['追加','Add'],from:['鳴いた相手','Called from'],
  left:['上家','Left'],across:['対面','Across'],right:['下家','Right'],run:['順子の組み合わせ','Sequence'],
  redHint:['見本の五を押すと、通常・赤・ポッチ付きと切り替わります。','Click a visible five in the preview to cycle normal, red and dotted.'],
  choose:['鳴いた牌を選択','Select the called tile'],chooseKan:['槓する牌を選択','Select a tile for the kan'],
  textHelp:['萬子 m・筒子 p・索子 s・字牌 z。赤五は 0、ポッチ付きは 0*、{tile}は + の後に入力します。副露と河はそのまま残ります。','Use m, p, s and z for characters, circles, bamboo and honors. Use 0 for a red five, 0* for a dotted five and + before the {tile}. Melds and the river stay in place.'],
  invalid:['牌の表記と枚数を確認してください。','Check the tile codes and number of tiles.'],
  full:['これ以上は追加できません。牌を選ぶと差し替えられます。','Hand full. Select a tile to replace it.'],
  copied:['コピーしました','Copied'],copyFail:['コピーできませんでした。PNGを保存してください。','Copy failed. Save a PNG instead.'],
  storedFail:['自動保存できません。PNGで保存できます。','Autosave unavailable. You can still save a PNG.'],
  shareEdit:['編集用リンク','Editor link'],shareImage:['画像表示用リンク','Image-only link'],copyLink:['コピー','Copy'],manual:['選択したリンクをコピーしてください。','Copy the selected link.'],
  localNote:['試作版のリンクは、この端末で同じページを開ける間だけ使えます。','These local links work only on this device while the page is available.'],
  shared:['共有中の手牌を編集しています。','Editing a shared copy.'],mine:['自分の手牌に戻る','My hand'],import:['取り込む','Import'],
  badLink:['この手牌を開けませんでした。','Could not open this hand.'],fail:['画像を読み込めませんでした。再読み込みしてください。','Reload to retry loading the images.']
};
const t=k=>labels[k][lang==='ja'?0:1];
const symbol=id=>'<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>';
const element=(tag,parent,cls='')=>{const node=document.createElement(tag);node.className=cls;parent.append(node);return node};
function button(parent,value,action){
  const b=element('button',parent);b.type='button';b.textContent=value;b.onclick=action;return b;
}
const pressed=(btn,yes)=>btn.setAttribute('aria-pressed',String(yes));
function tip(el,label){el.setAttribute('aria-label',label);el.title=label}
const tileName=code=>lang==='ja'?names[code]:code[1]==='z'?['East','South','West','North','White Dragon','Green Dragon','Red Dragon'][+code[0]-1]:
  (code[0]==='0'?(code.length>2?'Dotted red 5':'Red 5'):code[0])+' · '+t(code[1]);
let timer;
function toast(text){
  $('toast').textContent=text;$('toast').hidden=false;clearTimeout(timer);
  timer=setTimeout(()=>$('toast').hidden=true,3100);
}
const copy=v=>JSON.parse(JSON.stringify(v));
const blank=()=>withOpponentDefaults({hand:[],draw:null,melds:[],riichi:false,back:'yellow',bg:'transparent'});
function example(key){
  const def={
    puzzle:{...parseNotation('234567m23405p67s + 8p')},
    open:{...parseNotation('234m067p8s + 8s'),melds:[buildMeld('chi','left','3s',2),buildMeld('pon','across','7z')]},
    riichi:{...parseNotation('234678m340p2366s'),riichi:true},
    ankan:{...parseNotation('234m406p678s3z + 3z'),melds:[buildMeld('ankan','left','1s')]},
    kakan:{...parseNotation('345m234p5688s + 7s'),melds:[buildMeld('kakan','across','6z')]},
    daiminkan:{...parseNotation('345m67p22z + 5p'),melds:[buildMeld('pon','right','7z'),buildMeld('daiminkan','left','8s')]}
  }[key];
  return {hand:[],draw:null,drawIndex:null,melds:[],riichi:false,...def};
}
const starterTiles={chi:'3m',pon:'7z',daiminkan:'4p',kakan:'6z',ankan:'1s'};
const kinds=Object.keys(starterTiles);
const codes=Object.keys(names);
const cache={};
async function loadFlat(key){
  const img=new Image();img.src=images[key];await img.decode();cache[key]=img;
}
const storeKey='mahjong-tiles.hand.v1';
const here=new URL(location.href);
here.search='';here.hash='';
const decodeHand=fragment=>withOpponentDefaults(parseHandFragment(fragment));
const incoming=decodeHand(location.hash);
let recovered=false,pending=null;
let shared=!!incoming,which='add',ready=false,warned=false;
const historyLimit=150;
function personal(){
  try{
    const h=JSON.parse(localStorage.getItem(storeKey));
    if(h&&Array.isArray(h.list)&&h.list.length<=historyLimit&&Number.isInteger(h.at)&&h.at>=0&&h.at<h.list.length){
      const decoded=h.list.map(decodeHand);
      const list=decoded.filter(Boolean);
      recovered=!decoded[h.at];
      if(list.length)return {list,at:Math.max(0,decoded.slice(0,h.at+1).filter(Boolean).length-1)};
    }
  }catch{}
  return {list:[{...blank(),...example('open')}],at:0};
}
let stack=shared?{list:[incoming],at:0}:personal();
const current=()=>stack.list[stack.at];
// A seat is an editing target, like the selected tile. It isn't part of the image.
const seatNames=['self','right','across','left'];
const seatName=seat=>t(seatNames[seat]);
let activeSeat=current().riverRotated?2:0;
const activeRiver=(v=current(),seat=activeSeat)=>v.fourRivers?riverAt(v,seat):v;
const meldSeat=()=>current().fourRivers?activeSeat:0;
const meldModel=()=>callModel(current(),meldSeat());
const changeRiver=(fn,focus='river')=>change(v=>fn(activeRiver(v)),focus);
function applyExample(v,key){
  const {riichi,...row}=example(key);
  Object.assign(v,row);
  // On a full table a hand preset always belongs to the player at the bottom.
  activeRiver(v,0).riichi=riichi;
  return v;
}
function persist(){
  try{
    if(shared){history.replaceState(null,'',handFragment(current()));window.mahjongPage.refreshNav()}
    else localStorage.setItem(storeKey,JSON.stringify({at:stack.at,list:stack.list.map(handFragment)}));
    return true;
  }catch{if(!warned){toast(t('storedFail'));warned=true}return false}
}
function push(v){
  stack.list.splice(stack.at+1);stack.list.push(v);
  if(stack.list.length>historyLimit)stack.list.shift();
  stack.at=stack.list.length-1;
}
function change(fn,focus='add'){
  const v=copy(current());fn(v);
  if(!validHand(v))return toast(t('full'));
  if(handFragment(v)!==handFragment(current())){push(v);persist()}
  which=typeof focus==='function'?focus(v):focus;pending=null;render();
}
function step(d){
  if(!stack.list[stack.at+d])return;
  stack.at+=d;
  const v=current();
  which=v.riverVisible&&which.startsWith('r')?'river':
    which.startsWith('u')&&isWinning(v)&&v.uraVisible&&v.indicators.length?'ura':
    which.startsWith('i')?'indicators':'add';
  pending=null;persist();render();
}
function segments(container,keys,active,fn,describe=t){
  container.replaceChildren();
  for(const key of keys){
    const b=button(container,describe(key),()=>fn(key));b.dataset.value=key;
    pressed(b,key===active);
  }
}
function buildPalette(container,pick){
  container.replaceChildren();
  for(const suit of ['m','p','s','z','red']){
    const row=element('div',container);
    element('label',row).textContent=t(suit);
    const family=suit==='red'?codes.filter(k=>k[0]==='0'):codes.filter(k=>k[1]===suit&&k[0]!=='0');
    for(const [i,code] of family.entries()){
      if(suit==='red'&&i===3)element('label',row).textContent=t('dotted');
      const btn=button(row,'',()=>pick(code));btn.dataset.code=code;tip(btn,tileName(code));
      const img=element('img',btn);img.src=images[code];img.alt='';img.draggable=false;
    }
  }
}
function spriteKey(box){
  if(box.standing)return box.code+'-stand'+(box.concealed?box.angle:'');
  return box.code+'-'+(box.code==='stick'?Math.abs(box.angle%2):box.angle);
}
const loading=new Map();
function loadSprite(key){
  if(!loading.has(key)){
    const img=new Image();
    img.src=sprites[key];
    loading.set(key,img.decode().then(()=>{cache[key]=img}).finally(()=>loading.delete(key)));
  }
  return loading.get(key);
}
// Tint only opaque artwork so rounded edges keep their antialiasing and a
// discard never darkens the tile behind it. Cache the result across edits.
const shaded=new WeakMap();
function discardImage(img,dim){
  if(!dim||!img)return img;
  if(!shaded.has(img)){
    const tile=document.createElement('canvas');
    tile.width=img.width;tile.height=img.height;
    const ctx=tile.getContext('2d');
    ctx.drawImage(img,0,0);
    ctx.globalCompositeOperation='source-atop';
    ctx.fillStyle='rgba(18, 31, 37, .32)';
    ctx.fillRect(0,0,tile.width,tile.height);
    shaded.set(img,tile);
  }
  return shaded.get(img);
}
// Hatch the face only so the mark stays separate from adjacent tiles and
// the near edge in 3D. The underlying discard may also be a tsumogiri.
function hatch(c,{x,y,w,h,angle},solid){
  if(solid)h*=(angle%2?108.5/147.5:145/184);
  c.save();c.translate(x,y);
  c.beginPath();c.roundRect(2,2,w-4,h-4,9);c.clip();
  c.strokeStyle='rgba(34, 40, 46, .46)';c.lineWidth=4;
  c.beginPath();
  for(let u=-h;u<=w;u+=w/8){c.moveTo(u,h);c.lineTo(u+h,0)}
  c.stroke();c.restore();
}
function draw(canvas,layout,bg='transparent'){
  // Keep even a four-kan table within the canvas budget on mobile Safari.
  const scale=layout.hits?.some(b=>b.seat!==undefined)||layout.pieces.some(b=>b.concealed)
    ?Math.min(2,4096/layout.w,4096/layout.h):2;
  canvas.width=Math.ceil(layout.w*scale);canvas.height=Math.ceil(layout.h*scale);
  const c=canvas.getContext('2d');c.scale(scale,scale);c.imageSmoothingQuality='high';
  if(bg!=='transparent'){
    c.fillStyle=bg==='white'?'#fff':'#115144';c.fillRect(0,0,layout.w,layout.h);
  }
  for(const box of layout.pieces){
    const {x,y,w,h,angle,code}=box;
    if(layout.view==='3d'){
      const img=discardImage(cache[spriteKey(box)],box.tsumogiri);
      // The transparent 2px border leaves room for antialiasing in Blender.
      if(img)c.drawImage(img,2,2,img.width-4,img.height-4,x,y,w,h);
      if(box.called&&img)hatch(c,box,true);
      continue;
    }
    const img=discardImage(cache[code],box.tsumogiri);
    c.save();c.translate(x+w/2,y+h/2);c.rotate(angle*Math.PI/2);
    const a=angle%2?h:w,b=angle%2?w:h;
    c.drawImage(img,-a/2,-b/2,a,b);
    if(box.under){
      // Shade the exposed lip of a lower tile in the flat diagram.
      c.fillStyle='#12291f44';c.beginPath();c.roundRect(-a/2,-b/2,a,b,9);c.fill();
    }
    c.restore();
    if(box.called)hatch(c,box,false);
  }
  function label({x,y,w,h},key){
    c.fillStyle='#12463c';
    c.beginPath();c.roundRect(x,y,w,h,10);c.fill();
    c.fillStyle='#ffdc9c';c.textAlign='center';c.textBaseline='middle';
    c.font='bold 27px "Helvetica Neue", Arial, "Hiragino Sans", "Yu Gothic", sans-serif';
    c.fillText(t(key),x+w/2,y+h/2+2,w-16);
  }
  if(layout.winLabel)label(layout.winLabel,current().win+'Tag');
  if(layout.uraLabel){
    label(layout.indicatorLabel,'doraTag');
    label(layout.uraLabel,'uraTag');
  }else if(layout.indicatorLabel){
    label(layout.indicatorLabel,current().indicators.length===1?'indicator':'indicators');
  }
}
function place(btn,box,layout){
  for(const [prop,part,base] of [['left','x','w'],['top','y','h'],['width','w','w'],['height','h','h']])
    btn.style[prop]=box[part]*100/layout[base]+'%';
  if(box.slope)btn.style.transform='skewY('+Math.atan(box.slope)+'rad)';
  if(box.cutout){
    const x=box.cutout.x*100+'%',y=box.cutout.y*100+'%';
    // Leave room for the hover and keyboard outlines around the visible edges.
    btn.style.clipPath='polygon(-20% -50%,120% -50%,120% '+y+','+x+' '+y+','+x+' 150%,-20% 150%)';
  }
}
function meldCanvas(container,group,back){
  const {w,h,boxes}=meldLayout(group,back);
  const info={w,h,pieces:boxes.map(box=>({...box,y:box.y+h}))};
  draw(container.querySelector('canvas')||element('canvas',container),info);
  return info;
}
let paintRevision=0;
function rinshanStatus(v){
  const remaining=indicatorLimit-v.indicators.length;
  return lang==='ja'?'嶺上牌 残り'+remaining+'枚':'Rinshan tiles left · '+remaining;
}
function riverDescriptions(v){
  if(!v.fourRivers)return [v.riichi?t('riichiStick'):'',
    v.riverVisible&&v.river.length?t('river')+' '+handNotation({hand:v.river}):''];
  return seatNames.map((_,seat)=>{
    const r=riverAt(v,seat);
    const groups=seat?meldsAt(v,seat):[];
    const backs=seat&&v.showOpponents;
    if(!r.river.length&&!r.riichi&&!groups.length&&!backs)return '';
    return [backs?concealedCount(seat,groups.length):seatName(seat),handNotation({hand:r.river}),r.riichi?t('riichiStick'):'',
      ...groups.map(g=>t(g.type)+' '+g.tiles.join(' '))].filter(Boolean).join(' ');
  });
}
function paint(){
  const revision=++paintRevision;
  const v=current(),real=v.view==='real';
  if(!real)releasePhotoBuffer();
  const output=real?tableDiagram(v):diagram(v),layout=real?output:diagram(v,{slots:true});
  const empty=!output.pieces.length;
  $('mat').dataset.bg=real?'table':v.bg;
  $('frame').style.width=(v.fourRivers?100:Math.min(100,layout.w/18.4))+'%';
  $('hits').replaceChildren();
  const missing=v.view==='3d'?[...new Set(output.pieces.map(spriteKey))].filter(k=>!cache[k]):[];
  if(real&&!cache.cloth)missing.push('cloth');
  function updateBoard(complete){
    for(const id of ['share','save','copy','preview'])$(id).disabled=empty||!complete;
    $('art').dataset.ready=String(complete);
    $('mat').setAttribute('aria-busy',String(!complete));
    if(real){
      if(!complete)return;
      paintTable($('art'),output,cache,palette,t);
      if(!viewOnly){
        const board=$('board');
        board.width=output.w;board.height=output.h;
        board.getContext('2d').drawImage($('art'),0,0);
      }
      return;
    }
    if(complete)draw($('art'),output,v.bg);
    if(!viewOnly)draw($('board'),layout);
  }
  // Fetch only the current poses. A slow response for an earlier hand
  // must never overwrite a newer edit or leak into the saved PNG.
  updateBoard(!missing.length);
  delete root.dataset.loadError;
  if(missing.length)Promise.all(missing.map(loadSprite)).then(()=>{
    if(revision===paintRevision)updateBoard(true);
  }).catch(()=>{if(revision===paintRevision)loadError()});
  const row=isSeparateDraw(v)?v:{hand:rowKeys(v).map(k=>tileAt(k))};
  $('art').setAttribute('aria-label',[isWinning(v)?t(v.win):'',handNotation(row),...v.melds.map(g=>t(g.type)+' '+g.tiles.join(' ')),
    v.indicators.length?t('indicators')+' '+handNotation({hand:v.indicators}):'',
    output.uraLabel||output.paired?t('ura')+' '+v.indicators.map((_,i)=>v.ura[i]||'–').join(' '):'',
    v.indicators.length&&v.indicatorWall?rinshanStatus(v):'',
    ...riverDescriptions(v)].filter(Boolean).join(' · '));
  if(viewOnly)return;
  for(const box of layout.hits){
    const key=box.key,group=key.startsWith('m'),index=+key.slice(1);
    const slot=key.startsWith('empty'),backs=key==='concealed',owner=box.seat??0;
    const btn=button($('hits'),'',()=>{
      if(group||backs){
        if(v.fourRivers)activeSeat=owner;
        which=owner?'river':'add';
        openMeld(backs?-1:index,'pon');
        return;
      }
      if(box.seat!==undefined)activeSeat=box.seat;
      if(pending)replace(slot?'add':key,pending);
      else select(slot?'add':key);
    });
    place(btn,box,layout);btn.dataset.hit=key;
    if(box.seat!==undefined)btn.dataset.seat=box.seat;
    if(box.empty){
      btn.className='empty';
      if(key==='draw')element('span',btn).textContent=t(isWinning(v)?'blankWin':'blankDraw');
      else if(key==='river'||+key.slice(5)===v.hand.length)btn.innerHTML=symbol('add');
    }
    if(group||backs){
      const name=backs?t('addMeld'):t(meldsAt(v,owner)[index].type)+' · '+t('editMeld');
      tip(btn,(v.fourRivers?seatName(owner)+' · ':'')+name);
    }else tip(btn,slot?t('next'):key==='indicators'?t('nextIndicator'):caption(key,box.seat));
    if(isMovableTile(key)||group||isDiscard(key)||isIndicator(key)||isUra(key)){
      btn.draggable=true;
      btn.ondragstart=e=>{
        e.dataTransfer.setData('text/plain',key);
        if(box.seat!==undefined||group)e.dataTransfer.setData('application/x-mahjong-seat',String(owner));
      };
      btn.ondragover=e=>e.preventDefault();
      btn.ondrop=e=>{
        e.preventDefault();const src=e.dataTransfer.getData('text/plain');
        if(isMovableTile(key)){
          if(isMovableTile(src))moveTile(src,key);
          return;
        }
        const from=+src.slice(1);
        if(!/^[mriu]\d+$/.test(src)||src[0]!==key[0])return;
        if(box.seat!==undefined||group){
          if(e.dataTransfer.getData('application/x-mahjong-seat')!==String(owner))return;
          activeSeat=owner;
        }
        if(group&&meldsAt(current(),owner)[from])change(d=>{
          const groups=meldsAt(d,owner);
          groups.splice(index,0,...groups.splice(from,1));
        },owner?'river':'add');
        else if(!group&&tileAt(src)){
          if(isDiscard(key))changeRiver(r=>moveDiscard(r,from,index),key);
          else change(d=>moveIndicator(d,from,index,isUra(key)),key);
        }
      };
    }
  }
}
const isDiscard=key=>/^r\d+$/.test(key);
const isIndicator=key=>/^i\d+$/.test(key);
const isUra=key=>/^u\d+$/.test(key);
const isMovableTile=key=>/^h\d+$/.test(key)||(key==='draw'&&!isSeparateDraw(current())&&!!current().draw);
function tileAt(key,seat){
  const v=current(),i=+key.slice(1);
  if(key[0]==='h')return v.hand[i];
  if(isDiscard(key))return activeRiver(v,seat).river[i];
  if(isIndicator(key))return v.indicators[i];
  if(isUra(key))return v.ura[i];
  return key==='draw'?v.draw:null;
}
function caption(key,seat=activeSeat){
  const k=tileAt(key,seat);
  const i=Number(key.slice(1))+1;
  const pos=isDiscard(key)?(lang==='ja'?'河 '+i+'枚目':'Discard '+i):
    isIndicator(key)?t('indicator')+' '+i:
    isUra(key)?t('uraTile')+' '+i:
    key==='draw'&&isWinning(current())?t('winTile'):
    key[0]==='h'?(lang==='ja'?rowPosition(key)+'枚目':'Tile '+rowPosition(key)):t(key);
  const prefix=current().fourRivers&&(isDiscard(key)||key==='river')?seatName(seat)+' · ':'';
  return prefix+pos+(k?' · '+tileName(k):'');
}
function select(key){which=key;pending=null;refreshSelection()}
function rowPosition(key){return rowKeys(current()).indexOf(key)+1}
function movableKeys(v){return rowKeys(v).filter(isMovableTile)}
function refreshRivers(v,r){
  $('riverTarget').textContent=v.fourRivers?(lang==='ja'?seatName(activeSeat)+'の河':t('river')):t('river')+' '+r.river.length;
  tip($('riverTarget'),(v.fourRivers?seatName(activeSeat)+' · ':'')+t('river')+' '+r.river.length+' / '+riverLimit);
  $('riverTools').hidden=!v.riverVisible;
  $('riverInfo').hidden=$('riverRotate').hidden=$('stickSection').hidden=v.fourRivers;
  $('riverSeats').hidden=$('seatOption').hidden=$('opponentOption').hidden=$('meldSeats').hidden=!v.fourRivers;
  if(v.fourRivers){
    $('showOpponents').checked=v.showOpponents;
    for(const [seat,b] of Array.from($('riverSeats').children).entries()){
      const item=riverAt(v,seat);
      b.textContent=seatName(seat)+' '+item.river.length;
      pressed(b,seat===activeSeat);
      pressed($('meldSeats').children[seat],seat===activeSeat);
    }
    $('seatStick').checked=r.riichi;
    tip($('seatStick'),seatName(activeSeat)+' · '+t('riichiStick'));
  }else{
    $('riverCount').textContent=t('river')+' '+r.river.length+' / '+riverLimit;
    $('riverHelp').textContent=t(r.river.length?'riverHelp':'riverStart');
    pressed($('riverRotate'),v.riverRotated);
  }
  $('riverExample').textContent=t(v.fourRivers?'fourExample':'riverExample');
  $('riverExample').hidden=!!r.river.length||v.fourRivers&&seatNames.some((_,i)=>riverAt(v,i).river.length);
  $('riverClear').hidden=!r.river.length;
  for(const key of ['riverClear','riverNotation'])tip($(key),(v.fourRivers?seatName(activeSeat)+' · ':'')+t(key));
}
function refreshSelection(){
  const v=current(),onHand=which[0]==='h',n=Number(which.slice(1)),code=tileAt(which);
  if(v.fourRivers&&(which==='add'||which==='draw'||onHand))activeSeat=0;
  const r=activeRiver(v);
  const onRiver=isDiscard(which),addingRiver=which==='river';
  const onIndicator=isIndicator(which),addingIndicator=which==='indicators';
  const win=isWinning(v),onUra=isUra(which),addingUra=which==='ura';
  const paired=win&&v.uraVisible&&v.indicators.length>0,editingUra=onUra||addingUra;
  const lower=nextUra(v);
  const limit=handLimit(v.melds.length),room=v.hand.length<limit;
  const next=addingUra?(lower<0?null:'u'+lower):which!=='add'?which:room?'empty'+v.hand.length:!v.draw?'draw':null;
  $('handTarget').textContent=t('append')+' '+v.hand.length+'/'+limit;
  $('drawTarget').textContent=win?t('winTile'):t('draw')+' '+Number(!!v.draw)+'/1';
  $('indicatorTarget').textContent=t(paired?'doraTag':'indicators')+(v.indicators.length?' '+v.indicators.length:'');
  tip($('indicatorTarget'),t('indicators'));
  $('uraTarget').textContent=t('uraTag')+' '+v.ura.filter(Boolean).length+'/'+v.indicators.length;
  tip($('uraTarget'),t('ura'));
  $('indicatorTools').hidden=!win&&!addingIndicator&&!v.indicators.length;
  $('indicatorWall').checked=v.indicatorWall;
  $('uraOption').hidden=!win;
  $('uraVisible').checked=v.uraVisible;
  $('indicatorHelp').textContent=win&&!v.indicators.length&&!addingIndicator?t('uraStart'):
    editingUra?t(lower<0?'uraFull':'uraHelp'):
    v.indicatorWall&&v.indicators.length?rinshanStatus(v):
    t(!addingIndicator?(v.view==='real'?'tableDora':v.fourRivers?'indicatorsCenter':'indicatorsOnly'):v.indicators.length===indicatorLimit?'indicatorFull':'indicatorHelp');
  $('indicatorClear').hidden=editingUra?!v.ura.length:!v.indicators.length||!(addingIndicator||onIndicator);
  tip($('indicatorClear'),t(editingUra?'uraClear':'indicatorClear'));
  refreshRivers(v,r);
  const target=onRiver?'river':editingUra?'ura':onIndicator?'indicators':onHand||which==='add'&&next!=='draw'?'add':next;
  for(const b of $('targets').children){
    b.hidden=b.dataset.target==='river'&&!v.riverVisible||b.dataset.target==='ura'&&!paired;
    pressed(b,target===b.dataset.target);
  }
  for(const b of $('hits').children)pressed(b,b.dataset.hit===next&&(!b.hasAttribute('data-seat')||Number(b.dataset.seat)===activeSeat));
  for(const b of $('faces').querySelectorAll('button'))pressed(b,b.dataset.code===(pending||code));
  $('hits').classList.toggle('picking',!!pending);
  $('prompt').hidden=!pending;
  if(pending)$('pending').textContent=lang==='ja'?tileName(pending)+'に差し替える牌を上で選んでください。':'Select a tile above to replace with '+tileName(pending)+'.';
  $('hint').textContent=t(addingIndicator||onIndicator||editingUra?'hint':addingRiver?(r.river.length===riverLimit?'riverFull':'riverHint'):
    onRiver?'riverHelp':!room&&!v.draw?(win?'nextWin':'nextDraw'):!room?'complete':'hint');
  $('selection').hidden=which==='add'||addingRiver||addingIndicator||addingUra;
  if(!$('selection').hidden)$('selected').textContent=caption(which);
  const keys=movableKeys(v),at=onRiver||onIndicator||(onUra&&code)?n:keys.indexOf(which);
  $('earlier').hidden=$('later').hidden=at<0;
  $('earlier').disabled=at<=0;
  $('later').disabled=at===(onRiver?r.river:onIndicator||onUra?v.indicators:keys).length-1;
  tip($('earlier'),t(onRiver?'riverPrevious':'earlier'));
  tip($('later'),t(onRiver?'riverNext':'later'));
  const direction=onRiver?(v.fourRivers?-activeSeat*90:v.riverRotated?180:0):0;
  $('earlier').style.setProperty('--turn',direction+'deg');
  $('later').style.setProperty('--turn',(direction+180)+'deg');
  $('markRiichi').hidden=$('markTsumogiri').hidden=$('markCalled').hidden=!onRiver;
  pressed($('markRiichi'),onRiver&&r.riverRiichi===n);
  pressed($('markTsumogiri'),onRiver&&r.tsumogiri.includes(n));
  pressed($('markCalled'),onRiver&&r.called.includes(n));
  $('toDraw').hidden=!onHand&&which!=='draw';
  $('toDraw').disabled=which==='draw'&&(!v.draw||!room);
  $('toDraw').textContent=t(onHand?(win?'toWin':'toDraw'):'toHand');
  $('remove').disabled=!code;
  showCalls(v,onHand||which==='draw'?code:null);
}
function replace(key,code){
  if(key==='ura'||isUra(key)){
    const i=key==='ura'?nextUra(current()):+key.slice(1);
    if(i<0)return toast(t('uraFull'));
    return change(v=>setUra(v,i,code),key);
  }
  if(key==='indicators'){
    if(current().indicators.length>=indicatorLimit)return toast(t('indicatorFull'));
    return change(v=>v.indicators.push(code),'indicators');
  }
  if(isIndicator(key))return change(v=>v.indicators[+key.slice(1)]=code,key);
  if(key==='river'){
    if(activeRiver().river.length>=riverLimit)return toast(t('riverFull'));
    return changeRiver(r=>r.river.push(code));
  }
  if(isDiscard(key))return changeRiver(r=>r.river[+key.slice(1)]=code,key);
  if(key==='add')return select('add');
  change(v=>{
    if(key[0]==='h')v.hand[+key.slice(1)]=code;
    else v[key]=code;
  },key[0]==='h'&&!pending?key:'add');
}
function chooseTile(code){
  if(which!=='add')return replace(which,code);
  const v=current();
  if(v.hand.length<handLimit(v.melds.length))change(v=>appendRowTile(v,code));
  else if(!v.draw)change(v=>v.draw=code);
  else{
    // No space for a new tile. Let the user explicitly pick what to replace.
    pending=pending===code?null:code;
    refreshSelection();
  }
}
$('cancelPick').onclick=()=>select('add');
function render(){
  if(!ready)return;
  const v=current(),count=v.hand.length+Number(!!v.draw)+3*v.melds.length;
  const kan=v.melds.some(g=>g.tiles.length===4);
  $('count').textContent=count+' / 14'+(lang==='ja'?(kan?'枚相当':'枚'):(kan?' (kan = 3)':' tiles'));
  $('count').title=t('countHint');
  $('undo').disabled=!stack.at;$('redo').disabled=stack.at===stack.list.length-1;
  $('sort').disabled=movableKeys(v).length<2;
  $('separateDraw').checked=v.separateDraw;
  $('spacing').hidden=isWinning(v);
  $('spacing').title=t('separateHint');
  $('riichi').setAttribute('aria-checked',String(v.riichi));
  $('shared').hidden=!shared;
  const hash=handFragment(v);
  for(const b of $('examples').children)pressed(b,handFragment(applyExample(copy(v),b.dataset.value))===hash);
  for(const b of $('viewMode').children)pressed(b,b.dataset.value===v.view);
  for(const b of $('winMode').children)pressed(b,b.dataset.value===v.win);
  const mode=v.fourRivers?'four':v.riverVisible?'single':'none';
  $('workspace').classList.toggle('four',v.fourRivers);
  $('workspace').classList.toggle('real',v.view==='real');
  $('viewMode').querySelector('[data-value="real"]').hidden=!v.fourRivers;
  $('bg').parentElement.hidden=v.view==='real';
  $('realSample').hidden=v.view!=='real';
  for(const b of $('riverMode').children)pressed(b,b.dataset.value===mode);
  for(const b of $('backs').children)pressed(b,b.dataset.value===v.back);
  for(const b of $('bg').children)pressed(b,b.dataset.value===v.bg);
  paint();refreshSelection();
}
// Each enabled button shows the actual group that its dialog will open on.
// A selected tile takes priority when it can be part of that group.
const suggestions=new Map();
function showCalls(v,selected){
  const seat=meldSeat(),source=meldModel();
  $('meldCount').textContent=source.melds.length+' / 4';
  let available=0;
  for(const b of $('addMeld').children){
    const type=b.dataset.type;
    const choice=(!seat&&selected&&proposeMeld(source,type,'across',selected))||bestMeld(source,type,starterTiles[type]);
    b.disabled=!choice;
    const group=choice?.meld||buildMeld(type,'across',starterTiles[type],2);
    suggestions.set(type,group);
    const key=JSON.stringify([group,v.back]);
    if(b.dataset.preview!==key){
      meldCanvas(b,group,v.back);
      b.dataset.preview=key;
    }
    if(!b.disabled)available++;
    b.title=b.disabled?t(seat?'fourGroups':'noRoom'):(v.fourRivers?seatName(seat)+' · ':'')+t(type);
  }
  $('callHint').textContent=seat?
    [concealedCount(seat,source.melds.length),source.melds.length===4?t('fourGroups'):v.showOpponents?t('opponentHint'):''].join(' '):
    t(available?'callHint':source.melds.length===4?'fourGroups':'onlyEdit');
}
function concealedCount(seat,groups){
  const n=handLimit(groups);
  return lang==='ja'?seatName(seat)+'の手牌は'+n+'枚。':seatName(seat)+' · '+n+' concealed '+(n===1?'tile.':'tiles.');
}
// A call is edited privately until Apply. A click on a five cycles its exact ink.
let draft,editing;
const sourceIndex=group=>group.type==='ankan'?1:calledIndex(group.type,group.from);
const called=()=>draft.tiles[sourceIndex(draft)];
const startRank=()=>Math.min(...draft.tiles.map(k=>Number(face(k)[0])));
const plan=()=>planMeld(meldModel(),draft,editing,{autoInk:false});
function openMeld(index,type){
  pending=null;refreshSelection();
  editing=index;
  draft=copy(index>=0?meldModel().melds[index]:suggestions.get(type));
  refreshMeld();$('meldDialog').showModal();
}
function setKind(type){
  const code=called();
  if(editedPon(type,code)){
    const extra=proposeMeld(meldModel(),'kakan',draft.from,face(code),editing).meld.tiles[3];
    draft={type,from:draft.from,tiles:[...draft.tiles,extra]};
  }else if(type==='pon'&&draft.type==='kakan'&&editing>=0){
    draft={type,from:draft.from,tiles:draft.tiles.slice(0,3)};
  }else{
    const source=meldModel(),candidate=proposeMeld(source,type,draft.from,code,editing);
    draft=(candidate||proposeMeld(source,type,'across',starterTiles[type],editing)||bestMeld(source,type,starterTiles[type])).meld;
  }
  refreshMeld();
}
function editedPon(type,code){
  const old=meldModel().melds[editing];
  return type==='kakan'&&draft.type==='pon'&&old?.type==='pon'&&face(old.tiles[0])===face(code);
}
function changeSource(from){
  const old=sourceIndex(draft),next=calledIndex(draft.type,from);
  draft.tiles.splice(next,0,...draft.tiles.splice(old,1));draft.from=from;
  refreshMeld();
}
function chooseMeldTile(code){
  const proposal=proposeMeld(meldModel(),draft.type,draft.from,code,editing);
  if(proposal){draft=proposal.meld;refreshMeld()}
}
function describePlan(result){
  if(!result)return t('noRoom');
  const {taken,added,next,moved,usedDraw,promoted}=result;
  if(meldSeat())return concealedCount(meldSeat(),next.melds.length);
  const parts=[];
  if(promoted)parts.push(t('promote'));
  const win=isWinning(next);
  if(taken.length)parts.push((lang==='ja'?'手牌から'+taken.length+'枚':taken.length+' from hand')+(usedDraw?' ('+t(win?'usedWin':'usedDraw')+')':''));
  if(added)parts.push(lang==='ja'?added+'枚補充':'Add '+added);
  if(moved)parts.push(t(win?'movedToWin':'movedToDraw'));
  parts.push(t('append')+' '+next.hand.length+'/'+handLimit(next.melds.length)+' + '+t(win?'winTile':'draw')+' '+Number(!!next.draw)+'/1');
  return parts.join(' · ');
}
function refreshMeld(){
  const result=plan(),source=meldModel(),seat=meldSeat();
  const {type,from,tiles}=draft,chi=type==='chi',hidden=type==='ankan';
  const code=called();
  $('meldTitle').textContent=(current().fourRivers?seatName(seat)+' · ':'')+t(result?.promoted?'promote':editing>=0?'editMeld':'addMeld');
  $('applyMeld').textContent=t(editing>=0||result?.promoted?'apply':result?.taken.length?'convert':'add');
  $('applyMeld').disabled=!result;
  $('callStatus').textContent=describePlan(result);
  $('chooseLabel').textContent=t(hidden||result?.promoted?'chooseKan':'choose');
  const pickCode=result?.promoted?tiles[3]:code;
  $('calledName').textContent=tileName(pickCode);
  $('moveGroup').hidden=editing<0;
  $('mLeft').disabled=editing<1;$('mRight').disabled=editing>=source.melds.length-1;
  $('mLeft').style.setProperty('--turn',-seat*90+'deg');
  $('mRight').style.setProperty('--turn',(180-seat*90)+'deg');
  tip($('mLeft'),t(seat?'riverPrevious':'earlier'));
  tip($('mRight'),t(seat?'riverNext':'later'));
  // The dialog preview is always from the caller's perspective. Use the
  // seat names on the actual table when choosing whom they called from.
  $('fromField').hidden=hidden||chi;
  $('runsField').hidden=!chi;
  segments($('types'),kinds,type,k=>{if(k!==type)setKind(k)});
  if(editing<0)for(const b of $('types').children){
    const kind=b.dataset.value;
    b.disabled=!bestMeld(source,kind,starterTiles[kind]);
  }
  segments($('from'),['left','across','right'],from,changeSource,k=>seatName(callSourceSeat(seat,k)));
  if(chi){
    const runs=chiStarts(code).sort((a,b)=>a-b);
    const run=n=>planMeld(source,buildMeld('chi','left',code,n),editing);
    segments($('runs'),runs,startRank(),n=>{draft=run(n).meld;refreshMeld()},n=>[n,n+1,n+2].join(''));
    for(const b of $('runs').children)b.disabled=!run(+b.dataset.value);
  }
  for(const b of $('meldFaces').querySelectorAll('button')){
    const proposal=proposeMeld(source,type,from,b.dataset.code,editing);
    b.disabled=!proposal;pressed(b,b.dataset.code===pickCode);
  }
  $('meldArt').replaceChildren();
  const group=element('div',$('meldArt')),info=meldCanvas(group,draft,current().back);
  group.style.width='86%';group.style.maxWidth=(info.w/info.h*75)+'px';
  group.style.aspectRatio=info.w+'/'+info.h;
  $('redField').hidden=true;
  for(const [i,box] of info.pieces.entries()){
    if(!names[box.code]||face(box.code)[0]!=='5')continue;
    $('redField').hidden=false;
    const b=button(group,'',()=>{
      const suit=tiles[i][1];
      tiles[i]=tiles[i][0]==='5'?'0'+suit:tiles[i].length===2?'0'+suit+'-dotted':'5'+suit;
      refreshMeld();
    });
    b.className='piece';place(b,box,info);tip(b,tileName(tiles[i])+' · '+t('redHint'));
  }
}
function applyGroup(offset=0){
  const result=plan();
  if(!result)return;
  const v=result.next;
  if(offset)v.melds.splice(editing+offset,0,...v.melds.splice(editing,1));
  const seat=meldSeat();
  change(item=>applyCallPlan(item,seat,result),seat?'river':'add');
  $('meldDialog').close();
}
$('applyMeld').onclick=()=>applyGroup();
$('removeMeld').onclick=()=>{
  const seat=meldSeat();
  change(v=>meldsAt(v,seat).splice(editing,1),seat?'river':'add');
  $('meldDialog').close();
};
for(const [id,d] of [['mLeft',-1],['mRight',1]])$(id).onclick=()=>applyGroup(d);
function moveTile(src,dest){
  let key;
  change(v=>{key=moveRowTile(v,src,dest)},()=>key);
}
for(const [id,d] of [['earlier',-1],['later',1]])$(id).onclick=()=>{
  const i=Number(which.slice(1));
  if(isDiscard(which))changeRiver(r=>moveDiscard(r,i,i+d),'r'+(i+d));
  else if(isIndicator(which)||isUra(which))change(v=>moveIndicator(v,i,i+d,isUra(which)),which[0]+(i+d));
  else{
    const keys=movableKeys(current());
    moveTile(which,keys[keys.indexOf(which)+d]);
  }
};
$('toDraw').onclick=()=>change(v=>toggleDrawTile(v,which));
function remove(){
  if(which==='add')return;
  if(which==='ura'||isUra(which)){
    const i=which==='ura'?current().ura.findLastIndex(Boolean):+which.slice(1);
    if(i>=0)change(v=>setUra(v,i,null),'ura');
    return;
  }
  if(which==='indicators'||isIndicator(which)){
    const i=which==='indicators'?current().indicators.length-1:Number(which.slice(1));
    if(i>=0)change(v=>removeIndicator(v,i),'indicators');
    return;
  }
  if(which==='river'||isDiscard(which)){
    const i=which==='river'?activeRiver().river.length-1:Number(which.slice(1));
    if(i>=0)changeRiver(r=>removeDiscard(r,i));
    return;
  }
  change(v=>removeRowTile(v,which));
}
$('remove').onclick=remove;
for(const b of $('targets').children)b.onclick=()=>select(b.dataset.target);
$('indicatorClear').onclick=()=>{
  const lower=which==='ura'||isUra(which);
  change(v=>{v.ura=[];if(!lower)v.indicators=[]},lower?'ura':'indicators');
};
$('indicatorWall').onchange=()=>change(v=>v.indicatorWall=$('indicatorWall').checked,which);
$('uraVisible').onchange=()=>change(v=>v.uraVisible=$('uraVisible').checked,
  v=>v.uraVisible&&v.indicators.length?'ura':'indicators');
function chooseRiverMode(mode){
  if(mode==='four'&&!current().fourRivers)activeSeat=current().riverRotated?2:0;
  change(v=>{
    v.riverVisible=mode!=='none';
    v.fourRivers=mode==='four';
    if(!v.fourRivers&&v.view==='real')v.view='3d';
  },mode==='none'?'add':'river');
}
$('riverRotate').onclick=()=>change(v=>v.riverRotated=!v.riverRotated,which);
$('showOpponents').onchange=()=>change(v=>v.showOpponents=$('showOpponents').checked,which);
$('riverClear').onclick=()=>changeRiver(r=>{r.river=[];r.riverRiichi=null;r.tsumogiri=[];r.called=[]});
$('riverExample').onclick=()=>change(v=>{
  if(!v.fourRivers){
    v.river=parseRiverNotation('1z9m3z1p2s8p 9s7m6s3p4m9p');v.riverRiichi=10;
    return;
  }
  const examples=[
    ['1z9m3z1p2s8p 9s7m6s',[2,6]],
    ['2z1m9p4z9s2p 6m5z8m',[1,4,7]],
    ['9s4z1p9m1s6z 3p4m2p',[1,8]],
    ['3z1s8m5z9p1m 6z7s4z3p',[3,6,9]]
  ];
  examples.forEach(([text,tsumogiri],seat)=>{
    const r=riverAt(v,seat);
    r.river=parseRiverNotation(text);r.tsumogiri=tsumogiri;
    if(seat===2){r.riichi=true;r.riverRiichi=7}
  });
},'river');
$('markRiichi').onclick=()=>changeRiver(r=>{
  const pos=+which.slice(1);r.riverRiichi=r.riverRiichi===pos?null:pos;
},which);
for(const [id,key] of [['markTsumogiri','tsumogiri'],['markCalled','called']]){
  $(id).onclick=()=>changeRiver(r=>{
    const pos=+which.slice(1),marks=r[key];
    r[key]=marks.includes(pos)?marks.filter(i=>i!==pos):[...marks,pos].sort((a,b)=>a-b);
  },which);
}
$('seatStick').onchange=()=>changeRiver(r=>r.riichi=$('seatStick').checked,which);
$('riichi').onclick=()=>change(v=>v.riichi=!v.riichi,which);
$('separateDraw').onchange=()=>change(v=>v.separateDraw=$('separateDraw').checked,which);
$('sort').onclick=()=>change(sortRow);
$('clear').onclick=()=>change(v=>Object.assign(v,blank(),{back:v.back,bg:v.bg,view:v.view==='real'?'3d':v.view,win:v.win,separateDraw:v.separateDraw,indicatorWall:v.indicatorWall}));
$('undo').onclick=()=>step(-1);$('redo').onclick=()=>step(1);
function openNotation(river){
  const v=current(),limit=handLimit(v.melds.length),win=isWinning(v);
  $('textForm').dataset.target=river?'river':'hand';
  $('textTitle').textContent=(river&&v.fourRivers?seatName(activeSeat)+' · ':'')+t(river?'riverNotation':'notation');
  const tile=t(win?'winTile':'draw').toLowerCase();
  $('textHelp').textContent=river?t('riverText'):t('textHelp').replace('{tile}',tile);
  $('limits').textContent=river?(lang==='ja'?'6枚ずつ、最大'+riverLimit+'枚。':'Six per row, up to '+riverLimit+' discards.'):
    lang==='ja'?'手牌 '+limit+' 枚まで ＋ '+tile+' 1 枚。'+tile+'まで続けて入力することもできます。':
    'Up to '+limit+' concealed tiles plus one '+tile+'. A final extra tile becomes the '+tile+'.';
  $('codes').placeholder=river?'1z9m3z1p2s8p 9s7m6s3p4m9p':'234m067p8s + 8s';
  $('error').textContent='';$('codes').value=handNotation(river?{hand:activeRiver(v).river}:v);
  $('textDialog').showModal();$('codes').select();
}
$('notation').onclick=()=>openNotation(false);
$('riverNotation').onclick=()=>openNotation(true);
$('textForm').onsubmit=e=>{
  e.preventDefault();
  const river=$('textForm').dataset.target==='river';
  const values=river?parseRiverNotation($('codes').value):parseNotation($('codes').value,current().melds.length);
  if(!values){$('codes').focus();$('error').textContent=t('invalid');return}
  if(river)changeRiver(r=>{
    r.river=values;
    if(r.riverRiichi>=values.length)r.riverRiichi=null;
    r.tsumogiri=r.tsumogiri.filter(i=>i<values.length);
    r.called=r.called.filter(i=>i<values.length);
  });
  else change(v=>{
    if(handNotation(v)!==handNotation(values))v.drawIndex=null;
    Object.assign(v,values);
  });
  $('textDialog').close();
};
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();

const png=()=>new Promise((resolve,reject)=>$('art').toBlob(blob=>blob?resolve(blob):reject(),'image/png'));
$('save').onclick=async()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(await png());a.download='mahjong-hand.png';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
$('copy').hidden=!navigator.clipboard?.write||!window.ClipboardItem;
$('copy').onclick=async()=>{
  try{await navigator.clipboard.write([new ClipboardItem({'image/png':png()})]);toast(t('copied'))}
  catch{toast(t('copyFail'))}
};
$('share').onclick=()=>{
  $('links').replaceChildren();$('copied').textContent='';
  $('localNote').hidden=location.protocol!=='file:'&&!['127.0.0.1','localhost','[::1]'].includes(location.hostname);
  for(const image of [false,true]){
    const url=new URL(here);url.hash=handFragment(visibleHand(current()));
    if(current().indicators.length||isWinning(current()))url.searchParams.set('lang',lang);
    if(image)url.searchParams.set('view','image');
    const title=t(image?'shareImage':'shareEdit');
    const a=element('a',element('label',$('links')));a.href=url.href;a.target='_blank';a.rel='noopener';a.textContent=title+' ↗';
    const row=element('div',$('links'),'inputRow'),input=element('input',row);
    input.value=url.href;input.readOnly=true;input.onclick=()=>input.select();input.setAttribute('aria-label',title);
    const b=button(row,t('copyLink'),async()=>{
      try{await navigator.clipboard.writeText(url.href);$('copied').textContent=t('copied')}
      catch{input.focus();input.select();$('copied').textContent=t('manual')}
    });b.className='primary';tip(b,t('copyLink')+' · '+title);
  }
  $('linkDialog').showModal();
};
$('mine').href=$('home').href=here.href;
$('import').onclick=()=>{
  if(!shared)return;
  const old=stack,item=current();stack=personal();push(item);shared=false;
  if(!persist()){stack=old;shared=true;return}
  const url=new URL(location.href);url.hash='';history.replaceState(null,'',url);
  window.mahjongPage.refreshNav();render();
};
let scrollYBefore;
$('preview').onclick=()=>{
  scrollYBefore=window.scrollY;root.dataset.view='preview';$('exitPreview').focus({preventScroll:true});
};
function endPreview(){
  if(root.dataset.view!=='preview')return;
  delete root.dataset.view;$('preview').focus({preventScroll:true});window.scrollTo(0,scrollYBefore);
}
$('exitPreview').onclick=endPreview;
window.addEventListener('keydown',e=>{
  if(!ready||viewOnly||document.querySelector('dialog[open]'))return;
  if(root.dataset.view==='preview'){if(e.key==='Escape')endPreview();return}
  if(e.ctrlKey||e.metaKey){
    if(e.key.toLowerCase()==='z'){e.preventDefault();step(e.shiftKey?1:-1)}
    if(e.key.toLowerCase()==='y'){e.preventDefault();step(1)}
  }else if(e.key==='Escape')select('add');
  else if(which!=='add'&&['Delete','Backspace'].includes(e.key)){e.preventDefault();remove()}
});
window.addEventListener('hashchange',()=>location.reload());
function localize(){
  document.title=t('title')+' · '+(lang==='ja'?'麻雀牌':'Mahjong Tiles');
  for(const el of document.querySelectorAll('[data-t]'))el.textContent=t(el.dataset.t);
  for(const el of document.querySelectorAll('[data-icon]')){
    el.innerHTML=symbol(el.dataset.icon);
    if(el.dataset.label)element('span',el).textContent=t(el.dataset.label);
    tip(el,t(el.dataset.label||el.dataset.tip));
  }
  for(const el of document.querySelectorAll('[data-tip]'))tip(el,t(el.dataset.tip));
  segments($('examples'),['puzzle','open','riichi','ankan','kakan','daiminkan'],null,key=>{
    change(v=>applyExample(v,key));
  });
  segments($('viewMode'),['flat','3d','real'],null,key=>change(v=>v.view=key,which));
  $('realSample').href='?lang='+lang+'#hand7=KRoKBEFGLMNTOZaACBDyIAeIKVRcGZABNAAVAAJAfAShcLFiHAAIHchKIjMDLAAJAgUiSAjahMAABDkkkABAXWY';
  segments($('riverMode'),['none','single','four'],null,chooseRiverMode);
  $('markCalled').title=t('calledHint');
  for(const id of ['riverSeats','meldSeats'])segments($(id),[0,1,2,3],null,seat=>{
    activeSeat=seat;select('river');
  },seatName);
  segments($('winMode'),['normal','tsumo','ron'],null,key=>{
    if(current().win!==key)change(v=>v.win=key,key==='normal'&&which.startsWith('u')?'add':which);
  });
  buildPalette($('faces'),chooseTile);buildPalette($('meldFaces'),chooseMeldTile);
  segments($('bg'),['transparent','felt','white'],null,bg=>change(v=>v.bg=bg,which));
  $('backs').replaceChildren();
  for(const color of Object.keys(palette)){
    const b=button($('backs'),'',()=>change(v=>v.back=color,which));b.dataset.value=color;tip(b,t(color));
    const img=element('img',b);img.src=images[color];img.alt='';
  }
  $('stick').src=images.stick;
  $('addMeld').replaceChildren();
  for(const type of kinds){
    const b=button($('addMeld'),'',()=>openMeld(-1,type));b.dataset.type=type;
    element('canvas',b);
    element('span',b).textContent=t(type);
  }
}
for(const a of document.querySelectorAll('.mt-nav [hreflang]'))a.onclick=e=>{
  if(e.button||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  e.preventDefault();lang=root.lang=a.hreflang;window.mahjongPage.select({lang});window.mahjongPage.refreshNav();
  try{localStorage.setItem('mahjong-tiles.language',lang)}catch{}
  localize();render();
};
function loadError(){
  $('mat').setAttribute('aria-busy','false');
  toast(t('fail'));
  if(viewOnly){clearTimeout(timer);root.dataset.loadError='true'}
}
async function init(){
  if((location.hash||viewOnly)&&!incoming){
    delete root.dataset.view;document.querySelector('main').hidden=true;document.querySelector('header').hidden=true;
    $('invalid').hidden=false;
    for(const e of $('invalid').querySelectorAll('[data-t]'))e.textContent=t(e.dataset.t);
    return;
  }
  if(viewOnly){
    // A shared image needs only its own faces or projected sprites.
    if(incoming.view!=='3d'){
      const layout=incoming.view==='real'?tableDiagram(incoming):diagram(incoming);
      const used=new Set(layout.pieces.map(box=>box.code));
      await Promise.all([...used].map(loadFlat));
    }
    paint();return;
  }
  document.querySelector('main').inert=true;
  await Promise.all(Object.keys(images).map(loadFlat));
  ready=true;localize();render();document.querySelector('main').inert=false;
  if(recovered)toast(t('recover'));
}
init().catch(e=>{console.error(e);loadError()});
