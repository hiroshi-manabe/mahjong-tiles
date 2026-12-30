import {handLimit,indicatorLimit,riverAt,riverLimit,meldsAt} from './state.mjs';
import {isSeparateDraw,isWinning,rowKeys} from './row.mjs';
import {calledIndex} from './layout.mjs';

// Same pinhole camera and millimetre coordinates as table/render.py.
export const photoWidth=2880,photoHeight=2000;
const rad=Math.PI/180,az=-4*rad,pitch=41*rad;
const sa=Math.sin(az),ca=Math.cos(az),sp=Math.sin(pitch),cp=Math.cos(pitch);
export function projectTable(x,y,z){
  y+=47;z-=12;
  const along=y*ca-x*sa,depth=1080+along*cp-z*sp;
  const px=photoWidth*1080/(641*depth);
  return {x:photoWidth/2+px*(x*ca+y*sa),y:photoHeight/2-px*(along*sp+z*cp),depth};
}
function inSeat(s,x,y){
  return [[x,y],[-y,x],[-x,-y],[y,-x]][s];
}
// A tile's local x runs right, y toward its top, z out of the face.
export function tablePoint(b,x,y,z){
  const v=b.standing?-z:y;
  return projectTable(b.x+b.c*x-b.s*v,b.y+b.s*x+b.c*v,b.z+(b.standing?y:z));
}

function photoHit(tiles,key,seat,empty=false){
  const across=key==='concealed'&&seat===2;
  const points=[];
  for(const b of tiles){
    for(const i of [-1,1])for(const j of [-1,1]){
      if(!b.standing)points.push(tablePoint(b,i*10,j*13.3,8));
      else if(across){
        // Across the table the colored backs are visible down to the felt.
        points.push(tablePoint(b,i*10.5,14,j*8),tablePoint(b,i*10.5,-14,j*8));
      }else if(seat)points.push(tablePoint(b,i*10,14,j*7.7));
      else points.push(tablePoint(b,i*10,j*13.5,8));
    }
  }
  const xs=points.map(p=>p.x),x=Math.min(...xs),w=Math.max(...xs)-x;
  // Fit the target along the row so its lower edge follows the tile bases.
  let slope=0;
  if(across&&tiles.length>1){
    const a=tablePoint(tiles[0],0,0,0),b=tablePoint(tiles.at(-1),0,0,0);
    slope=(b.y-a.y)/(b.x-a.x);
  }
  const ys=points.map(p=>p.y-slope*(p.x-x-w/2)),y=Math.min(...ys);
  const hit={key,x,y,w,h:Math.max(...ys)-y};
  if(slope)hit.slope=slope;
  if(seat!=null)hit.seat=seat;
  if(empty)hit.empty=true;
  return hit;
}

// Called tiles belong to their meld. A marked copy in a river is just an
// annotation. Reserve a normal hand for each seat even in partial diagrams.
export function drawCount(model){
  let discards=0,kans=0;
  for(let s=0;s<4;s++){
    const r=riverAt(model,s);
    discards+=r.river.length-(r.called?.length||0);
    kans+=meldsAt(model,s).filter(g=>g.tiles.length===4).length;
  }
  const replacements=Math.max(kans,model.indicators.length-1);
  return Math.max(0,70-discards-Number(!!model.draw)-replacements);
}

export function tableDiagram(model){
  const pieces=[],hits=[],tags=[];
  const win=isWinning(model),paired=win&&model.uraVisible&&model.indicators.length>0;
  // Small, deterministic offsets, indexed by position so an edit to one
  // river never shifts a different player's hand.
  function tile(s,code,u,v,angle=0,pose='laid',level=0){
    const [x,y]=inSeat(s,u,v),turn=(s*90+angle)*rad;
    const standing=pose==='standing',down=pose==='back';
    const b={x,y,z:level*16+(standing?14:8),c:Math.cos(turn),s:Math.sin(turn),
      code,standing,down,level};
    if(code)pieces.push(b);
    return b;
  }
  function hit(b,key,seat){hits.push(photoHit([b],key,seat,!b.code))}
  const seats=[0,1,2,3].map(s=>riverAt(model,s));
  const rows=seats.map(r=>Math.min(4,Math.ceil((r.river.length+1)/6)));
  for(const [s,r] of seats.entries()){
    let x;
    for(let i=0;i<Math.min(r.river.length+1,riverLimit);i++){
      if(i%6===0)x=-64.9;
      const sideways=r.riverRiichi===i,step=sideways?28.6:21.6;
      const y=-69.65-28.87*Math.floor(i/6)-(sideways?10.5:14);
      const b=tile(s,r.river[i],x+step/2,y+.21*Math.cos(i*12.8+s*30),(sideways?90:0)+.81*Math.sin(i*4.31+s));
      b.called=r.called?.includes(i);
      b.tsumogiri=r.tsumogiri.includes(i);
      hit(b,b.code?'r'+i:'river',s);
      x+=step;
    }
    if(r.riichi){
      const stick=tile(s,'stick',0,-63.35);
      stick.z=2.29;
    }
    // Keep a kan's fourth tile in the original pon's column.
    const groups=meldsAt(model,s);
    const groupWidths=groups.map(g=>g.type==='ankan'?86:g.type==='daiminkan'?93:71.6);
    let start=[214,224,223,215][s]-groupWidths.reduce((w,k)=>w+k,0)-Math.max(0,groups.length-1)*5;
    const edge=s===1&&paired&&rows[1]===4;
    const base=[-268,-260,-259,-257][s]-(edge&&!groups.length?11:0);
    const meldBase=base-(edge?21:0);
    if(!s||model.showOpponents){
      const n=handLimit(groups.length),slope=[-.41,.32,-.64,.77][s];
      const keys=s?Array(n).fill('concealed'):rowKeys(model);
      const pose=!s&&win?'laid':'standing';
      const handStart=Math.min(s&&groups.length?[-149,-106,-148,-119][s]:-149,
        start-(n-1)*21.24-(s?23:55));
      const backs=[];
      function position(key,i){
        const draw=key==='draw',separate=draw&&isSeparateDraw(model);
        const code=s?model.back:draw?model.draw:key.startsWith('empty')?null:model.hand[Number(key.slice(1))];
        const afterDraw=key.startsWith('empty')&&model.draw&&isSeparateDraw(model);
        const x=handStart+21.24*i+(separate||afterDraw?10.1:0);
        const y=base+(separate?2.85:.37*slope*(i-5)+.16*Math.sin(5.6*i));
        const b=tile(s,code,x,y,separate?2.1:slope+.28*Math.cos(4.2*i),pose);
        if(s)backs.push(b);
        else hit(b,key);
        if(!s&&win&&draw&&code)tags.push({...projectTable(x,y-23,0),key:model.win+'Tag'});
      }
      keys.forEach(position);
      if(s){
        if(groups.length<4)hits.push(photoHit(backs,'concealed',s));
      }else{
        // Empty slots are HTML targets only. They never enter the image.
        for(let i=model.hand.length;i<n;i++)position('empty'+i,i+Number(!!model.draw));
        if(!model.draw)position('draw',n);
      }
    }
    groups.forEach((group,index)=>{
      let cursor=start,taken=0;
      const turned=calledIndex(group.type,group.from);
      const block=group.tiles.map((code,i)=>{
        const stacked=group.type==='kakan'&&i===3;
        const sideways=i===turned||stacked;
        const width=sideways?28.5:21.55;
        if(i===turned)taken=cursor;
        const x=(stacked?taken:cursor)+width/2;
        if(!stacked)cursor+=width;
        const down=group.type==='ankan'&&(i===0||i===3);
        const y=meldBase-8.5+(sideways?10.5:14)+(stacked?21.65:0);
        const angle=sideways?(group.from==='right'?-90:90):0;
        return tile(s,down?model.back:code,x,y,angle+.53*Math.sin(5*i+s),down?'back':'laid');
      });
      hits.push(photoHit(block,'m'+index,s||undefined));
      start+=groupWidths[index]+5;
    });
  }

  // At the start of a hand there are at most 84 wall tiles. The right
  // run includes the dead wall. Keep the gap to the rivers as they grow.
  const {indicators,back}=model,full=model.indicatorWall||!indicators.length;
  const kans=Math.max(0,indicators.length-1);
  // A kan moves the live wall boundary back one tile. Leave that tile
  // on the table as the replacement stack shrinks.
  const live=drawCount(model)+(full?kans:0);
  const extra=full?Math.min(4,live):0;
  const spacing=21.32;
  function wall(s,count,u,v,angle){
    let lastTop;
    for(let i=0;i<count;i++){
      const d=Math.floor(i/2)*spacing;
      const b=tile(s,back,u+d*Math.cos(rad*angle),v+d*Math.sin(rad*angle),angle,'back',i%2);
      if(b.level)lastTop=b;
    }
    return lastTop;
  }
  const across=Math.min(34,live-extra),left=Math.min(32,live-extra-across);
  const tight=rows[1]>2||rows[2]>2||rows[3]>2||paired;
  const top=wall(2,across,tight?-172:-196,rows[2]===4?-205:-184,tight?0:3.4);
  // With a fourth row of discards, the remaining double stacks can hide
  // the lower right of the opposite hand. Leave the wall outside the target.
  const hand=hits.find(h=>h.key==='concealed'&&h.seat===2);
  if(rows[2]===4&&top&&hand){
    const corner=tablePoint(top,10.5,-14,8);
    const x=(corner.x-hand.x)/hand.w;
    const y=(corner.y-hand.y-hand.slope*(corner.x-hand.x-hand.w/2))/hand.h;
    if(x<1&&y<1)hand.cutout={x,y};
  }
  wall(3,left,-145,rows[3]===4?-205:-192,0);
  if(live-extra-across-left>0)wall(0,live-extra-across-left,-133,-206,0);

  const a=tight?0:3.7,c=Math.cos(a*rad),sn=Math.sin(a*rad);
  const offset=rows[1]===4?201:rows[1]===3?181:paired?172:178;
  const start=full?-34:paired?0:-42;
  function column(i,code,level,under=false){
    const u=i*spacing,v=under?30:0;
    return tile(1,code,start+u*c+v*sn,-offset+u*sn-v*c,a,code===back?'back':'laid',level);
  }
  if(full){
    // The upper replacement tile rests beside its partner on the felt.
    const positions=[[-1,0],[0,0],[1,1],[1,0]];
    for(const [i,z] of positions.slice(kans))column(i,back,z);
  }
  for(let i=0;i<(full?indicatorLimit:indicators.length);i++){
    const idx=full?i+2:i;
    if(full||paired){
      const under=column(idx,paired&&model.ura[i]||back,0,paired);
      if(paired&&indicators[i])hit(under,'u'+i);
    }
    const b=column(idx,indicators[i]||back,full&&!paired?1:0);
    if(indicators[i])hit(b,'i'+i);
    else if(i===indicators.length)hit(b,'indicators');
  }
  for(let i=0;i<extra;i++)column(7+Math.floor(i/2),back,i%2);
  if(paired){
    const y=start+(full?2:0)*spacing-22;
    tags.push({...projectTable(offset,y,0),key:'doraTag'},{...projectTable(offset+30,y,0),key:'uraTag'});
  }
  return {w:photoWidth,h:photoHeight,pieces,hits,tags,view:'real',back,paired};
}
