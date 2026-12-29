import {handLimit} from './state.mjs';

// Coordinates in the same 120 × 160 units as an upright tile SVG.
// Lay out the illustration once, then use these boxes for both hit testing
// and full-resolution export. Gaps belong to groups, not individual faces.
export const tileW=120,tileH=160;
export const face=code=>code.startsWith('0')?'5'+code[1]:code;
export const tileOrder=code=>'mpsz'.indexOf(code[1])*100+Number(face(code)[0])*3+(code[0]==='0'?(code.length>2?0:1):2);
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
  model.hand.forEach((code,i)=>row(code,'h'+i));
  if(slots){
    const capacity=handLimit(model.melds.length);
    for(let i=model.hand.length;i<capacity;i++)row(null,'empty'+i);
  }
  if(slots||model.draw){
    if(cursor)cursor+=44;
    row(model.draw,'draw');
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
  // The hit regions include empty positions and the top of an added kan.
  const rowHeight=Math.max(0,...hits.map(box=>-box.y));
  // A declaration is a separate discard. It never consumes the draw.
  if(model.riichi){
    if(cursor<396)for(const box of [...pieces,...hits])box.x+=(396-cursor)/2;
    const discardHeight=turned+edge;
    const height=stick+(model.discard?discardHeight+24:0);
    const x=Math.max(0,(cursor-396)/2);
    const bottom=rowHeight?-(rowHeight+26):0;
    pieces.push({code:'stick',angle:0,x,y:bottom-height,w:396,h:stick});
    if(model.discard){
      const box={x:x+118,y:bottom-discardHeight,w:tileH,h:discardHeight};
      pieces.push({...box,code:model.discard,angle:-1});
      hits.push({...box,key:'discard'});
    }
    cursor=Math.max(cursor,396);
  }
  const pad=model.bg==='transparent'?6:32;
  let top=Math.max(rowHeight,...pieces.map(p=>-p.y));
  const river=model.riverVisible&&riverLayout(model,slots,bounds);
  if(river){
    const width=Math.max(cursor,river.w);
    for(const box of [...pieces,...hits])box.x+=(width-cursor)/2;
    top+=river.h+(top?bounds.gap:0);
    for(const box of [...river.pieces,...river.hits]){
      box.x+=(width-river.w)/2;
      box.y-=top;
    }
    pieces.push(...river.pieces);
    hits.push(...river.hits);
    cursor=width;
  }
  for(const box of [...pieces,...hits]){box.x+=pad;box.y+=pad+top}
  return {w:cursor+2*pad,h:top+2*pad,pieces,hits,...(solid?{view:'3d'}:{})};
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
