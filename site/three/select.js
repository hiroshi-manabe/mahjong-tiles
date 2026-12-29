// Keep native download links available even on browsers without WebGL.
const stage=document.querySelector('main .stage');
const modelPath=(id,finish)=>'../assets/3d/models/'+id+'-'+finish+'.glb';
function showSelection(id){
  for(const b of tiles){
    const current=b.dataset.tile===id;
    b.tabIndex=current?0:-1;
    b.setAttribute('aria-pressed',current);
  }
  const {name,jp}=tiles[codes.indexOf(id)].dataset;
  $('name').textContent=ja?(id.endsWith('-dotted')?'ポッチ付き':id):name;
  $('jp').textContent=jp.replace('（ポッチ付き）','');
  $('current').classList.toggle('red',id[0]==='0');
  $('blank').hidden=id!=='5z';
  for(const finish of finishes){
    const link=$(finish);
    link.href=modelPath(id,finish);
    link.download=id+'-'+finish+'.glb';
    link.title=ja?link.download+' を保存':'Download '+link.download;
    link.setAttribute('aria-label',link.title);
  }
}
async function readModel(url,signal){
  const response=await fetch(url,{signal});
  if(!response.ok)throw Error('HTTP '+response.status);
  return response.arrayBuffer();
}
let request;
async function select(id){
  if(!codes.includes(id))return;
  if(id===wanted&&(request||document.body.dataset.ready===id))return;
  if(id!==wanted)window.mahjongPage.select({tile:id});
  wanted=id;
  showSelection(id);
  if(!canRender){
    document.body.dataset.ready=id;
    return;
  }

  request?.abort();
  const owner=request=new AbortController();
  document.body.dataset.ready='';
  stage.setAttribute('aria-busy','true');
  status.textContent=tr('Loading models…');
  status.classList.toggle('loading',active.length>0);
  status.hidden=false;
  const timer=setTimeout(()=>owner.abort(),45000);
  try{
    // Avoid a burst of redundant downloads during rapid arrow-key navigation.
    if(active.length)await new Promise(resolve=>setTimeout(resolve,85));
    if(request!==owner)return;
    const buffers=await Promise.all(finishes.map(f=>readModel(modelPath(id,f),owner.signal)));
    if(request!==owner)return;
    const results=await Promise.allSettled(buffers.map(loadModel));
    const next=results.filter(x=>x.status==='fulfilled').map(x=>x.value);
    if(request!==owner){release(next);return}
    if(next.length!==finishes.length){
      release(next);
      throw Error('Invalid model');
    }
    root.clear();
    release(active);
    active=next;
    changeModels();
    status.hidden=true;
    document.body.dataset.ready=id;
  }catch(error){
    if(request!==owner)return;
    owner.abort();
    status.classList.remove('loading');
    const retry=document.createElement('button');
    retry.className='border';
    retry.textContent=tr('Try again');
    retry.onclick=()=>select(wanted);
    status.replaceChildren(tr('Could not load the models.'),retry);
  }finally{
    clearTimeout(timer);
    if(request===owner){
      request=null;
      stage.setAttribute('aria-busy','false');
    }
  }
}
function fallback(){
  request?.abort();
  request=null;
  canRender=false;
  state.spin=false;
  document.querySelector('main .controls').hidden=true;
  document.querySelector('main .under').hidden=true;
  stage.classList.add('fallback');
  stage.setAttribute('aria-busy','false');
  status.classList.remove('loading');
  status.textContent=tr('Use a browser with WebGL 2 to rotate the tiles. You can still download each GLB above.');
  status.hidden=false;
}
