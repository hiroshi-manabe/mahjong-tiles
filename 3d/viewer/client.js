import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const $=id=>document.getElementById(id), status=$('status');
const canvas=document.querySelector('canvas');
const presets={front:[0,0],angle:[-.30,-.27],tilt:[-.48919,.93240],back:[Math.PI,0]};
const slots=[...document.querySelectorAll('.viewport')];
const finishes=slots.map(slot=>slot.dataset.finish);
const captions=slots.map(slot=>slot.parentElement.querySelector('.stage-title p'));
const descriptions=captions.map(p=>p.textContent);
let panels=[];
const state={tile:'1z',mode:'ink',view:'front',zoom:1,angle:-15,spin:false,x:0,y:0};
let [yaw,pitch]=presets.front;
const tiles=[...document.querySelectorAll('[data-tile]')];
const codes=tiles.map(button=>button.dataset.tile);
const loader=new GLTFLoader();
let renderer,scene,camera,key,root,clay,wireBase,wireInk,frame=null,last=0;
let active=[],urls=[],canRender=false,busy=false,wanted='1z';
function mark(id,value,property){
  for(const button of $(id).children)button.setAttribute('aria-pressed',button.dataset[property]===value);
}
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
  pmrem.dispose(); room.dispose();
  camera=new T.PerspectiveCamera(18,1,12,320);
  camera.position.z=128;
  key=new T.DirectionalLight(0xfffdf8,2.6);
  key.castShadow=true;
  key.shadow.mapSize.set(1536,1536);
  Object.assign(key.shadow.camera,{near:40,far:140,left:-21,right:21,top:21,bottom:-21});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias=.022;
  key.shadow.bias=-.00009;
  const rim=new T.DirectionalLight(0xfff8ea,.86);
  rim.position.set(1,.35,-.45);
  scene.add(key,rim);
  clay=new T.MeshStandardMaterial({color:0xefe9dd,roughness:.53});
  wireBase=clay.clone();
  Object.assign(wireBase,{polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2});
  wireInk=new T.MeshBasicMaterial({color:0x17393a,wireframe:true});
  root=new T.Group();
  scene.add(root);
}
async function loadModel(buffer){
  const {scene:model}=await loader.parseAsync(buffer,'');
  // Work in millimeters so that camera and shadow precision remain stable.
  const group=new T.Group(); group.add(model); group.scale.setScalar(1000);
  const center=new T.Box3().setFromObject(group).getCenter(new T.Vector3());
  group.position.copy(center).negate();
  const parts=[];
  let triangles=0;
  group.traverse(child=>{
    if(child.isMesh) {
      child.castShadow=child.receiveShadow=true;
      const geom=child.geometry;
      triangles+=(geom.index?.count ?? geom.getAttribute('position').count)/3;
      // Share the original geometry so the lines match the downloaded mesh.
      const edges=new T.Mesh(geom,wireInk);
      edges.visible=false;
      edges.renderOrder=1;
      parts.push({mesh:child,original:child.material,edges});
    }
  });
  for(const part of parts)part.mesh.add(part.edges);
  return {group,parts,triangles};
}
function release(models){
  // Materials may share the same texture and image. Free each one once.
  const materials=new Set(),textures=new Set(),images=new Set();
  for(const {parts} of models)for(const {mesh,original} of parts){
    mesh.geometry.dispose();
    materials.add(original);
  }
  for(const material of materials){
    for(const value of Object.values(material))if(value?.isTexture)textures.add(value);
    material.dispose();
  }
  for(const tex of textures){
    images.add(tex.image);
    tex.dispose();
  }
  for(const image of images)image?.close?.();
}
async function unpack(id){
  const encoded=$('model-'+id).textContent;
  const bytes=Uint8Array.fromBase64 ? Uint8Array.fromBase64(encoded) : fromBase64(encoded);
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}
function fromBase64(text){
  const raw=atob(text),result=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)result[i]=raw.charCodeAt(i);
  return result;
}
function downloads(buffers){
  for(const url of urls)URL.revokeObjectURL(url);
  urls=buffers.map((buffer,i)=>{
    const url=URL.createObjectURL(new Blob([buffer],{type:'model/gltf-binary'}));
    const link=$(finishes[i]);
    link.href=url;
    link.download=state.tile+'-'+finishes[i]+'.glb';
    link.title='Download '+link.download;
    link.setAttribute('aria-label',link.title);
    return url;
  });
}
function fallback(message){
  canRender=false;
  if(root){root.clear();release(active);active=[];}
  captions.forEach((p,i)=>p.textContent=descriptions[i]);
  state.spin=false;
  document.querySelector('.controls').hidden=true;
  document.querySelector('.under').hidden=true;
  document.querySelector('.stage').classList.add('fallback');
  status.classList.remove('loading');
  status.textContent=message;
  status.hidden=false;
}
async function select(code){
  wanted=code;
  for(const t of tiles){
    const current=t.dataset.tile===wanted;
    t.tabIndex=current?0:-1;
    t.setAttribute('aria-pressed',current);
  }
  const selected=tiles[codes.indexOf(code)].dataset;
  $('name').textContent=selected.name;
  $('jp').textContent=selected.jp;
  $('current').classList.toggle('red',code[0]==='0');
  $('blank').hidden=code!=='5z';
  // Coalesce rapid navigation. Never keep more than the current group and
  // one pending group. Do not replace the scene with a stale request.
  if(busy||document.body.dataset.ready===wanted)return;
  busy=true;
  document.body.dataset.ready='';
  document.querySelector('.stage').setAttribute('aria-busy','true');
  // Prevent a keyboard activation from downloading the previous tile.
  for(const name of finishes)$(name).removeAttribute('href');
  const timer=setTimeout(()=>{
    if(canRender){status.hidden=false;status.classList.toggle('loading',active.length>0)}
  },220);
  try{
    while(true){
      const tile=wanted;
      const buffers=await Promise.all(finishes.map(f=>unpack(tile+'-'+f)));
      if(tile!==wanted)continue;
      if(canRender){
        const result=await Promise.allSettled(buffers.map(loadModel));
        const next=result.filter(x=>x.status==='fulfilled').map(x=>x.value);
        if(tile!==wanted){release(next);continue}
        if(next.length!==finishes.length){
          release(next);
          fallback('The preview is unavailable. Download the four models above to view them locally.');
        }else{
          root.clear();
          release(active);
          active=next;
          changeModels();
          status.hidden=true;
        }
      }
      state.tile=tile;
      downloads(buffers);
      document.body.dataset.ready=tile;
      return;
    }
  }catch(error){
    console.error(error);
    fallback('Could not unpack the models. Open this file in a current browser with gzip decompression.');
  }finally{
    clearTimeout(timer);
    busy=false;
    document.querySelector('.stage').setAttribute('aria-busy','false');
  }
}
function changeModels(){
  if(!active.length)return;
  root.clear();
  const wire=state.mode==='wire';
  active.forEach(({group,parts,triangles},i)=>{
    root.add(group);
    for(const {mesh,original,edges} of parts) {
      mesh.material=wire?wireBase:state.mode==='ink'?original:clay;
      edges.visible=wire;
    }
    captions[i].textContent=wire?triangles.toLocaleString('en-US')+' tris':descriptions[i];
  });
  mark('surface',state.mode,'mode');
  queue();
}
function layout(){
  // Each empty viewport is sized by the CSS grid. Snap its bounds to CSS
  // pixels, then convert from DOM coordinates to WebGL's bottom-left origin.
  const base=canvas.getBoundingClientRect();
  panels=slots.map(slot=>{
    const rect=slot.getBoundingClientRect();
    return [Math.round(rect.left-base.left),Math.round(base.bottom-rect.bottom),
            Math.round(rect.width),Math.round(rect.height)];
  });
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
  queue();
}
function queue(){
  if(frame===null)frame=requestAnimationFrame(draw);
}
function draw(now){
  frame=null;
  if(!canRender||!active.length||!panels.length)return;
  if(state.spin) {
    state.angle+=Math.min(100,now-last)*.041;
    if(state.angle>180)state.angle-=360;
    $('light').value=Math.round(state.angle);
    queue();
  }
  last=now;
  const [, ,w,h]=panels[0];
  if(!h||!w)return;
  camera.aspect=w/h;
  camera.zoom=state.zoom*Math.min(1.13,1.21*camera.aspect);
  camera.position.set(-state.x,state.y,128);
  camera.updateProjectionMatrix();
  const a=state.angle*Math.PI/180;
  const isClay=state.mode==='clay';
  key.position.set(74*Math.sin(a),74*Math.cos(a),isClay?33:59);
  key.intensity=isClay?3.45:2.2;
  scene.environmentIntensity=isClay ? .30 : .54;
  scene.environmentRotation.z=-a-.45;
  root.rotation.set(pitch,yaw,0,'XYZ');
  renderer.setScissorTest(true);
  // Draw each model in exactly the same camera and light set-up.
  for(let i=0;i<panels.length;i++){
    root.children.forEach((model,index)=>model.visible=index===i);
    renderer.setViewport(...panels[i]);
    renderer.setScissor(...panels[i]);
    renderer.render(scene,camera);
  }
  renderer.setScissorTest(false);
}
function setZoom(z){
  state.zoom=T.MathUtils.clamp(z,.65,3.5);
  if(state.zoom<=1)state.x=state.y=0;
  $('percent').textContent=Math.round(state.zoom*100)+'%';
  queue();
}
function angle(name){
  state.view=name;
  state.x=state.y=0;
  [yaw,pitch]=presets[name];
  mark('angles',name,'view');
  queue();
}
function setSpin(on){
  state.spin=on;
  $('sweep').setAttribute('aria-pressed',String(on));
  $('sweep').title=on?'Pause light':'Move light';
  $('sweep').setAttribute('aria-label',$('sweep').title);
  queue();
}
function reset(){
  state.mode='ink';
  setSpin(false);
  $('light').value=state.angle=-15;
  setZoom(1); angle('front'); changeModels();
}
function rotate(dx,dy){
  yaw+=dx;pitch+=dy;
  state.view='';
  mark('angles','','view');
  queue();
}
function pan(dx,dy){
  const scale=2*camera.position.z*Math.tan(Math.PI*camera.fov/360)/(panels[0][3]*camera.zoom);
  state.x=T.MathUtils.clamp(state.x+dx*scale,-14,14);
  state.y=T.MathUtils.clamp(state.y+dy*scale,-17,17);
  queue();
}
function controls(){
  for(const b of $('angles').children)b.onclick=()=>angle(b.dataset.view);
  for(const b of $('surface').children)b.onclick=()=>{state.mode=b.dataset.mode;changeModels()};
  $('light').oninput=e=>{setSpin(false);state.angle=Number(e.target.value)};
  $('sweep').onclick=()=>setSpin(!state.spin);
  $('reset').onclick=reset;
  $('plus').onclick=()=>setZoom(state.zoom*1.25);
  $('minus').onclick=()=>setZoom(state.zoom/1.25);
  const pointers=new Map();
  function multi(){
    const [a,b]=[...pointers.values()];
    return [(a.x+b.x)*.5,(a.y+b.y)*.5,Math.hypot(a.x-b.x,a.y-b.y)];
  }
  canvas.addEventListener('pointerdown',e=>{
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  });
  canvas.addEventListener('pointermove',e=>{
    const pos=pointers.get(e.pointerId);
    if(!pos)return;
    const prev=pointers.size===2?multi():null, dx=e.clientX-pos.x,dy=e.clientY-pos.y;
    pos.x=e.clientX;pos.y=e.clientY;
    if(prev){
      const [x,y,r]=multi();
      if(prev[2]>2)setZoom(state.zoom*r/prev[2]);
      if(state.zoom>1)pan(x-prev[0],y-prev[1]);
    }else if(e.shiftKey||e.buttons===2)pan(dx,dy);
    else rotate(dx*.012,dy*.012);
  });
  canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.ondblclick=reset;
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    setZoom(state.zoom*Math.exp(-e.deltaY*(e.deltaMode===0 ? .002 : .04)));
  },{passive:false});
  canvas.onkeydown=e=>{
    const actions={ArrowLeft:()=>rotate(-.12,0),ArrowRight:()=>rotate(.12,0),ArrowDown:()=>rotate(0,.12),ArrowUp:()=>rotate(0,-.12),
      '+':()=>$('plus').click(),'=':()=>$('plus').click(),'-':()=>$('minus').click(),Home:reset};
    if(actions[e.key]){e.preventDefault();actions[e.key]();}
  };
  const observer=new ResizeObserver(layout);
  observer.observe(canvas);
  observer.observe(slots[0]);
  layout();
}
function tileControls(){
  const small=matchMedia('(max-width:899px)');
  const picker=$('tiles'),choose=$('choose');
  const rows=[...picker.querySelectorAll('.row')].map(row=>[...row.querySelectorAll('[data-tile]')]);
  const index=()=>codes.indexOf(wanted);
  const step=delta=>codes[(index()+delta+codes.length)%codes.length];
  function menu(open,focus=false){
    choose.setAttribute('aria-expanded',open);
    picker.classList.toggle('open',open);
    if(focus)(open?tiles[index()]:choose).focus({preventScroll:true});
    if(open)tiles[index()].scrollIntoView({block:'nearest'});
  }
  choose.onclick=()=>menu(!picker.classList.contains('open'),true);
  $('previous').onclick=()=>select(step(-1));
  $('next').onclick=()=>select(step(1));
  for(const b of tiles)b.onclick=()=>{
    select(b.dataset.tile);
    if(small.matches)menu(false,true);
  };
  picker.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
    e.preventDefault();
    const active=tiles[index()];
    const row=rows.findIndex(r=>r.includes(active)),col=rows[row].indexOf(active);
    const vertical=delta=>{
      const target=rows[(row+delta+rows.length)%rows.length];
      return target[Math.min(col,target.length-1)].dataset.tile;
    };
    const next={ArrowLeft:step(-1),ArrowRight:step(1),ArrowUp:vertical(-1),ArrowDown:vertical(1),Home:codes[0],End:codes.at(-1)};
    select(next[e.key]);
    tiles[index()].focus();
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&picker.classList.contains('open'))menu(false,true);
  });
  document.addEventListener('pointerdown',e=>{
    if(!picker.contains(e.target)&&!choose.contains(e.target))menu(false);
  });
  document.addEventListener('focusin',e=>{
    if(!picker.contains(e.target)&&!choose.contains(e.target))menu(false);
  });
  small.addEventListener('change',()=>menu(false));
}
tileControls();
try{
  setup();
  mark('angles',state.view,'view');
  mark('surface',state.mode,'mode');
  canRender=true;
  controls();
}catch(error){
  fallback('Open this file in a browser with WebGL 2, or use the links above to download the models.');
}
select(wanted);
