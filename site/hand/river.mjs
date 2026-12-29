import {isWinning} from './row.mjs';

// River indices always follow discard order. Only the layout reverses them.
export function moveDiscard(v,from,to){
  const [tile]=v.river.splice(from,1);
  v.river.splice(to,0,tile);
  const marked=v.riverRiichi;
  if(marked===null)return;
  if(marked===from)v.riverRiichi=to;
  else if(from<marked&&marked<=to)v.riverRiichi--;
  else if(to<=marked&&marked<from)v.riverRiichi++;
}

export function removeDiscard(v,i){
  v.river.splice(i,1);
  if(v.riverRiichi===i)v.riverRiichi=null;
  else if(v.riverRiichi>i)v.riverRiichi--;
}

// Only share visible information. Local history retains hidden rows.
export function visibleHand(v){
  const hand=v.riverVisible?v:{...v,river:[],riverRiichi:null,riverRotated:false};
  if(v.ura&&(!isWinning(v)||!v.uraVisible))return {...hand,uraVisible:false,ura:[]};
  return hand;
}
