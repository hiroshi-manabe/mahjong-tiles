'use strict';
// Keep the original and reversed poses upright. Paint each face on the pose
// that shows it, then composite the turned-over tiles before scene rotation.
function makeRenderer(assets, canvas) {
  const view=canvas.getContext('2d',{alpha:false});
  const scratch=document.createElement('canvas');
  const ctx=scratch.getContext('2d',{willReadFrequently:true});
  const table=assets.uv;
  const textures=new Map();
  async function read(url){
    const pic=new Image();
    pic.src=url;
    await pic.decode();
    return pic;
  }
  let textureData;
  function loadAtlas(){
    // Allow a fresh request when the visitor retries after a connection error.
    return textureData ??= read(assets.atlas).then(pic=>{
      scratch.width=pic.width;scratch.height=pic.height;ctx.drawImage(pic,0,0);
    }).catch(error=>{textureData=null;throw error});
  }
  const light=[236,234,232].map(v=>Float32Array.from({length:256},(_,x)=>Math.min(1,(x/v)**1.69)));
  const transfer=Float32Array.from({length:4097},(_,i)=>(i/4096)**(1/1.69));
  function tex(key){
    if(textures.has(key))return textures.get(key);
    const [x,y]=table[key], data=ctx.getImageData(x,y,480,640).data;
    // Keep a compact, gamma-corrected 8-bit ink transmission map.
    for(let j=0;j<data.length;j+=4){
      data[j]=255*light[0][data[j]];
      data[j+1]=255*light[1][data[j+1]];
      data[j+2]=255*light[2][data[j+2]];
    }
    textures.set(key,data);return data;
  }
  // Deterministic disk samples for the lens aperture, plus pixel antialiasing.
  function kernel(n){
    const t=new Float32Array(n*4);
    for(let k=0;k<n;k++){
      const radius=Math.sqrt((k+.5)/n), angle=k*2.3999632;
      t[4*k]=Math.cos(angle)*radius;t[4*k+1]=Math.sin(angle)*radius;
      t[4*k+2]=(k*.54487766+.5)%1+(k*.414213562+.5)%1-1;
      t[4*k+3]=(k*.75487766+.5)%1+(k*.236067977+.5)%1-1;
    }
    return t;
  }
  // The angled discard rows reflect more of the fill light than the pile.
  // Fit the contrast to the original render for each lighting direction.
  const contrast={self:.88,right:.84,opposite:.84,left:.84,near:.92,loose:.95};
  const near=kernel(60), middle=kernel(116), far=kernel(272);
  // Two renders of the same resin under identical lights separate the
  // colored diffuse response from the reflections that survive on charcoal.
  // Work in linear light and keep the exact source bytes for yellow.
  const linear=Float32Array.from({length:256},(_,n)=>{
    const x=n/255;
    return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
  });
  const srgb=Uint8ClampedArray.from({length:4097},(_,n)=>{
    const x=n/4096;
    return 255*(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055);
  });
  const encode=x=>srgb[Math.max(0,Math.min(4096,Math.round(x*4096)))];
  const gold=assets.colors.yellow.rgb.map(v=>linear[v]);
  const dark=assets.colors.black.rgb.map(v=>linear[v]);
  function coating(dst,reference){
    // The alpha mask excludes the ivory, ink, felt and accessories. Retain
    // just the affected pixels, including the original visible side bands.
    let count=0;
    for(let i=3;i<reference.length;i+=4)if(reference[i])count++;
    const offsets=new Uint32Array(count);
    const samples=new Uint8Array(count*6);
    for(let i=0,n=0;i<reference.length;i+=4){
      if(!reference[i+3])continue;
      offsets[n]=i;
      for(let c=0;c<3;c++){
        samples[n*6+c]=dst[i+c];
        samples[n*6+c+3]=reference[i+c];
      }
      n++;
    }
    return color=>{
      const [r,g,b]=assets.colors[color].rgb.map((v,c)=>linear[v]-dark[c]);
      for(let n=0,j=0;n<count;n++,j+=6){
        const i=offsets[n];
        if(color==='yellow'){
          dst[i]=samples[j];dst[i+1]=samples[j+1];dst[i+2]=samples[j+2];
          continue;
        }
        const kr=linear[samples[j+3]],kg=linear[samples[j+4]],kb=linear[samples[j+5]];
        // Yellow has little blue light to measure. Estimate illumination
        // from the two stronger channels, including at defocused edges.
        const red=Math.max(0,(linear[samples[j]]-kr)/(gold[0]-dark[0]));
        const green=Math.max(0,(linear[samples[j+1]]-kg)/(gold[1]-dark[1]));
        dst[i]=encode(kr+r*red);
        dst[i+1]=encode(kg+g*green);
        dst[i+2]=encode(kb+b*(.35*red+.65*green));
      }
    };
  }
  let paintOriginal,paintReverse;
  let frame,src,blank,map,reverse,bodies,composite,previous,meta,epoch=0;
  async function setup(m){
    const generation=++epoch;
    const [bg,empty,ids,other,shells,resin]=await Promise.all([
      read(m.base),read(m.clean),read(m.map),read(m.backs),read(m.bodies),read(m.resin),loadAtlas()
    ]);
    if(generation!==epoch)return false;
    if(resin.width!==m.width||resin.height!==2*m.height)throw new Error('Mismatched resin image');
    // This second canvas keeps the shared texture atlas intact.
    const tmp=document.createElement('canvas');tmp.width=m.width;tmp.height=m.height;
    const c=tmp.getContext('2d',{willReadFrequently:true});
    c.globalCompositeOperation='copy';
    const fetchPixels=(img,y=0)=>{
      c.drawImage(img,0,y,m.width,m.height,0,0,m.width,m.height);
      return c.getImageData(0,0,m.width,m.height).data;
    };
    src=fetchPixels(bg);blank=fetchPixels(empty);
    reverse=fetchPixels(other);bodies=fetchPixels(shells);composite=null;
    const markers=fetchPixels(ids);
    map=new Uint8Array(m.width*m.height);
    // Initially concealed tiles have an unmarked face in the reverse render.
    // Keep an untouched copy for later replacements and White Dragons.
    const concealed=new Uint8Array(256);
    for(const slot of m.items)if(slot.down)concealed[slot.id]=1;
    const cleanPixels=new Uint32Array(blank.buffer), otherPixels=new Uint32Array(reverse.buffer);
    for(let j=0;j<map.length;j++){
      map[j]=markers[j*4];
      if(concealed[map[j]])cleanPixels[j]=otherPixels[j];
    }
    meta=m;canvas.width=m.width;canvas.height=m.height;
    frame=new ImageData(src.slice(),m.width,m.height);
    paintOriginal=coating(frame.data,fetchPixels(resin));
    paintReverse=coating(reverse,fetchPixels(resin,m.height));
    tmp.width=tmp.height=1;
    previous={hand:m.items.map(item=>item.code),turned:new Set(),down:m.initialDown,upsideDown:false,color:'yellow'};
    view.putImageData(frame,0,0);
    return true;
  }
  function stamp(slot,code,turned) {
    // The blank White Dragon has no markings to turn.
    const original=!slot.down && code===slot.code && (!turned || code==='5z');
    const ink=original || code==='5z'?null:tex(code);
    const [x0,y0,w,h]=slot.rect, x1=x0+w,y1=y0+h;
    // In the orthographic artwork the whole image is in focus.
    const strength=meta.blur===0?1:(contrast[slot.group] ?? 1);
    const aa=meta.blur===0?1.1:1.45;
    const H=slot.H, dst=slot.down?reverse:frame.data, W=meta.width, blur=meta.blur, focus=meta.focus;
    for(let y=y0;y<y1;y++){
      const Y=y+.5;
      for(let x=x0,j=y*W+x0;x<x1;x++,j++){
        if(map[j]!==slot.id)continue;
        const i=j*4;
        if(!ink){
          const from=original?src:blank;
          dst[i]=from[i];dst[i+1]=from[i+1];dst[i+2]=from[i+2];continue;
        }
        const X=x+.5, z=H[6]*X+H[7]*Y+H[8];
        // Perspective projection in the local frame of the selected tile.
        const u=(H[0]*X+H[1]*Y+H[2])/z, v=(H[3]*X+H[4]*Y+H[5])/z;
        const ux=480*(H[0]-u*H[6])/z,uy=480*(H[1]-u*H[7])/z;
        const vx=640*(H[3]-v*H[6])/z,vy=640*(H[4]-v*H[7])/z;
        const rad=Math.abs(1-focus*z)*blur, samples=rad<1.5?near:rad<4?middle:far;
        let red=0,green=0,blue=0;
        for(let k=0;k<samples.length;k+=4){
          const dx=samples[k]*rad+samples[k+2]*aa,dy=samples[k+1]*rad+samples[k+3]*aa;
          const tx=(480*u+dx*ux+dy*uy)|0,ty=(640*v+dx*vx+dy*vy)|0;
          if(tx<0||tx>=480||ty<0||ty>=640){red+=255;green+=255;blue+=255;continue}
          // Turn the artwork in the tile's own coordinates. This preserves
          // perspective, illumination and the mask of any overlapping tile.
          const t=(turned ? (639-ty)*480+(479-tx) : ty*480+tx)*4;
          red+=ink[t];green+=ink[t+1];blue+=ink[t+2];
        }
        const scale=16384/(255*samples.length);
        dst[i]=(1-strength*(1-transfer[Math.round(red*scale)]))*blank[i];
        dst[i+1]=(1-strength*(1-transfer[Math.round(green*scale)]))*blank[i+1];
        dst[i+2]=(1-strength*(1-transfer[Math.round(blue*scale)]))*blank[i+2];
      }
    }
  }
  function withFlips(down){
    const flipped=new Uint8Array(256);
    let any=false;
    for(const [i,slot] of meta.items.entries()){
      if(down.has(i)===!!slot.down)continue;
      flipped[slot.id]=1;any=true;
    }
    if(!any)return frame;
    composite??=new ImageData(meta.width,meta.height);
    const dst=composite.data;
    dst.set(frame.data);
    // Red and green identify the two visible tile bodies at each pixel.
    // Blue is the second body's share along blurred or antialiased edges.
    // The reverse pass includes the sides, so the colored band moves too.
    for(let j=0;j<bodies.length;j+=4){
      const first=flipped[bodies[j]], weight=bodies[j+2];
      const mix=first*(255-weight)+flipped[bodies[j+1]]*weight;
      if(!mix)continue;
      if(mix===255){
        dst[j]=reverse[j];dst[j+1]=reverse[j+1];dst[j+2]=reverse[j+2];
      }else{
        for(let c=j;c<j+3;c++)dst[c]+=(reverse[c]-dst[c])*mix/255;
      }
    }
    return composite;
  }
  function render(snapshot){
    const {hand,turned,down,upsideDown,color}=snapshot;
    let changed=previous.upsideDown!==upsideDown || previous.down!==down;
    if(previous.color!==color){
      paintOriginal(color);paintReverse(color);changed=true;
    }
    for(let i=0;i<hand.length;i++){
      const slot=meta.items[i];
      // A neighbor can sample this layer at a blurred edge. Restore the
      // unpainted surface when hiding a tile that originally showed its back.
      if(slot.down && down.has(i)){
        if(!previous.down.has(i))stamp(slot,'5z',false);
        continue;
      }
      const reveal=slot.down && previous.down.has(i);
      if(!reveal && previous.hand[i]===hand[i] && previous.turned.has(i)===turned.has(i))continue;
      stamp(slot,hand[i],turned.has(i));changed=true;
    }
    previous=snapshot;
    if(!changed)return;
    // Keep the working pixels unrotated. The output canvas is shared by the
    // preview, PNG download and clipboard, including when the scene is turned.
    view.putImageData(withFlips(down),0,0);
    if(upsideDown){
      view.save();
      view.setTransform(-1,0,0,-1,canvas.width,canvas.height);
      view.drawImage(canvas,0,0);
      view.restore();
    }
  }
  return {setup,render};
}
