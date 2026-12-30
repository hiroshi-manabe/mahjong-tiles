import {handLimit,indicatorLimit,riverAt,riverLimit,meldsAt} from './state.mjs';
import {face,rowKeys,isSeparateDraw,isWinning} from './row.mjs';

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
const stickWidth=396;

function riverLayout(model,slots,{depth,turned,edge},seat){
  const codes=[...(model.river||[])];
  // On the full table each river needs its own target even at a row break.
  const table=seat!==undefined;
  if(slots&&codes.length<riverLimit&&(table||!codes.length||codes.length%6))codes.push(null);
  if(!codes.length)return null;
  const side=seat??(model.riverRotated?2:0);
  const vertical=side%2===1;
  // Start in the player's coordinates. Only distances along the screen's
  // vertical axis are foreshortened, whichever way the tiles face.
  const rowDepth=vertical?tileH:depth;
  let x=0,w=0;
  const boxes=codes.map((code,i)=>{
    if(i%6===0)x=0;
    const sideways=i===model.riverRiichi;
    const h=sideways?(vertical?tileW:turned):rowDepth;
    const width=vertical?(sideways?depth:turned):(sideways?tileH:tileW);
    const angle=[0,-1,2,1][side]-(sideways?1:0);
    const box={x,y:(Math.floor(i/6)+1)*rowDepth-h,w:width,h,angle:angle===-2?2:angle,code};
    if(model.tsumogiri?.includes(i))box.tsumogiri=true;
    if(model.called?.includes(i))box.called=true;
    x+=box.w;
    w=Math.max(w,x);
    return box;
  });
  const top=Math.min(...boxes.map(b=>b.y));
  const rows=Math.ceil(codes.length/6),h=rows*rowDepth-top;
  const hits=boxes.map((b,i)=>{
    b.y-=top;
    if(side===1||side===2)b.x=w-b.x-b.w;
    if(side===2||side===3)b.y=h-b.y-b.h;
    if(vertical)[b.x,b.y,b.w,b.h]=[b.y,b.x,b.h,b.w];
    // All four exposed near edges point toward the same camera.
    b.h+=edge;
    const front=[Math.floor(i/6)===rows-1,i%6===0,i<6,i%6===5||i===codes.length-1][side];
    const hit={x:b.x,y:b.y,w:b.w,h:front?b.h:b.h-edge};
    if(table)hit.seat=seat;
    return b.code?{...hit,key:'r'+i}:{...hit,key:'river',empty:true};
  });
  const pieces=boxes.filter(b=>b.code);
  if(edge&&(table||side))pieces.sort((a,b)=>a.y-b.y);
  return {w:vertical?h:w,h:(vertical?w:h)+edge,pieces,hits};
}

// The two replacement stacks are drawn from the left, top tile first.
// Reveal the lower layer by spreading the stacks into two complete rows.
// The compact paired view includes only the columns actually turned up.
function indicatorLayout({back,indicators,indicatorWall,ura=[]},{depth,edge},slots,paired){
  if(!indicatorWall&&!paired){
    const width=indicators.length*tileW,labelWidth=208;
    const w=Math.max(width,labelWidth),height=depth+edge;
    const hits=indicators.map((_,i)=>({x:(w-width)/2+i*tileW,y:0,w:tileW,h:height,key:'i'+i}));
    const pieces=hits.map(({x,y,w,h},i)=>({x,y,w,h,angle:0,code:indicators[i]}));
    const indicatorLabel={x:(w-labelWidth)/2,y:height+14,w:labelWidth,h:46};
    return {w,h:height+60,pieces,hits,labels:{indicatorLabel}};
  }
  const kans=indicators.length-1;
  const scale=indicatorWall ? .75 : 1,w=tileW*scale,h=(depth+edge)*scale;
  const lift=paired?h+12:(edge||24)*scale;
  const pieces=[],hits=[],labels={};
  const labelSpace=paired?128:0;
  if(paired){
    const label={x:0,y:(h-46)/2,w:112,h:46};
    labels.indicatorLabel=label;
    labels.uraLabel={...label,y:label.y+lift};
  }
  const columns=2+(indicatorWall?indicatorLimit:indicators.length);
  const first=indicatorWall?Math.floor(kans/2):2;
  for(let col=first;col<columns;col++){
    const i=col-2;
    const stacked=col*2>=kans;
    const box={x:labelSpace+(col-first)*w,y:lift,w,h,angle:0};
    const active=i>=0&&i<indicators.length;
    pieces.push({...box,code:paired&&active&&ura[i]||back,under:!paired&&stacked});
    if(paired&&active)hits.push({...box,key:'u'+i});
    if(!stacked)continue;
    box.y=0;
    pieces.push({...box,code:indicators[i]||back});
    if(active)hits.push({...box,key:'i'+i});
    if(slots&&i===indicators.length)hits.push({...box,key:'indicators'});
  }
  return {w:labelSpace+(columns-first)*w,fullWidth:labelSpace+columns*w,h:h+lift,pieces,hits,labels};
}

function placeGroup(group,x,y){
  for(const box of [...group.pieces,...group.hits,...Object.values(group.labels||{})]){
    box.x+=x;
    box.y+=y;
  }
}

// Opponents' concealed tiles are silhouettes. Build the row from the
// owner's left, then turn the faces while keeping one camera for the table.
function opponentRow(model,seat,bounds,slots){
  const melds=meldsAt(model,seat);
  if(!model.showOpponents&&!melds.length)return null;
  const {depth,turned,standing,edge}=bounds;
  const side=seat!==2,turn=[0,-1,2,1][seat];
  const parts=[];
  function block(tiles,key,lip){
    const length=Math.max(...tiles.map(b=>b.x+b.w));
    for(const b of tiles){
      if(seat!==3)b.x=length-b.x-b.w;
      if(seat===1)b.y=-b.y-b.h;
      if(side)[b.x,b.y,b.w,b.h]=[b.y,b.x,b.h,b.w];
      b.h+=lip;
      b.angle=[0,1,2,-1][(turn+b.angle+4)%4];
    }
    // The near edge of each side tile is covered by the next tile down.
    if(side&&edge)tiles.sort((a,b)=>a.y-b.y);
    const x=Math.min(...tiles.map(b=>b.x)),y=Math.min(...tiles.map(b=>b.y));
    const w=Math.max(...tiles.map(b=>b.x+b.w))-x,h=Math.max(...tiles.map(b=>b.y+b.h))-y;
    for(const b of tiles){b.x-=x;b.y-=y}
    parts.push({pieces:tiles,w,h,key});
  }
  const n=handLimit(melds.length);
  if(model.showOpponents){
    // Only 16 mm of depth shows on the sides of an upright 21 × 28 mm tile.
    const w=side?turned:tileW,h=side&&edge?tileW*16/21:side?tileH:standing;
    block(Array.from({length:n},(_,i)=>({x:i*w,y:0,w,h,angle:0,code:model.back,
      concealed:true,standing:!!edge})),slots&&melds.length<4?'concealed':null,side&&edge?67.5:0);
  }
  for(const [i,meld] of melds.entries()){
    const {boxes}=meldLayout(meld,model.back);
    // Project only the screen's vertical axis. An added kan shares the
    // called tile's position along the row and extends toward the center.
    let u=0,taken=0;
    const tiles=boxes.map(b=>{
      const stacked=b.y+b.h<0;
      const w=side?(b.angle?depth:turned):b.w;
      const h=side?b.h:(b.angle?turned:depth);
      const x=stacked?taken:u;
      if(b.angle)taken=x;
      if(!stacked)u+=w;
      return {...b,x,y:stacked?h:0,w,h};
    });
    block(tiles,'m'+i,edge);
  }
  if(seat!==3)parts.reverse();
  const pieces=[],hits=[];
  let cursor=0;
  const thickness=Math.max(...parts.map(p=>side?p.w:p.h));
  for(const [i,p] of parts.entries()){
    if(i)cursor+=p.pieces[0].concealed||parts[i-1].pieces[0].concealed?56:32;
    const x=side?(seat===1?thickness-p.w:0):cursor,y=side?cursor:0;
    for(const b of p.pieces)pieces.push({...b,x:b.x+x,y:b.y+y});
    if(p.key)hits.push({seat,key:p.key,x,y,w:p.w,h:p.h});
    cursor+=side?p.h:p.w;
  }
  // Keep even four kans inside the table without shrinking the rivers.
  const scale=Math.min(1,1800/cursor);
  for(const b of [...pieces,...hits])for(const k of ['x','y','w','h'])b[k]*=scale;
  return {pieces,hits,w:(side?thickness:cursor)*scale,h:(side?cursor:thickness)*scale};
}

function frameTable(model,slots,bounds,pieces,hits,sideGap,endGap,rivers){
  const [right,across,left]=[1,2,3].map(seat=>opponentRow(model,seat,bounds,slots));
  if(!right&&!across&&!left)return;
  const gap=56;
  const halfWidth=Math.max(sideGap+Math.max(rivers[1]?.w||0,rivers[3]?.w||0)+gap+
    Math.max(left?.w||0,right?.w||0),(across?.w||0)/2,800);
  const halfHeight=Math.max((left?.h||0)/2,(right?.h||0)/2,
    endGap+Math.max(rivers[0]?.h||0,rivers[2]?.h||0),600);
  function add(row,x,y){
    placeGroup(row,x,y);
    pieces.push(...row.pieces);
    hits.push(...row.hits);
  }
  if(across)add(across,model.showOpponents?-across.w/2:-halfWidth,-halfHeight-gap-across.h);
  if(left)add(left,-halfWidth,model.showOpponents?-left.h/2:halfHeight-left.h);
  if(right)add(right,halfWidth-right.w,model.showOpponents?-right.h/2:-halfHeight);
}

// Keep the four rivers around a common center, even when one player
// has discarded fewer tiles. Sticks run along the inside of each river.
function tableLayout(model,slots,bounds,indicators){
  const seats=[0,1,2,3].map(seat=>riverAt(model,seat));
  const rivers=seats.map((player,seat)=>riverLayout(player,slots,bounds,seat));
  if(!indicators&&!rivers.some(Boolean)&&!seats.some(player=>player.riichi)
    &&!model.showOpponents&&!model.opponentMelds?.some(groups=>groups.length))return null;
  const {stick,edge}=bounds;
  const inset=26,thickness=42,length=edge?366:stickWidth;
  const centerWidth=indicators?.fullWidth||indicators?.w||0;
  const sideGap=Math.max((5*tileW+tileH)/2+inset,centerWidth/2+thickness+2*inset);
  const endGap=Math.max(length/2+stick+2*inset,(indicators?.h||0)/2+stick+2*inset,
    (rivers[1]?.h||0)/2+inset,(rivers[3]?.h||0)/2+inset);
  const pieces=[],hits=[],labels=indicators?.labels||{};
  if(indicators){
    placeGroup(indicators,-indicators.w/2,-indicators.h/2);
    pieces.push(...indicators.pieces);
    hits.push(...indicators.hits);
  }
  for(const [seat,river] of rivers.entries()){
    const side=seat%2===1,sign=seat<2?1:-1;
    if(river){
      const {w,h}=river;
      const x=side?sign*(sideGap+w/2):0,y=side?0:sign*(endGap+h/2);
      placeGroup(river,x-w/2,y-h/2);
      pieces.push(...river.pieces);
      hits.push(...river.hits);
    }
    if(seats[seat].riichi){
      const w=side?thickness:stickWidth,h=side?length:stick;
      const x=side?sign*(sideGap-inset-w/2):0,y=side?0:sign*(endGap-inset-h/2);
      pieces.push({code:'stick',angle:side?1:0,x:x-w/2,y:y-h/2,w,h});
    }
  }
  frameTable(model,slots,bounds,pieces,hits,sideGap,endGap,rivers);
  // Give the hand slightly more visual weight. A short river on one
  // side must not shift the center line above the player's hand.
  const boxes=[...pieces,...hits,...Object.values(labels)];
  for(const b of boxes)for(const key of ['x','y','w','h'])b[key]*=7/8;
  const half=Math.max(...boxes.map(b=>Math.abs(b.x+b.w/2)+b.w/2));
  const top=Math.min(...boxes.map(b=>b.y)),bottom=Math.max(...boxes.map(b=>b.y+b.h));
  for(const b of boxes){b.x+=half;b.y-=top}
  return {w:half*2,h:bottom-top,pieces,hits,labels};
}

// Only the editor reserves empty positions. Preview and PNGs use the compact row.
export function diagram(model,{slots=false}={}){
  const solid=model.view==='3d',bounds=solid?solidBounds:flatBounds;
  const {standing,depth,turned,edge,stick}=bounds;
  const win=isWinning(model),rowH=win?depth+edge:standing;
  const pieces=[],hits=[],labels={};
  let cursor=0;
  function row(code,key){
    const box={x:cursor,y:-rowH,w:tileW,h:rowH};
    if(code==null)hits.push({...box,key,empty:true});
    else{
      pieces.push({...box,code,angle:0,...(solid&&!win?{standing:true}:{})});
      hits.push({...box,key});
      if(win&&key==='draw')labels.winLabel={x:cursor,y:14,w:tileW,h:46};
    }
    cursor+=tileW;
  }
  const separate=isSeparateDraw(model);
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
  // Outside the full table, single indicators sit to the right and the wall above.
  const handWidth=cursor;
  const paired=win&&model.uraVisible;
  const indicators=model.indicators?.length?indicatorLayout(model,bounds,slots,paired):null;
  const table=model.riverVisible&&model.fourRivers&&tableLayout(model,slots,bounds,indicators);
  const rows=!table&&(model.indicatorWall||paired)&&indicators;
  const wall=model.indicatorWall&&rows;
  if(!table&&!rows&&indicators){
    if(cursor)cursor+=70;
    placeGroup(indicators,cursor,-depth-edge);
    pieces.push(...indicators.pieces);
    hits.push(...indicators.hits);
    Object.assign(labels,indicators.labels);
    cursor+=indicators.w;
  }
  // Stack upward from the hand. A rotated river gets its stick on the far side.
  const river=table||(model.riverVisible&&riverLayout(model,slots,bounds));
  const singleStick=!table&&model.riichi;
  const stickAbove=singleStick&&river&&model.river.length&&model.riverRotated;
  let top=Math.max(0,...hits.map(box=>-box.y));
  let mid=(handWidth||cursor)/2;
  const side=Math.max(singleStick?stickWidth/2:0,river?river.w/2:0);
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
  if(singleStick&&!stickAbove)addStick();
  if(river){
    top+=river.h+(top?bounds.gap:0);
    placeGroup(river,mid-river.w/2,-top);
    pieces.push(...river.pieces);
    hits.push(...river.hits);
    Object.assign(labels,river.labels);
  }
  if(stickAbove)addStick();
  let bottom=Math.max(0,...Object.values(labels).map(b=>b.y+b.h));
  if(rows){
    let y;
    if(wall){
      top=Math.max(top,wall.h+(rowHeight?rowHeight+32:0));
      y=-top;
    }else{
      // Fit both rows beside the diagram without moving the stick away
      // from the hand. Center short hands, bottom-align beside tall rivers.
      const extra=Math.max(0,rows.h-top-bottom)/2;
      top+=extra;bottom+=extra;
      width+=rows.w+(width?70:0);
      y=bottom-rows.h;
    }
    placeGroup(rows,width-left-rows.w,y);
    pieces.push(...rows.pieces);
    hits.push(...rows.hits);
    Object.assign(labels,rows.labels);
  }
  const pad=model.bg==='transparent'?6:32;
  const boxes=[...pieces,...hits,...Object.values(labels)];
  for(const box of boxes){box.x+=pad+left;box.y+=pad+top}
  return {w:width+2*pad,h:top+bottom+2*pad,pieces,hits,...labels,...(solid?{view:'3d'}:{})};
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
