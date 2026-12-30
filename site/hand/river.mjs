import {isWinning} from './row.mjs';
import {emptyRiver} from './state.mjs';

// River indices always follow discard order. Only the layout reverses them.
export function moveDiscard(v,from,to){
  const [tile]=v.river.splice(from,1);
  v.river.splice(to,0,tile);
  function moved(i){
    if(i===from)return to;
    if(from<i&&i<=to)return i-1;
    if(to<=i&&i<from)return i+1;
    return i;
  }
  if(v.riverRiichi!==null)v.riverRiichi=moved(v.riverRiichi);
  for(const key of ['tsumogiri','called'])if(v[key])v[key]=v[key].map(moved).sort((a,b)=>a-b);
}

export function removeDiscard(v,i){
  v.river.splice(i,1);
  if(v.riverRiichi===i)v.riverRiichi=null;
  else if(v.riverRiichi>i)v.riverRiichi--;
  for(const key of ['tsumogiri','called'])if(v[key])v[key]=v[key].filter(n=>n!==i).map(n=>n>i?n-1:n);
}

// Only share visible information. Local history retains hidden rows.
export function visibleHand(v){
  let hand=v.riverVisible?v:{...v,river:[],riverRiichi:null,riverRotated:false};
  if(v.otherRivers&&!v.fourRivers){
    const blank=()=>v.opponentMelds?{...emptyRiver(),called:[]}:emptyRiver();
    hand={...hand,tsumogiri:v.riverVisible?v.tsumogiri:[],otherRivers:v.otherRivers.map(blank)};
    if(v.opponentMelds){
      hand.called=v.riverVisible?v.called:[];
      hand.showOpponents=true;
      hand.opponentMelds=[[],[],[]];
    }
  }
  if(v.ura&&(!isWinning(v)||!v.uraVisible))return {...hand,uraVisible:false,ura:[]};
  return hand;
}
