// Injected only in the two GitHub Pages viewers.
const ja=document.documentElement.lang==='ja';
const words={
  'Japanese mahjong':'日本麻雀','Accessories':'麻雀用品','Previous accessory':'前の用品',
  'Next accessory':'次の用品','All items':'一覧','Choose an accessory':'麻雀用品を選択',
  'Artwork':'図柄','Fixed lighting':'光源固定','3D model':'3Dモデル','Drag to rotate':'ドラッグで回転',
  '3D accessory. Use the arrow keys to rotate, plus or minus to zoom, and Home to reset.':'矢印キーで回転、＋と−で拡大・縮小、Homeでリセット',
  'Model view':'モデルの向き','Front':'正面','Angle':'斜め','Back':'裏面','Tilt':'傾斜',
  'Model material':'モデルの表示','Color':'カラー','Clay':'単色','Wireframe':'ワイヤー',
  'Light':'光源','Light direction':'光の向き','Move light':'光を動かす','Pause light':'光を止める',
  'Zoom out':'縮小','Zoom in':'拡大','Reset view':'表示をリセット','Reset':'リセット',
  'Drag to rotate · Pinch or scroll to zoom · Shift + drag to pan':'ドラッグで回転 · ピンチやスクロールで拡大・縮小 · Shift＋ドラッグで移動',
  'Drag to rotate · Scroll or pinch to zoom · Shift-drag to pan':'ドラッグで回転 · ピンチやスクロールで拡大・縮小 · Shift＋ドラッグで移動',
  'Open in a browser with WebGL 2 for the interactive preview. Both files are available above.':'3D表示にはWebGL 2対応のブラウザーが必要です。SVGとGLBは上のボタンから保存できます。',
  'Flowers · Seasons · White Dragon':'四君子・季節牌・白板','Mahjong Solitaire':'上海用の追加牌',
  'SVG view':'SVGの向き','Classic':'標準','Upright':'立てる','Laid down':'倒す',
  'SVG markings':'SVGの仕上げ','Flat':'彫りなし','Engraved':'彫りあり',
  'Choose a tile':'牌を選択','Previous tile':'前の牌','Next tile':'次の牌',
  '3D finish':'仕上げ','3D model finish':'3Dモデルの仕上げ','Baked':'焼き込み','Normal map':'法線マップ',
  'Selected tile':'選択中の牌','Transparent markings':'図柄のみ（背景透明）','Markings':'図柄のみ',
  'Drag to rotate the tile. Arrow keys rotate, plus and minus zoom.':'ドラッグまたは矢印キーで回転、＋と−で拡大・縮小',
  'Model angle':'牌の向き','Zoom level':'拡大率','Reset zoom':'等倍に戻す',
  'Download ':'保存 · ',' triangles':' 面','Loading…':'読み込み中…',
  'Could not load this model.':'モデルを読み込めませんでした。','Retry':'再試行'
};
const text=s=>ja ? words[s]??s : s;

function prepare(items){
  const main=document.querySelector('main');
  // Recover from a dropped thumbnail request without disturbing a newer selection.
  const retried=new WeakMap();
  main.addEventListener('error',event=>{
    const img=event.target;
    if(!(img instanceof HTMLImageElement))return;
    const url=img.src;
    if(retried.get(img)===url)return;
    retried.set(img,url);
    setTimeout(()=>{if(img.src===url)img.src=url},280+Math.random()*450);
  },true);
  if(!ja)return;
  const walker=document.createTreeWalker(main,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
    const node=walker.currentNode,s=node.data.trim();
    if(s&&words[s])node.data=node.data.replace(s,words[s]);
  }
  for(const element of main.querySelectorAll('[title],[aria-label]')){
    for(const key of ['title','aria-label'])if(element.hasAttribute(key)){
      element.setAttribute(key,text(element.getAttribute(key)));
    }
  }
  if(items[0].id==='1f'){
    document.title='上海用の追加牌 · 麻雀牌';
    const readings=['うめ','らん','きく','たけ','はる','なつ','あき','ふゆ','はく'];
    items.forEach((entry,i)=>{entry.name=readings[i]});
  }else{
    document.title='麻雀用品 · 麻雀牌';
    const names={ivory:'白点棒',color:'カラー',dice:'サイコロ',chips:'チップ',dealer:'起家',bird:'焼き鳥'};
    const colors={red:'赤',yellow:'黄',blue:'青',green:'緑',white:'白'};
    for(const group of items){
      group.name=names[group.id];
      for(const item of group.items){
        switch(group.id){
          case 'ivory':case 'color':
            if(item.short==='Black'){item.short='黒';item.title='黒点棒'}
            else item.title=(group.id==='ivory'?'白':'カラー')+'・'+item.short+'点';
            break;
          case 'dice':item.title=item.short+'の目';break;
          case 'chips':item.title=colors[item.model.slice(5)];break;
          case 'dealer':item.jp='起家マーク';item.title=item.side?'南':'東';break;
          case 'bird':item.jp='焼き鳥マーク';item.title=item.side?'裏':'表';break;
        }
      }
    }
  }
}

const status=document.querySelector('main #notice,main #status');
const canvas=document.querySelector('main canvas');
let pending;
function cancel(){
  pending?.abort();
  pending=null;
}
async function fetchModel(url){
  cancel();
  pending=new AbortController();
  status.textContent=text('Loading…');
  status.hidden=false;
  canvas.style.visibility='hidden';
  canvas.setAttribute('aria-busy','true');
  const response=await fetch(url,{signal:pending.signal});
  if(!response.ok)throw Error('Model request failed ('+response.status+')');
  return response.arrayBuffer();
}
function ready(){
  canvas.removeAttribute('aria-busy');
  canvas.style.visibility='';
  status.hidden=true;
}
function failed(retry){
  canvas.removeAttribute('aria-busy');
  status.textContent=text('Could not load this model.');
  const button=document.createElement('button');
  button.textContent=text('Retry');
  button.onclick=retry;
  status.append(button);
  status.hidden=false;
}

export const mahjongWeb={...window.mahjongPage,ja,text,prepare,fetchModel,cancel,ready,failed};
