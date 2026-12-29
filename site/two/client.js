(()=>{
const root=document.getElementById('sheet');
const ja=document.documentElement.lang==='ja';
const t=(en,jp)=>ja?jp:en;
const $=selector=>root.querySelector(selector);
const titles=/*TILES*/;
const ranks=['Red five','One','Two','Three','Four','Five','Six','Seven','Eight','Nine'];
const suits={m:'characters',p:'circles',s:'bamboo'};
const honors=['','East','South','West','North','White Dragon','Green Dragon','Red Dragon'];
function english(id){
  if(id==='back')return 'Tile back';
  const [n,s]=id;
  return s==='z'?honors[n]:ranks[n]+' of '+suits[s];
}
titles.back='裏面';
if(ja){
  document.title='麻雀牌の2Dビューアー';
  for(const el of root.querySelectorAll('[data-ja]'))el.textContent=el.dataset.ja;
  for(const el of root.querySelectorAll('[data-label]'))el.setAttribute('aria-label',el.dataset.label);
}
for(const a of root.querySelectorAll('a[download]')){
  a.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 4v12m-5-5 5 5 5-5M4 17v3h16v-3"/></svg>');
}
const dots=$('#dots'), linked=$('#linked');
let view='upright', finish='engraved', selected='5p';
const buttons=new Map();
const rows=['m','p','s','z'].map(s=>Object.keys(titles).filter(id=>id[1]===s));
rows[3].push('back');
for(const keys of rows){
  const row=document.createElement('div');
  row.className='line';
  for(const id of keys){
    const b=document.createElement('button');
    b.dataset.tile=id;
    b.append(new Image());
    b.onclick=()=>select(id);
    row.append(b);
    buttons.set(id,b);
  }
  $('#rack').append(row);
}
function prefix(id){
  if(dots.checked&&id.startsWith('0'))return 'dotted/';
  if(id==='7p'&&linked.checked&&view==='classic')return 'alternate/';
  return '';
}
function pathFor(id,kind){
  if(id==='back')return view+'/back';
  const group=prefix(id);
  const angle=view==='classic'||kind==='faces'?'':view+'/';
  return group+angle+kind+'/'+id+(group==='alternate/'?'-linked':'');
}
function download(a,path,label){
  a.href='../assets/'+path+'.svg';
  a.download=path.replaceAll('/','-')+'.svg';
  a.setAttribute('aria-label',t('Save '+label+' SVG',label+'のSVGを保存'));
}
function select(id){
  selected=id;
  window.mahjongPage.select({
    tile:id,view,ink:finish,dots:dots.checked?'1':null,linked:linked.checked?'1':null
  });
  for(const [key,b] of buttons){
    b.setAttribute('aria-pressed',key===id);
    b.tabIndex=key===id?0:-1;
  }
  const back=id==='back';
  const label=t(english(id),titles[id]);
  $('#kanji').textContent=titles[id];
  $('#name').textContent=ja?'':english(id);
  $('#code').textContent=id;
  $('#alternate').hidden=!(view==='classic'&&id==='7p');
  $('#engraved').hidden=back;
  $('#face').hidden=back;
  $('#backnote').hidden=!back;
  $('#flat figcaption').textContent=back?t('Tile back','裏面'):t('Flat','彫りなし');
  for(const f of ['flat','engraved']){
    if(back&&f==='engraved')continue;
    const fig=$('#'+f);
    const name=back?label:label+' · '+fig.querySelector('figcaption').textContent;
    const a=fig.querySelector('a'),img=fig.querySelector('img');
    download(a,pathFor(id,f),name);
    img.alt=name;
    if(img.src!==a.href)img.src=a.href;
  }
  if(!back)download($('#face'),pathFor(id,'faces'),label+t(' transparent','の図柄'));
}
function refresh(){
  root.dataset.view=view;
  for(const b of root.querySelectorAll('button[data-view]'))b.setAttribute('aria-pressed',b.dataset.view===view);
  for(const b of root.querySelectorAll('[data-finish]'))b.setAttribute('aria-pressed',b.dataset.finish===finish);
  $('#size').textContent='SVG · 120 × '+(view==='laid'?180:160);
  for(const [id,b] of buttons){
    b.hidden=id==='back'&&view==='classic';
    if(b.hidden)continue;
    const img=b.firstChild;
    const url='thumb/'+pathFor(id,finish).replaceAll('/','-')+'.png';
    if(img.getAttribute('src')!==url)img.src=url;
    const alt=prefix(id)==='dotted/'?t(' with dot','（ポッチ付き）'):'';
    img.alt=t(english(id),titles[id])+alt;
    b.title=img.alt+' · '+id;
  }
  select(buttons.get(selected).hidden?'5p':selected);
}
function move(dx,dy=0){
  let next;
  if(dy){
    const i=rows.findIndex(r=>r.includes(selected)),j=rows[i].indexOf(selected);
    const row=rows[(i+dy+rows.length)%rows.length].filter(id=>!buttons.get(id).hidden);
    next=row[Math.min(j,row.length-1)];
  }else{
    const all=[...buttons.keys()].filter(id=>!buttons.get(id).hidden);
    next=all[(all.indexOf(selected)+dx+all.length)%all.length];
  }
  select(next);
  if($('#rack').contains(document.activeElement))buttons.get(next).focus();
}
for(const b of root.querySelectorAll('button[data-view]'))b.onclick=()=>{view=b.dataset.view;refresh()};
for(const b of root.querySelectorAll('[data-finish]'))b.onclick=()=>{finish=b.dataset.finish;refresh()};
dots.onchange=()=>{
  if(dots.checked)selected='0'+(suits[selected[1]]?selected[1]:'p');
  refresh();
};
linked.onchange=()=>refresh();
$('#prev').onclick=()=>move(-1);
$('#next').onclick=()=>move(1);
document.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.defaultPrevented)return;
  if(e.target!==document.body&&!root.contains(e.target))return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();
    move(e.key==='ArrowRight'?1:-1);
  }else if($('#rack').contains(e.target)&&['ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault();
    move(0,e.key==='ArrowDown'?1:-1);
  }
});
const params=window.mahjongPage.query;
if(buttons.has(params.get('tile')))selected=params.get('tile');
if(['classic','upright','laid'].includes(params.get('view')))view=params.get('view');
if(params.get('ink')==='flat')finish='flat';
dots.checked=params.get('dots')==='1';
linked.checked=params.get('linked')==='1';
refresh();
})();
