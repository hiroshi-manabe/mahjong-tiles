import {handLimit,indicatorLimit} from './state.mjs';
import {face,rowKeys} from './row.mjs';

// Coordinates in the same 120 × 160 units as an upright tile SVG.
// Lay out the illustration once, then use these boxes for both hit testing
// and full-resolution export. Gaps belong to groups, not individual faces.
export const tileW=120,tileH=160;
export function calledIndex(type,from){
  if(type==='ankan')return -1;
  if(type==='chi'||from==='left')return 0;
  return from==='across'?1:type==='daiminkan'?3:2;
}
export function meldLayout(meld,back){
  const {type,from,tiles}=meld;
  const taken=calledIndex(type,from);
  const boxes=[];
  let x=0;
  for(const [i,tile] of tiles.entries()){
    const stacked=type==='kakan'&&i===3;
    const turned=i===taken||stacked;
    const w=turned?tileH:tileW,h=turned?tileW:tileH;
    const angle=turned?(from==='right'?1:-1):0;
    const code=type==='ankan'&&(i===0||i===3)?back:tile;
    boxes.push({x:stacked?boxes[taken].x:x,y:stacked?-2*h:-h,w,h,angle,code});
    if(!stacked)x+=w;
  }
  return {boxes,w:x,h:type==='kakan'?240:160};
}
// Projected bounds in tile units. A standing tile is viewed at 22° and
// a laid tile at 65°. The laid tile's near edge extends below its face,
// so rows advance by the face depth only. The next row covers that edge.
const flatBounds={standing:160,depth:160,turned:120,edge:0,stick:42,gap:96};
const solidBounds={standing:183,depth:145,turned:108.5,edge:39,stick:46,gap:84};

function riverLayout(model,slots,{depth,turned,edge}){
  const codes=[...(model.river||[])];
  // The palette can start a new row without a whole blank row on the mat.
  if(slots&&(!codes.length||codes.length%6))codes.push(null);
  if(!codes.length)return null;
  let x=0,w=0;
  const boxes=codes.map((code,i)=>{
    if(i%6===0)x=0;
    const sideways=i===model.riverRiichi;
    const faceDepth=sideways?turned:depth;
    const box={x,y:(Math.floor(i/6)+1)*depth-faceDepth,w:sideways?tileH:tileW,
      h:faceDepth+edge,angle:sideways?-1:0,code};
    x+=box.w;
    w=Math.max(w,x);
    return box;
  });
  const top=Math.min(...boxes.map(b=>b.y));
  const rows=Math.ceil(codes.length/6),h=rows*depth+edge-top;
  const hits=boxes.map((b,i)=>{
    b.y-=top;
    // Turn the entire river, including the uneven margins of a short row.
    // Each tile keeps its chronological index in either orientation.
    if(model.riverRotated){
      b.x=w-b.x-b.w;
      b.y=h-b.y-b.h;
      b.angle+=2;
    }
    const front=model.riverRotated?i<6:Math.floor(i/6)===rows-1;
    const hit={x:b.x,y:b.y,w:b.w,h:front?b.h:b.h-edge};
    return b.code?{...hit,key:'r'+i}:{...hit,key:'river',empty:true};
  });
  // A turned 3D river has the latest tiles behind the earliest ones.
  const pieces=boxes.filter(b=>b.code);
  if(edge&&model.riverRotated)pieces.sort((a,b)=>a.y-b.y);
  return {w,h,pieces,hits};
}

// The two replacement stacks are drawn from the left, top tile first.
// Count all revealed kan indicators, including other players' kans.
function wallLayout({back,indicators},{depth,edge},slots){
  const kans=indicators.length-1;
  const scale=.75,w=tileW*scale,h=(depth+edge)*scale;
  // In flat view a small offset keeps both layers visible.
  const lift=(edge||24)*scale;
  const pieces=[],hits=[];
  const columns=2+indicatorLimit,first=Math.floor(kans/2);
  for(let col=first;col<columns;col++){
    const i=col-2;
    const stacked=col*2>=kans;
    const box={x:(col-first)*w,y:lift,w,h,angle:0};
    pieces.push({...box,code:back,under:stacked});
    if(!stacked)continue;
    box.y=0;
    pieces.push({...box,code:indicators[i]||back});
    if(i>=0&&i<indicators.length)hits.push({...box,key:'i'+i});
    if(slots&&i===indicators.length)hits.push({...box,key:'indicators'});
  }
  return {w:(columns-first)*w,fullWidth:columns*w,h:h+lift,pieces,hits};
}

// Only the editor reserves empty positions. Preview and PNGs use the compact row.
export function diagram(model,{slots=false}={}){
  const solid=model.view==='3d',bounds=solid?solidBounds:flatBounds;
  const {standing,depth,turned,edge,stick}=bounds;
  const pieces=[],hits=[];
  let cursor=0;
  function row(code,key){
    const box={x:cursor,y:-standing,w:tileW,h:standing};
    if(code==null)hits.push({...box,key,empty:true});
    else{
      pieces.push({...box,code,angle:0,...(solid?{standing:true}:{})});
      hits.push({...box,key});
    }
    cursor+=tileW;
  }
  const separate=model.separateDraw!==false;
  const keys=rowKeys(model);
  // Insert placeholders before a separate draw, or after all joined tiles.
  if(slots){
    const capacity=handLimit(model.melds.length);
    const start=separate?model.hand.length:keys.length;
    const empty=Array.from({length:capacity-model.hand.length},(_,i)=>'empty'+(model.hand.length+i));
    keys.splice(start,0,...empty);
    if(!model.draw)keys.push('draw');
  }
  for(const key of keys){
    if(key==='draw'&&cursor&&separate)cursor+=44;
    row(key==='draw'?model.draw:key[0]==='h'?model.hand[+key.slice(1)]:null,key);
  }
  for(const [index,group] of model.melds.entries()){
    const {boxes,w}=meldLayout(group,model.back);
    if(cursor)cursor+=index===0?82:49;
    if(solid){
      for(const box of boxes){
        const stacked=box.y+box.h<0;
        box.h=(box.angle?turned:depth)+edge;
        box.y=-box.h-(stacked?turned:0);
      }
      if(group.type==='kakan')boxes.sort((a,b)=>a.y-b.y);
    }
    const h=Math.max(...boxes.map(box=>-box.y));
    for(const box of boxes)pieces.push({...box,x:box.x+cursor});
    hits.push({key:'m'+index,x:cursor,y:-h,w,h});
    cursor+=w;
  }
  // Single indicators sit to the right. The wall has its own row above.
  const handWidth=cursor;
  const wall=model.indicatorWall&&model.indicators?.length?wallLayout(model,bounds,slots):null;
  let indicatorLabel;
  if(!wall&&model.indicators?.length){
    const width=model.indicators.length*tileW;
    const labelWidth=208;
    if(cursor)cursor+=70;
    const mid=cursor+Math.max(width,labelWidth)/2;
    indicatorLabel={x:mid-labelWidth/2,y:14,w:labelWidth,h:46};
    const h=depth+edge;
    for(const [i,code] of model.indicators.entries()){
      const box={x:mid-width/2+i*tileW,y:-h,w:tileW,h};
      pieces.push({...box,code,angle:0});
      hits.push({...box,key:'i'+i});
    }
    cursor+=Math.max(width,labelWidth);
  }
  // Stack upward from the hand. A rotated river gets its stick on the far side.
  const river=model.riverVisible&&riverLayout(model,slots,bounds);
  const stickAbove=river&&model.river.length&&model.riverRotated;
  let top=Math.max(0,...hits.map(box=>-box.y));
  let mid=(handWidth||cursor)/2;
  const stickWidth=396;
  const side=Math.max(model.riichi?stickWidth/2:0,river?river.w/2:0);
  let left=Math.max(0,side-mid),width=left+Math.max(cursor,mid+side);
  if(wall){
    // Reserve the initial seven columns so the river and stick don't drift
    // each time the outermost replacement stack disappears.
    const reserve=handWidth?wall.fullWidth:wall.w;
    const gap=side?56:0;
    width=Math.max(handWidth,2*side+gap+reserve);
    left=(width-handWidth)/2;
    if(side)mid=Math.min(width/2,width-reserve-gap-side)-left;
  }
  const rowHeight=top;
  function addStick(){
    top+=stick+(top?26:0);
    pieces.push({code:'stick',angle:0,x:mid-stickWidth/2,y:-top,w:stickWidth,h:stick});
  }
  if(model.riichi&&!stickAbove)addStick();
  if(river){
    top+=river.h+(top?bounds.gap:0);
    for(const box of [...river.pieces,...river.hits]){
      box.x+=mid-river.w/2;
      box.y-=top;
    }
    pieces.push(...river.pieces);
    hits.push(...river.hits);
  }
  if(model.riichi&&stickAbove)addStick();
  if(wall){
    top=Math.max(top,wall.h+(rowHeight?rowHeight+32:0));
    for(const box of [...wall.pieces,...wall.hits]){
      box.x+=width-left-wall.w;
      box.y-=top;
    }
    pieces.push(...wall.pieces);
    hits.push(...wall.hits);
  }
  const pad=model.bg==='transparent'?6:32;
  const bottom=indicatorLabel?indicatorLabel.y+indicatorLabel.h:0;
  const boxes=[...pieces,...hits];
  if(indicatorLabel)boxes.push(indicatorLabel);
  for(const box of boxes){box.x+=pad+left;box.y+=pad+top}
  return {w:width+2*pad,h:top+bottom+2*pad,pieces,hits,
    ...(indicatorLabel?{indicatorLabel}:{}),...(solid?{view:'3d'}:{})};
}

// A call from the left is shown sideways at the left even for a high chi.
export function buildMeld(type,from,code,start){
  const plain=face(code),n=Number(plain[0]),suit=plain[1];
  if(type==='chi'){
    if(suit==='z'||!Number.isInteger(start)||start<1||start>7||n<start||n>start+2)return null;
    return {type,from:'left',tiles:[code,...[start,start+1,start+2].filter(j=>j!==n).map(j=>j+suit)]};
  }
  const tiles=Array(type==='pon'?3:4).fill(plain);
  if(type==='ankan')from='left';
  tiles[type==='ankan'?1:calledIndex(type,from)]=code;
  return {type,from,tiles};
}
