tileControls();
const requested=new URLSearchParams(location.search).get('tile');
if(codes.includes(requested))wanted=requested;
try{
  if(!window.WebGL2RenderingContext || !canvas.getContext('webgl2',{alpha:true,antialias:true})){
    fallback();
  }else{
    setup();
    mark('angles',state.view,'view');
    mark('surface',state.mode,'mode');
    controls();
    canRender=true;
    canvas.addEventListener('webglcontextlost',fallback);
  }
}catch(error){fallback()}
select(wanted);
