import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

// The hosted build injects these helpers. The offline viewer keeps its embedded assets.
const web=typeof mahjongWeb==='undefined' ? null : mahjongWeb;
const text=web?.text || (s=>s);
const $=id=>document.getElementById(id);
const groups=JSON.parse($('art').textContent);
web?.prepare(groups);
const all=groups.flatMap(row=>row.items);
const rack=$('rack'),canvas=document.querySelector('main canvas'),stage=document.querySelector('.stage');
const preset={front:[0,0],angle:[-.33,-.41],back:[Math.PI,0]};
const state={active:null,view:'angle',mode:'color',zoom:1,angle:32,spin:false,x:0,y:0};
const loader=new GLTFLoader();
let roomMap,stickMap;
let renderer,scene,camera,key,root,clay,wireBase,wireInk,frame=null,last=0;
let [yaw,pitch]=preset.angle;
let model,modelId,objectURL,size,scale,canRender=false,request=0;

function setup(){
  renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(2,Math.max(1.5,window.devicePixelRatio||1)));
  renderer.toneMapping=T.NeutralToneMapping;
  renderer.toneMappingExposure=1.03;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  scene=new T.Scene();
  const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
  roomMap=pmrem.fromScene(room,.015).texture;
  // Strip lights show the gentle curvature across the width of each stick.
  // Keep the same room for the other objects and the matte clay view.
  function strip(x,y,z,height){
    const card=new T.Mesh(new T.PlaneGeometry(1.2,height),new T.MeshBasicMaterial({
      color:new T.Color(14,14,14),side:T.DoubleSide
    }));
    card.position.set(x,y,z).setLength(1.6);
    card.lookAt(0,0,0);
    room.add(card);
  }
  strip(-.54,.747,.39,.095);
  strip(0,.126,.992,.13);
  stickMap=pmrem.fromScene(room,.009).texture;
  pmrem.dispose(); room.dispose();
  camera=new T.OrthographicCamera(-40,40,40,-40,1,240);
  camera.position.z=120;
  key=new T.DirectionalLight(0xfffdf8,2.6);
  key.castShadow=true;
  key.shadow.mapSize.set(1536,1536);
  Object.assign(key.shadow.camera,{near:25,far:155,left:-35,right:35,top:35,bottom:-35});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias=.014;
  key.shadow.bias=-.00006;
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
function unpack(id){
  const encoded=$('model-'+id).textContent;
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(encoded);
  const raw=atob(encoded),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return bytes;
}
function download(id,name,source){
  const link=$(id);
  link.href=source;link.download=name+'.'+id;
  link.title=text('Download ')+link.download;
  link.setAttribute('aria-label',link.title);
}
function fallback(){
  canRender=false;
  $('notice').hidden=false;
  $('notice').textContent=text('Open in a browser with WebGL 2 for the interactive preview. Both files are available above.');
  document.querySelector('.toolbar').hidden=true;
  $('help').hidden=$('hint').hidden=canvas.hidden=true;
  state.spin=false;
}
function mark(id,value,prop){
  for(const b of $(id).children)b.setAttribute('aria-pressed',b.dataset[prop]===value);
}
// Map each chosen SVG to the matching physical side, keeping the die's
// side faces upright relative to its one-pip face.
function orient(){
  if(!model)return;
  const rotations={
    '-1':[[0,0,-1],[0,1,0]],2:[[-1,0,0],[0,0,1]],3:[[0,-1,0],[0,0,1]],
    4:[[0,1,0],[0,0,1]],5:[[1,0,0],[0,0,1]],6:[[0,0,-1],[0,1,0]]
  };
  const [forward,up]=rotations[state.active.side]||[[0,0,1],[0,1,0]];
  const z=new T.Vector3(...forward),y=new T.Vector3(...up);
  const basis=new T.Matrix4().makeBasis(y.clone().cross(z),y,z);
  model.group.quaternion.setFromRotationMatrix(basis.transpose());
}
function surface(mode){
  state.mode=mode;
  const wire=mode==='wire';
  if(model)for(const {mesh,original,edges} of model.parts){
    mesh.material=wire?wireBase:mode==='color'?original:clay;
    edges.visible=wire;
  }
  $('hint').textContent=wire&&model?model.triangles.toLocaleString('en-US')+text(' triangles'):text('Drag to rotate');
  mark('material',mode,'material');
  queue();
}
async function select(item,retry=false){
  if(!item||(!retry&&item===state.active))return;
  const token=++request;
  const prior=state.active;
  state.active=item;
  web?.select({item:item.svg});
  for(const row of groups)for(const entry of row.items){
    entry.button.setAttribute('aria-pressed',entry===item);
    entry.button.tabIndex=entry===item?0:-1;
  }
  $('title').textContent=item.title;
  $('jp').textContent=item.jp;
  $('picture').src=item.src;
  $('picture').alt=item.title;
  download('svg',item.svg,item.src);
  size=item.size||$('model-'+item.model).dataset.size.split(' ').map(Number);
  $('dimensions').textContent=size.join(' × ')+' mm';
  $('format').textContent=' · '+item.model+'.glb';
  stage.classList.toggle('sticks',item.model.startsWith('stick-'));
  let bytes;
  if(web){
    web.cancel();
    download('glb',item.model,item.modelURL);
  }else if(!prior||item.model!==prior.model){
    if(objectURL)URL.revokeObjectURL(objectURL);
    bytes=unpack(item.model);
    objectURL=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));
    download('glb',item.model,objectURL);
  }
  if(item.model.split('-')[0]!==prior?.model.split('-')[0])setZoom(1);
  if(state.view==='back'&&(item.model===prior?.model||item.side!==0))angle('front');
  layout();
  if(canRender&&modelId!==item.model){
    document.body.dataset.ready='';
    try{
      const buffer=web ? await web.fetchModel(item.modelURL) : (bytes||unpack(item.model)).buffer;
      if(token!==request)return;
      const next=await loadModel(buffer);
      if(token!==request){release([next]);return}
      if(model)release([model]);
      model=next;modelId=item.model;
      root.clear();root.add(model.group);
    }catch(e){
      if(token!==request)return;
      if(web){web.failed(()=>select(item,true));return}
      console.error(e);fallback();
    }
  }
  if(canRender)web?.ready();
  orient();surface(state.mode);
  document.body.dataset.ready=item.svg;
}
function layout(){
  if(!size)return;
  const rect=$('picture').parentElement.getBoundingClientRect();
  const w=rect.width,h=rect.height;
  const top=h<270?42:68;
  const height=h-top-8;
  const die=state.active.model==='die';
  scale=Math.min(w*(die ? .53 : .805)/size[0],height*(die ? .55 : .79)/size[1]);
  const x=(w-size[0]*scale)/2, y=(h-size[1]*scale)/2;
  $('picture').style.padding=[y+(top-8)/2,x,y-(top-8)/2,x].map(n=>n+'px').join(' ');
  if(!canRender||!w||!h)return;
  renderer.setSize(Math.round(w),Math.round(h),false);
  queue();
}
function queue(){
  if(canRender&&frame===null)frame=requestAnimationFrame(draw);
}
function draw(now){
  frame=null;
  if(!canRender||!model||!scale)return;
  if(state.spin){
    state.angle+=Math.min(100,now-last)*.041;
    if(state.angle>180)state.angle-=360;
    $('light').value=Math.round(state.angle);
    queue();
  }
  last=now;
  const rect=canvas.getBoundingClientRect();
  const f=scale*state.zoom;
  const w=rect.width/2/f,h=rect.height/2/f;
  if(!w||!h)return;
  Object.assign(camera,{left:-w,right:w,top:h,bottom:-h});
  camera.position.set(-state.x,state.y+((rect.height<270?42:68)-8)/2/f,120);
  camera.updateProjectionMatrix();
  const a=state.angle*Math.PI/180;
  const isClay=state.mode==='clay';
  key.position.set(74*Math.sin(a),74*Math.cos(a),isClay?36:59);
  const stick=state.mode==='color'&&state.active.model.startsWith('stick-');
  key.intensity=isClay ? 3.45 : stick ? 1.82 : 2.2;
  scene.environment=stick?stickMap:roomMap;
  scene.environmentIntensity=isClay ? .30 : stick ? .34 : .54;
  if(stick)scene.environmentRotation.set(a-32*Math.PI/180,0,0);
  else scene.environmentRotation.set(0,0,-a-.45);
  root.rotation.set(pitch,yaw,0,'XYZ');
  renderer.render(scene,camera);
}
function setZoom(z){
  state.zoom=T.MathUtils.clamp(z,.5,4);
  if(state.zoom<=1)state.x=state.y=0;
  $('zoom').textContent=Math.round(state.zoom*100)+'%';
  queue();
}
function angle(name){
  state.view=name;
  state.x=state.y=0;
  [yaw,pitch]=preset[name];
  mark('views',name,'view');
  queue();
}
function setSpin(on){
  state.spin=on;
  $('sweep').setAttribute('aria-pressed',String(on));
  $('play').setAttribute('d',on?'M7 4v12M13 4v12':'M5 3v14l11-7Z');
  $('sweep').title=text(on?'Pause light':'Move light');
  $('sweep').setAttribute('aria-label',$('sweep').title);
  queue();
}
function reset(){
  setSpin(false);
  $('light').value=state.angle=32;
  setZoom(1);angle('angle');surface('color');
}
function rotate(dx,dy){
  yaw+=dx;pitch+=dy;
  state.view='';
  mark('views','','view');
  queue();
}
function pan(dx,dy){
  const clamp=T.MathUtils.clamp,lim=Math.max(...size)/2;
  state.x=clamp(state.x+dx/scale/state.zoom,-lim,lim);
  state.y=clamp(state.y+dy/scale/state.zoom,-lim,lim);
  queue();
}
function controls(){
  for(const b of $('views').children)b.onclick=()=>angle(b.dataset.view);
  for(const b of $('material').children)b.onclick=()=>surface(b.dataset.material);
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
}
function picker(){
  const small=matchMedia('(max-width:820px)');
  const prevNext=delta=>all[(all.indexOf(state.active)+delta+all.length)%all.length];
  function menu(open,focus=false){
    $('choose').setAttribute('aria-expanded',open);
    rack.classList.toggle('open',open);
    if(focus)(open?state.active.button:$('choose')).focus({preventScroll:true});
    if(open)state.active.button.scrollIntoView({block:'nearest'});
  }
  for(const group of groups){
    const section=document.createElement('div');
    section.className='family';section.id=group.id;
    section.setAttribute('role','group');section.setAttribute('aria-label',group.name);
    const name=document.createElement('span');name.textContent=group.name;
    const row=document.createElement('div');row.className='row';
    for(const item of group.items){
      const b=document.createElement('button');item.button=b;
      b.type='button';b.dataset.item=item.svg;
      b.title=item.jp+' · '+item.title;
      b.setAttribute('aria-label',b.title);
      const img=document.createElement('img');
      img.alt='';img.draggable=false;img.src=item.src;b.append(img);
      if(item.svg.startsWith('stick-'))b.append(item.short);
      row.append(b);
      b.onclick=()=>{select(item);if(small.matches)menu(false,true)};
    }
    section.append(name,row);rack.append(section);
  }
  $('choose').onclick=()=>menu(!rack.classList.contains('open'),true);
  $('previous').onclick=()=>select(prevNext(-1));
  $('next').onclick=()=>select(prevNext(1));
  rack.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
    e.preventDefault();
    const item=state.active,row=groups.findIndex(g=>g.items.includes(item));
    const col=groups[row].items.indexOf(item);
    function vertical(delta){
      const g=groups[(row+delta+groups.length)%groups.length];
      const paired=g.items.find(i=>i.short===item.short);
      return paired||g.items[Math.min(g.items.length-1,col)];
    }
    select({ArrowLeft:prevNext(-1),ArrowRight:prevNext(1),ArrowUp:vertical(-1),ArrowDown:vertical(1),Home:all[0],End:all.at(-1)}[e.key]);
    state.active.button.focus();
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&rack.classList.contains('open'))menu(false,true);
  });
  for(const event of ['pointerdown','focusin'])document.addEventListener(event,e=>{
    if(!rack.contains(e.target)&&!$('choose').contains(e.target))menu(false);
  });
  small.addEventListener('change',()=>menu(false));
}
picker();
try{setup();controls();canRender=true;reset()}catch(e){fallback()}
new ResizeObserver(layout).observe($('picture').parentElement);
select((web&&all.find(x=>x.svg===web.query.get('item')))||all.find(x=>x.svg==='dealer-east'));
