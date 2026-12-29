'use strict';
// v1 assigns a byte to each physical tile, in ascending slot ID order.
// Keep these tables stable even if the gallery or picker is rearranged.
function makeSceneLinks(scenes){
  const layouts=['scatter','river','win','background','headline','frame','foreground',
    'dora','riichi','portrait','overlay','vertical','dragons','winds','reds','dice','sticks','puzzle','pairs','orphans','chips'];
  const colors=['yellow','blue','green','sky','black'];
  const codes=[
    ...['m','p','s'].flatMap(s=>Array.from('1234567890',n=>n+s)),
    ...Array.from('1234567',n=>n+'z'),'0m-dotted','0p-dotted','0s-dotted'
  ];
  const order=id=>scenes[id].items.map((_,i)=>i).sort((a,b)=>scenes[id].items[a].id-scenes[id].items[b].id);
  function encode(id,{hand,turned,down,color}){
    const header=(layouts.indexOf(id)<<3)|colors.indexOf(color);
    const tiles=order(id).map(i=>codes.indexOf(hand[i])|(turned.has(i)?64:0)|(down.has(i)?128:0));
    return '#v1='+btoa(String.fromCharCode(header,...tiles)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  }
  function decode(id,hash){
    if(!layouts.includes(id)||!/^#v1=[A-Za-z0-9_-]{1,100}$/.test(hash))return null;
    const positions=order(id);
    let data;
    try{data=atob(hash.slice(4).replaceAll('-','+').replaceAll('_','/'))}catch{return null}
    const header=data.charCodeAt(0),color=colors[header&7];
    if(data.length!==positions.length+1||layouts[header>>3]!==id||!color)return null;
    const hand=[],turned=new Set(),down=new Set();
    for(const [n,i] of positions.entries()){
      const value=data.charCodeAt(n+1);
      hand[i]=codes[value&63];
      if(!hand[i])return null;
      if(value&64)turned.add(i);
      if(value&128)down.add(i);
    }
    const result={hand,turned,down,color};
    return encode(id,result)===hash?result:null;
  }
  function url(id,snapshot,image=false){
    // Start from a clean URL. Language, selection and history stay private.
    const link=new URL(location.pathname,location.href);
    link.searchParams.set('scene',id);
    if(image)link.searchParams.set('view','image');
    link.hash=encode(id,snapshot);
    return link.href;
  }
  return {encode,decode,url};
}
