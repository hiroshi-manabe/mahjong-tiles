import {handLimit,meldsAt} from './state.mjs';
import {buildMeld} from './layout.mjs';
import {face,removeRowTile} from './row.mjs';

// An opponent has no selectable concealed tiles. Reuse the same planner
// with just that seat's melds, then commit only those groups on Apply.
export function callModel(v,seat){
  return seat?{hand:[],draw:null,melds:meldsAt(v,seat)}:v;
}
export function applyCallPlan(v,seat,plan){
  if(seat)v.opponentMelds[seat-1]=plan.next.melds;
  else Object.assign(v,plan.next);
}
export function callSourceSeat(seat,from){
  return (seat+{left:3,across:2,right:1}[from])%4;
}

// Plan against a copy. The dialog, enabled choices and final edit all use the
// same result. Every tile in the row (even the called tile) can be regrouped.
export function planMeld(model,group,index=-1,{autoInk=true}={}){
  const next={...model,hand:model.hand.slice(),melds:model.melds.slice()};
  const {hand,melds}=next;
  const {type,from}=group,tiles=group.tiles.slice();
  const upgrade=type!=='kakan'?-1:melds.findIndex((g,i)=>
    (index<0||i===index)&&g.type==='pon'&&face(g.tiles[0])===face(tiles[0]));
  const promoted=upgrade>=0;
  const at=promoted?upgrade:index;
  if(at<0&&melds.length>=4)return null;

  // A pon already occupies three positions. Only look for tile four.
  // Replacing any other group leaves the loose tiles alone.
  const start=promoted?3:index<0?0:tiles.length;
  const taken=[];let usedDraw=false;
  for(let i=start;i<tiles.length;i++){
    const k=face(tiles[i]);
    let pos=hand.indexOf(tiles[i]);
    if(pos<0&&next.draw!==tiles[i])pos=hand.findIndex(c=>face(c)===k);
    if(pos<0&&(!next.draw||face(next.draw)!==k))continue;
    if(pos<0)usedDraw=true;
    taken.push(removeRowTile(next,pos<0?'draw':'h'+pos));
  }
  if(autoInk&&taken.length){
    // Keep red fives visible, including in the two middle positions of a kan.
    const ink=taken.filter(k=>k[0]==='0');
    for(let i=start;i<tiles.length;i++){
      const at=ink.indexOf(tiles[i]);
      if(at>=0)ink.splice(at,1);
    }
    const order=type==='ankan'?[1,2,0,3]:tiles.map((_,i)=>i);
    for(const k of ink){
      const pos=order.find(i=>i>=start&&tiles[i]===face(k));
      if(pos!==undefined)tiles[pos]=k;
    }
  }
  const meld={type,from,tiles};
  if(at<0)melds.unshift(meld);
  else melds[at]=meld;
  const max=handLimit(melds.length);
  const moved=hand.length>max&&!next.draw;
  if(moved)next.draw=hand.pop();
  if(hand.length>max)return null;
  return {next,meld,at,promoted,taken,moved,
    usedDraw,added:tiles.length-start-taken.length};
}

export const chiStarts=code=>{
  const n=Number(face(code)[0]);
  return code[1]==='z'?[]:[n-1,n-2,n].filter(x=>x>=1&&x<=7);
};

// For a chi, try every sequence containing the chosen tile. Prefer one that
// uses the most tiles already on display. An added kan prefers a matching pon.
export function proposeMeld(model,type,from,code,index=-1){
  let choice=null;
  const candidates=type==='chi'?chiStarts(code):[null];
  for(const start of candidates){
    let group=buildMeld(type,from,code,start);
    if(type==='kakan'){
      const pon=model.melds.find((g,i)=>(index<0||i===index)&&g.type==='pon'&&face(g.tiles[0])===face(code));
      if(pon)group={type,from:pon.from,tiles:[...pon.tiles,code]};
    }
    const result=planMeld(model,group,index);
    if(result&&(!choice||result.taken.length>choice.taken.length))choice=result;
  }
  return choice;
}

export function bestMeld(model,type,fallback){
  const loose=[...model.hand,...(model.draw?[model.draw]:[])];
  const pons=type==='kakan'?model.melds.filter(g=>g.type==='pon').map(g=>face(g.tiles[0])):[];
  let best=null;
  for(const code of new Set([...pons,fallback,...loose.map(face)])){
    const choice=proposeMeld(model,type,'across',code);
    if(!choice)continue;
    if(choice.promoted)return choice;
    if(!best||choice.taken.length>best.taken.length)best=choice;
  }
  return best;
}
