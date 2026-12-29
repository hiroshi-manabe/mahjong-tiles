'use strict';
// Save the editor inputs only. The renderer rebuilds the full-resolution image.
function makeSceneStorage({scenes,picker,colors},onFailure){
  const prefix='mahjong-tiles.scenes.v1.';
  const historyLimit=150;
  const layout=id=>scenes[id].items.map(item=>item.id).join(',');
  let warned=false;
  function read(key){
    try{return JSON.parse(localStorage.getItem(prefix+key))}
    catch{return null}
  }
  function write(key,value){
    try{localStorage.setItem(prefix+key,JSON.stringify(value));return true}
    catch{
      // Editing and exporting still work if storage is blocked or full.
      if(!warned){warned=true;onFailure()}
      return false;
    }
  }
  function startingScene(requested){
    if(Object.hasOwn(scenes,requested))return requested;
    const last=read('last');
    return typeof last==='string'&&Object.hasOwn(scenes,last)?last:'scatter';
  }
  function restore(id,state){
    const size=scenes[id].items.length;
    const position=i=>Number.isInteger(i)&&i>=0&&i<size;
    const positions=a=>Array.isArray(a)&&a.length<=size&&a.every(position);
    const valid=s=>s&&position(s.focus)&&typeof s.color==='string'&&Object.hasOwn(colors,s.color)
      &&Array.isArray(s.hand)&&s.hand.length===size
      &&s.hand.every(code=>typeof code==='string'&&Object.hasOwn(picker,code))
      &&positions(s.turned)&&positions(s.down);
    // Ignore incompatible layouts and damaged records, including redo entries.
    const saved=read(id);
    if(saved?.layout===layout(id)&&Array.isArray(saved.history)&&saved.history.length<=historyLimit
        &&Number.isInteger(saved.step)&&saved.step>=0&&saved.step<saved.history.length&&saved.history.every(valid)){
      state.history=saved.history.map(({hand,focus,turned,down,color})=>
        ({hand,focus,turned:new Set(turned),down:new Set(down),color}));
      state.step=saved.step;
      state.current=state.history[state.step].focus;
    }
    const view=read(id+'.view');
    if(view?.layout===layout(id)&&position(view.current)&&typeof view.outlined==='boolean'){
      state.current=view.current;state.outlined=view.outlined;
    }
  }
  // Arrow-key navigation should never rewrite the history of an open scene.
  function saveView(id,{current,outlined}){
    write(id+'.view',{layout:layout(id),current,outlined});
  }
  function saveEdits(id,{step,history}){
    const entries=history.map(({hand,focus,turned,down,color})=>
      ({hand,focus,turned:[...turned],down:[...down],color}));
    return write(id,{layout:layout(id),step,history:entries});
  }
  return {historyLimit,startingScene,restore,saveView,saveEdits,remember:id=>write('last',id)};
}
