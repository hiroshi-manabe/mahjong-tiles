import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

// The hosted build injects these helpers. The offline viewer keeps its embedded assets.
const web=typeof mahjongWeb==='undefined' ? null : mahjongWeb;
const text=web?.text || (s=>s);
const $=id=>document.getElementById(id);
const items=JSON.parse($('art').textContent),canvas=document.querySelector('main canvas');
web?.prepare(items);
const state={tile:0,view:'upright',ink:'engraved',finish:'engraved',light:-15,spin:false,x:0,y:0,zoom:1};
const presets={front:[0,0],angle:[-.30,-.27],tilt:[-.48919,.93240],back:[Math.PI,0]};
const loader=new GLTFLoader();
let renderer,scene,camera,key,root,current,linkURL,queued,last=0,version=0;
let [yaw,pitch]=presets.angle;
function mark(group,prop,value){
  for(const b of $(group).children)b.setAttribute('aria-pressed',String(b.dataset[prop]===value));
}
function download(id,source,filename){
  const link=$(id);
  link.href=source;
  link.download=filename;
  link.title=text('Download ')+filename;
  link.setAttribute('aria-label',link.title);
}
function share(){
  web?.select({tile:items[state.tile].id,view:state.view||'classic',ink:state.ink,finish:state.finish});
}
function artwork(){
  share();
  mark('view','view',state.view);
  mark('ink','ink',state.ink);
  const format=state.view?state.view+'/'+state.ink:state.ink;
  $('rack').classList.toggle('laid',state.view==='laid');
  items.forEach((item,i)=>{
    const active=state.tile===i;
    item.button.tabIndex=active?0:-1;
    item.button.setAttribute('aria-pressed',String(active));
    if(item.image.getAttribute('src')!==item.files[format])item.image.src=item.files[format];
  });
  const item=items[state.tile],file=item.files[format];
  $('artwork').src=file;
  $('artwork').alt=item.name+' · '+format;
  $('name').textContent=item.name;
  $('jp').textContent=item.jp;
  $('artType').textContent=$('view').querySelector('[aria-pressed=true]').textContent+' · '+(web?.ja ? $('ink').querySelector('[aria-pressed=true]').textContent : state.ink);
  download('svg',file,item.id+'-'+format.replace('/','-')+'.svg');
  download('mark',item.files.faces,item.id+'-face.svg');
}
function choose(index){
  state.tile=(index+items.length)%items.length;
  artwork();
  load();
}
function buttons(){
  items.forEach((item,i)=>{
    const button=document.createElement('button');
    button.dataset.tile=item.id;
    button.title=item.jp+' · '+item.name;
    button.setAttribute('aria-label',button.title);
    button.innerHTML='<span class="picture"><img alt="" draggable="false"></span><span class="label">'+item.name+'</span><span class="jp">'+item.jp+'</span>';
    item.button=button;
    item.image=button.querySelector('img');
    button.onclick=()=>choose(i);
    $('rack').append(button);
  });
  for(const field of ['view','ink','finish'])for(const b of $(field).children)b.onclick=()=>{
    if(state[field]===b.dataset[field])return;
    state[field]=b.dataset[field];
    if(field==='finish'){share();load()}else artwork();
  };
  $('previous').onclick=()=>choose(state.tile-1);
  $('next').onclick=()=>choose(state.tile+1);
  $('rack').onkeydown=e=>{
    const i=state.tile;
    const target={ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i<8?i^4:3,ArrowDown:i<8?i^4:7,Home:0,End:8}[e.key];
    if(target===undefined)return;
    e.preventDefault();
    choose(target);
    items[state.tile].button.focus();
  };
}

// Match the camera, resin response and light positions in the main 3D collection.
function setup(){
  renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(2,Math.max(1.5,window.devicePixelRatio||1)));
  renderer.toneMapping=T.NeutralToneMapping;
  renderer.toneMappingExposure=1.03;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  scene=new T.Scene();
  const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
  scene.environment=pmrem.fromScene(room,.015).texture;
  pmrem.dispose();room.dispose();
  scene.environmentIntensity=.54;
  camera=new T.PerspectiveCamera(18,1,12,320);
  camera.position.z=128;
  key=new T.DirectionalLight(0xfffdf8,2.2);
  key.castShadow=true;
  key.shadow.mapSize.set(1536,1536);
  Object.assign(key.shadow.camera,{near:40,far:140,left:-21,right:21,top:21,bottom:-21});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias=.022;
  key.shadow.bias=-.00009;
  const rim=new T.DirectionalLight(0xfff8ea,.86);
  rim.position.set(1,.35,-.45);
  root=new T.Group();
  root.scale.setScalar(1000);
  scene.add(key,rim,root);
}
function release(object){
  if(!object)return;
  object.removeFromParent();
  const materials=new Set(),textures=new Set(),images=new Set();
  object.traverse(child=>{
    if(!child.isMesh)return;
    child.geometry.dispose();
    materials.add(child.material);
  });
  for(const m of materials){
    for(const value of Object.values(m))if(value?.isTexture)textures.add(value);
    m.dispose();
  }
  for(const texture of textures){
    images.add(texture.image);
    texture.dispose();
  }
  for(const image of images)image?.close?.();
}
function fallback(message){
  renderer=null;state.spin=false;
  canvas.hidden=document.querySelector('.controls').hidden=document.querySelector('main footer').hidden=true;
  $('status').hidden=false;
  $('status').textContent=message;
}
async function load(){
  const token=++version,key=items[state.tile].id+'-'+state.finish;
  document.body.dataset.ready='';
  mark('finish','finish',state.finish);
  $('finishName').textContent=$('finish').querySelector('[aria-pressed=true]').textContent;
  $('glb').removeAttribute('href');
  if(linkURL)URL.revokeObjectURL(linkURL);
  const timer=web ? null : setTimeout(()=>{
    if(renderer&&token===version){$('status').textContent='Loading…';$('status').hidden=false}
  },240);
  try{
    let buffer;
    if(web){
      const url=items[state.tile].models[state.finish];
      download('glb',url,key+'.glb');
      if(renderer)buffer=await web.fetchModel(url);
    }else{
      const source=$('glb-'+key).textContent;
      const bytes=Uint8Array.fromBase64 ? Uint8Array.fromBase64(source) : Uint8Array.from(atob(source),c=>c.charCodeAt(0));
      const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      buffer=await new Response(stream).arrayBuffer();
      if(token!==version)return;
      linkURL=URL.createObjectURL(new Blob([buffer],{type:'model/gltf-binary'}));
      download('glb',linkURL,key+'.glb');
    }
    if(token!==version)return;
    if(renderer){
      const {scene:model}=await loader.parseAsync(buffer,'');
      if(token!==version){release(model);return}
      model.traverse(child=>{
        if(child.isMesh)child.castShadow=child.receiveShadow=true;
      });
      release(current);
      current=model;
      root.add(model);
      web?.ready();
      $('status').hidden=true;
      queue();
    }
    document.body.dataset.ready=key;
  }catch(error){
    if(token!==version)return;
    if(web){web.failed(load);return}
    console.error(error);
    fallback('Open in a recent browser with WebGL 2 and gzip support to preview 3D tiles.');
  }finally{clearTimeout(timer)}
}
function layout(){
  if(!renderer)return;
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
  queue();
}
function queue(){if(renderer&&!queued)queued=requestAnimationFrame(draw)}
function draw(now){
  queued=null;
  if(!renderer||!current||!canvas.clientHeight)return;
  if(state.spin){
    state.light+=Math.min(100,now-last)*.041;
    if(state.light>180)state.light-=360;
    $('light').value=Math.round(state.light);queue();
  }
  last=now;
  camera.aspect=canvas.clientWidth/canvas.clientHeight;
  camera.zoom=state.zoom*Math.min(1.13,1.18*camera.aspect);
  camera.position.set(-state.x,state.y,128);
  camera.updateProjectionMatrix();
  const a=state.light*Math.PI/180;
  key.position.set(74*Math.sin(a),74*Math.cos(a),59);
  scene.environmentRotation.z=-a-.45;
  root.rotation.set(pitch,yaw,0,'XYZ');
  renderer.render(scene,camera);
}
function zoom(z){
  state.zoom=T.MathUtils.clamp(z,.65,3.5);
  if(state.zoom<=1)state.x=state.y=0;
  $('percent').textContent=Math.round(state.zoom*100)+'%';
  queue();
}
function angle(name){
  state.x=state.y=0;
  [yaw,pitch]=presets[name];
  mark('angles','pose',name);queue();
}
function rotate(dx,dy){
  yaw+=dx;pitch+=dy;
  mark('angles','pose','');queue();
}
function spin(on){
  state.spin=on;
  $('sweep').setAttribute('aria-pressed',String(on));
  $('play').setAttribute('d',on?'M6 4h2v12H6ZM12 4h2v12h-2Z':'M6 4v12l10-6Z');
  $('sweep').title=text(on?'Pause light':'Move light');
  $('sweep').setAttribute('aria-label',$('sweep').title);
  queue();
}
function reset(){
  spin(false);$('light').value=state.light=-15;
  zoom(1);angle('angle');
}
function pan(dx,dy){
  const scale=2*camera.position.z*Math.tan(Math.PI*camera.fov/360)/(canvas.clientHeight*camera.zoom);
  state.x=T.MathUtils.clamp(state.x+dx*scale,-14,14);
  state.y=T.MathUtils.clamp(state.y+dy*scale,-17,17);
  queue();
}
function controls(){
  for(const b of $('angles').children)b.onclick=()=>angle(b.dataset.pose);
  $('light').oninput=e=>{spin(false);state.light=Number(e.target.value)};
  $('sweep').onclick=()=>spin(!state.spin);
  $('reset').onclick=reset;
  $('plus').onclick=()=>zoom(state.zoom*1.25);
  $('minus').onclick=()=>zoom(state.zoom/1.25);
  $('percent').onclick=()=>zoom(1);
  const pointers=new Map();
  function multi(){
    const [a,b]=pointers.values();
    return [(a.x+b.x)*.5,(a.y+b.y)*.5,Math.hypot(a.x-b.x,a.y-b.y)];
  }
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  };
  canvas.onpointermove=e=>{
    const pos=pointers.get(e.pointerId);
    if(!pos)return;
    const prev=pointers.size===2?multi():null,dx=e.clientX-pos.x,dy=e.clientY-pos.y;
    pos.x=e.clientX;pos.y=e.clientY;
    if(prev){
      const [x,y,r]=multi();
      if(prev[2]>2)zoom(state.zoom*r/prev[2]);
      if(state.zoom>1)pan(x-prev[0],y-prev[1]);
    }else if(e.shiftKey||e.buttons===2)pan(dx,dy);
    else rotate(dx*.012,dy*.012);
  };
  canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.ondblclick=reset;
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();zoom(state.zoom*Math.exp(-e.deltaY*(e.deltaMode===0 ? .002 : .04)));
  },{passive:false});
  canvas.onkeydown=e=>{
    const actions={ArrowLeft:()=>rotate(-.12,0),ArrowRight:()=>rotate(.12,0),ArrowDown:()=>rotate(0,.12),ArrowUp:()=>rotate(0,-.12),
      '+':()=>$('plus').click(),'=':()=>$('plus').click(),'-':()=>$('minus').click(),Home:reset};
    if(actions[e.key]){e.preventDefault();actions[e.key]()}
  };
  new ResizeObserver(layout).observe(canvas);
  layout();reset();
}

buttons();
try{setup();controls()}catch(e){fallback(web ? text('Open in a browser with WebGL 2 for the interactive preview. Both files are available above.') : 'Open in a browser with WebGL 2 to rotate the tile. The GLB download still works offline.')}
if(web){
  for(const field of ['view','ink','finish']){
    const value=web.query.get(field);
    if(value===null)continue;
    const key=field==='view'&&value==='classic'?'':value;
    if(Array.from($(field).children).some(b=>b.dataset[field]===key))state[field]=key;
  }
  state.tile=Math.max(0,items.findIndex(item=>item.id===web.query.get('tile')));
}
choose(state.tile);
