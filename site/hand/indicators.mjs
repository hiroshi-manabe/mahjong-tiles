// Keep the lower tile paired with its upper indicator, even when the
// lower row is hidden. A missing lower face is shown as a tile back.
export function nextUra(v){
  return v.indicators.findIndex((_,i)=>!v.ura[i]);
}

function trimUra(v){
  while(v.ura.at(-1)===null)v.ura.pop();
}

export function setUra(v,index,code){
  if(index<0||index>=v.indicators.length)return;
  while(v.ura.length<index)v.ura.push(null);
  v.ura[index]=code;
  trimUra(v);
}

export function moveIndicator(v,from,to,lowerOnly=false){
  if(from===to||from<0||to<0||from>=v.indicators.length||to>=v.indicators.length)return;
  if(!lowerOnly)v.indicators.splice(to,0,...v.indicators.splice(from,1));
  while(v.ura.length<v.indicators.length)v.ura.push(null);
  v.ura.splice(to,0,...v.ura.splice(from,1));
  trimUra(v);
}

export function removeIndicator(v,index){
  v.indicators.splice(index,1);
  v.ura.splice(index,1);
  trimUra(v);
}
