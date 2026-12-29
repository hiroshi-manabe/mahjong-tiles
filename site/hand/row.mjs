import {handLimit} from './state.mjs';

export const face=code=>code.startsWith('0')?'5'+code[1]:code;
export const tileOrder=code=>'mpsz'.indexOf(code[1])*100+Number(face(code)[0])*3+(code[0]==='0'?(code.length>2?0:1):2);

// A win always shows the final tile on its own. Keep the normal view's
// spacing and insertion point intact so switching back restores the row.
export const isWinning=v=>v.win==='tsumo'||v.win==='ron';
export const isSeparateDraw=v=>isWinning(v)||v.separateDraw!==false;

// The draw has its own identity, even among identical tiles. Only its
// position in the joined row changes when sorting or dragging tiles.
export function rowKeys(v){
  const keys=v.hand.map((_,i)=>'h'+i);
  if(v.draw)keys.splice(isSeparateDraw(v)?keys.length:v.drawIndex??keys.length,0,'draw');
  return keys;
}

const rowCode=(v,key)=>key==='draw'?v.draw:v.hand[Number(key.slice(1))];
function reorderRow(v,keys){
  v.hand=keys.filter(k=>k!=='draw').map(k=>rowCode(v,k));
  if(!isSeparateDraw(v)&&v.draw){
    const i=keys.indexOf('draw');
    v.drawIndex=i===v.hand.length?null:i;
  }
}

export function sortRow(v){
  const keys=rowKeys(v);
  if(isSeparateDraw(v)&&v.draw)keys.pop();
  reorderRow(v,keys.sort((a,b)=>tileOrder(rowCode(v,a))-tileOrder(rowCode(v,b))));
}

export function appendRowTile(v,code){
  // The next open cell follows the joined draw, even in a partial hand.
  if(!isSeparateDraw(v)&&v.draw&&v.drawIndex==null)v.drawIndex=v.hand.length;
  v.hand.push(code);
}

export function moveRowTile(v,key,destKey){
  if(isSeparateDraw(v)&&(key==='draw'||destKey==='draw'))return key;
  const keys=rowKeys(v),from=keys.indexOf(key),to=keys.indexOf(destKey);
  if(from<0||to<0||from===to)return key;
  keys.splice(to,0,...keys.splice(from,1));
  reorderRow(v,keys);
  return rowKeys(v)[to];
}

export function removeRowTile(v,key){
  if(key==='draw'){
    const code=v.draw;
    v.draw=null;
    if(v.drawIndex!=null)v.drawIndex=null;
    return code;
  }
  const i=Number(key.slice(1));
  if(v.drawIndex>i)v.drawIndex--;
  return v.hand.splice(i,1)[0];
}

export function toggleDrawTile(v,key){
  if(key==='draw'){
    if(!v.draw||v.hand.length>=handLimit(v.melds.length))return;
    const i=rowKeys(v).indexOf('draw');
    v.hand.splice(i,0,removeRowTile(v,'draw'));
    return;
  }
  if(!isSeparateDraw(v)){
    // When the draw is joined, change its designation without shuffling the row.
    const i=rowKeys(v).indexOf(key);
    if(v.draw)v.hand.splice(v.drawIndex??v.hand.length,0,v.draw);
    v.draw=v.hand.splice(i,1)[0];
    v.drawIndex=i===v.hand.length?null:i;
  }else{
    const i=Number(key.slice(1));
    v.draw=v.hand.splice(i,1,...(v.draw?[v.draw]:[]))[0];
    if(v.drawIndex!=null)v.drawIndex=null;
  }
}
