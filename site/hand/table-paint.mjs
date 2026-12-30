import {photoWidth,photoHeight,tablePoint} from './table-layout.mjs';

// A small depth-buffered renderer for the fixed camera. Only the room,
// cloth and controls are baked into the WebP. Tile surfaces are projected
// here so edits and exports work equally on devices without WebGL.
const photoTextures=new WeakMap();
function photoTexture(image){
  if(!photoTextures.has(image)){
    const c=document.createElement('canvas');
    c.width=180;c.height=240;
    const g=c.getContext('2d');
    g.drawImage(image,0,0,c.width,c.height);
    photoTextures.set(image,g.getImageData(0,0,c.width,c.height).data);
  }
  return photoTextures.get(image);
}

// Rounded body with separate shoulders and a 4.66 mm colored cap.
// Each ring stores its vertices and outward normals in local coordinates.
function photoMesh(stick=false){
  const vertices=[],triangles=[];
  const w=stick?33:10.5,h=stick?3.5:14,d=stick?1.5:8,corner=stick?2.1:2.35;
  const steps=5,n=4*(steps+1);
  function ring(inset,z,phi,cap){
    const first=vertices.length;
    for(let q=0;q<4;q++)for(let i=0;i<=steps;i++){
      const angle=(q+i/steps)*Math.PI/2;
      const x=Math.cos(angle),y=Math.sin(angle);
      const u=(q===1||q===2?-1:1)*(w-corner)+x*(corner-inset);
      const v=(q>=2?-1:1)*(h-corner)+y*(corner-inset);
      vertices.push({u,v,z,nx:x*Math.cos(phi),ny:y*Math.cos(phi),nz:Math.sin(phi),
        tx:.5+u/(2*w),ty:.5-v/(2*h)});
    }
    if(first)for(let i=0;i<n;i++){
      const a=first+i,b=first+(i+1)%n;
      triangles.push([a-n,b-n,a,cap],[b-n,b,a,cap]);
    }
  }
  function face(first,cap,bottom){
    const mid=vertices.length;
    vertices.push({u:0,v:0,z:bottom?-d:d,nx:0,ny:0,nz:bottom?-1:1,tx:.5,ty:.5});
    for(let i=0;i<n;i++){
      const a=first+i,b=first+(i+1)%n;
      triangles.push([mid,bottom?b:a,bottom?a:b,cap,true]);
    }
  }
  const r=stick?.87:1.57;
  for(let j=0;j<=4;j++){
    const phi=(j-4)*Math.PI/8;
    ring(r*(1-Math.cos(phi)),-d+r*(1+Math.sin(phi)),phi,!stick);
  }
  if(!stick)ring(0,-3.34,0,true);
  for(let j=0;j<=4;j++){
    const phi=j*Math.PI/8;
    ring(r*(1-Math.cos(phi)),d-r*(1-Math.sin(phi)),phi,false);
  }
  face(vertices.length-n,false,false);
  face(0,!stick,true);
  return {vertices,triangles};
}

const tileSurface=photoMesh(),stickSurface=photoMesh(true);
const samples=2,cellW=288,cellH=250;
function photoProject(b,cache){
  const stick=b.code==='stick',mesh=stick?stickSurface:tileSurface;
  const flip=b.down?-1:1;
  const ink=b.down||stick||!/^\d/.test(b.code)?null:photoTexture(cache[b.code]);
  const dim=b.tsumogiri?.69:1;
  const shade=1-.00013*b.x-.000068*b.y;
  const reflection=7+29*Math.exp(-(((b.x+27)/102)**2+((b.y-110)/93)**2));
  const vertices=mesh.vertices.map(v=>{
    const p=tablePoint(b,v.u*flip,v.v,v.z*flip);
    const ux=v.nx*flip,uy=b.standing?-v.nz:v.ny;
    const x=ux*b.c-uy*b.s,y=ux*b.s+uy*b.c,z=b.standing?v.ny:v.nz*flip;
    // Skylight, a broad window to the left and two ceiling highlights.
    const height=b.standing?v.v+14:v.z*flip+(stick?1.5:8);
    const edge=.78+.22*Math.min(1,height/1.5);
    const ambient=b.standing?.91+.09*height/28:.93+.07*height/16;
    const light=(.756+.22*z-.073*x-.052*y)*shade*edge*ambient*dim;
    const shine=44*Math.pow(Math.max(0,-.45*x-.54*y+.71*z),28)
      +43*Math.pow(Math.max(0,.28*x-.325*y+.903*z),40)
      +17*Math.pow(Math.max(0,-.19*x-.85*y+.49*z),36)
      +Math.max(0,z)**10*(b.down?4:reflection);
    return {x:p.x*samples,y:p.y*samples,z:1/p.depth,u:v.tx,v:v.ty,l:light,s:shine*dim};
  });
  return {vertices,triangles:mesh.triangles,ink,stick,called:b.called};
}

// Fill one triangle with interpolated lighting and perspective-correct ink.
// Sampling coordinates are in the double-resolution scratch surface.
function photoTriangle(A,B,C,cap,face,item,target){
  const bx=B.x-A.x,by=B.y-A.y,cx=C.x-A.x,cy=C.y-A.y;
  const area=bx*cy-cx*by;
  if(area>-.0001)return;
  const {x0,y0,w,h,pixels,depth,back}=target;
  const left=Math.max(x0,Math.ceil(Math.min(A.x,B.x,C.x)-.5));
  const right=Math.min(x0+w-1,Math.floor(Math.max(A.x,B.x,C.x)-.5));
  const top=Math.max(y0,Math.ceil(Math.min(A.y,B.y,C.y)-.5));
  const bottom=Math.min(y0+h-1,Math.floor(Math.max(A.y,B.y,C.y)-.5));
  if(right<left||top>bottom)return;
  const du=cy/area,dv=-by/area;
  const ink=face&&!cap&&item.ink;
  const paint=ink||face&&item.stick;
  const base=cap?back:[250,251,248];
  for(let y=top;y<=bottom;y++){
    let u=((left+.5-A.x)*cy-(y+.5-A.y)*cx)/area;
    let v=((y+.5-A.y)*bx-(left+.5-A.x)*by)/area;
    let k=(y-y0)*w+left-x0;
    for(let x=left;x<=right;x++,k++,u+=du,v+=dv){
      if(u<-.000001||v<-.000001||u+v>1.000001)continue;
      const a=1-u-v,z=a*A.z+u*B.z+v*C.z;
      if(z<=depth[k])continue;
      depth[k]=z;
      let l=a*A.l+u*B.l+v*C.l;
      const spec=a*A.s+u*B.s+v*C.s;
      let r=base[0],g=base[1],b=base[2];
      if(cap)l*=1.035;
      if(paint){
        const tx=(a*A.u*A.z+u*B.u*B.z+v*C.u*C.z)/z;
        const ty=(a*A.v*A.z+u*B.v*B.z+v*C.v*C.z)/z;
        if(ink){
          // Bilinear sampling keeps the thinner markings legible on the far river.
          const u=tx*180-.5,v=ty*240-.5,x0=u|0,y0=v|0;
          const i=4*(x0+180*y0),j=i+720;
          const dx=u-x0,dy=v-y0;
          const m=(1-dx)*(1-dy),n=dx*(1-dy),o=(1-dx)*dy,q=dx*dy;
          r=(ink[i]*m+ink[i+4]*n+ink[j]*o+ink[j+4]*q)*1.033+4;
          g=(ink[i+1]*m+ink[i+5]*n+ink[j+1]*o+ink[j+5]*q)*1.05+4;
          b=(ink[i+2]*m+ink[i+6]*n+ink[j+2]*o+ink[j+6]*q)*1.062+4;
          if(item.called&&((x+y)%21)<4)l*=.52;
        }else if(((tx-.5)*66)**2+((ty-.5)*7)**2<2.7){
          r=189;g=22;b=27;
        }
      }
      const p=k*4;
      pixels[p]=r*l+spec;pixels[p+1]=g*l+spec;pixels[p+2]=b*l+spec;pixels[p+3]=255;
    }
  }
}

function photoShadows(ctx,pieces){
  // Composite all footprints together to avoid dark bands at tile joins.
  const path=new Path2D();
  for(const b of pieces){
    if(b.level||b.code==='stick')continue;
    const h=b.standing?8:14;
    for(const [i,[x,y]] of [[-10,-h],[10,-h],[10,h],[-10,h]].entries()){
      const p=tablePoint(b,x,b.standing?-14:y,b.standing?y:-8);
      if(i)path.lineTo(p.x,p.y);else path.moveTo(p.x,p.y);
    }
    path.closePath();
  }
  ctx.save();
  ctx.fillStyle='#072220';
  ctx.translate(-photoWidth,0);
  for(const [offset,blur,color] of [[26,58,'#041719aa'],[6,16,'#041618b6'],[1,4,'#031215ab']]){
    ctx.shadowColor=color;ctx.shadowBlur=blur;
    ctx.shadowOffsetX=photoWidth+offset;ctx.shadowOffsetY=-offset*.36;
    ctx.fill(path);
  }
  ctx.restore();
}

// Render in small cells to bound the working memory even on mobile Safari.
// A single 2× full-table canvas would exceed that browser's pixel limit.
let photoBuffer;
export function releasePhotoBuffer(){
  if(photoBuffer)photoBuffer.c.width=0;
  photoBuffer=null;
}
function photoCell(){
  const c=document.createElement('canvas');
  c.width=photoWidth;c.height=photoHeight;
  const w=cellW*samples,h=cellH*samples;
  const g=c.getContext('2d'),image=g.createImageData(c.width,c.height);
  return {w,h,c,g,image,depth:new Float32Array(w*h),pixels:new Uint8ClampedArray(4*w*h),keys:[]};
}
function photoBounds(b){
  const stick=b.code==='stick',w=stick?33:10.5,h=stick?3.5:14,d=stick?1.5:8;
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(const x of [-w,w])for(const y of [-h,h])for(const z of [-d,d]){
    const p=tablePoint(b,x,y,z);
    x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);
    y0=Math.min(y0,p.y);y1=Math.max(y1,p.y);
  }
  return {b,x0,y0,x1,y1,key:JSON.stringify(b)};
}
// Average each 2×2 block in premultiplied color. Empty samples are black
// with zero alpha. Only commit the complete layer to the canvas once.
function resolvePhotoCell(buf,x,y){
  const src=buf.pixels,out=buf.image.data;
  for(let j=0;j<cellH;j++){
    let k=4*((y+j)*photoWidth+x),a=j*8*buf.w,b=a+4*buf.w;
    for(let i=0;i<cellW;i++,a+=8,b+=8,k+=4){
      const n=(src[a+3]+src[a+7]+src[b+3]+src[b+7])/255;
      out[k+3]=n*63.75;
      if(!n)continue;
      out[k]=(src[a]+src[a+4]+src[b]+src[b+4])/n;
      out[k+1]=(src[a+1]+src[a+5]+src[b+1]+src[b+5])/n;
      out[k+2]=(src[a+2]+src[a+6]+src[b+2]+src[b+6])/n;
    }
  }
}
export function paintTable(canvas,layout,cache,palette,t){
  canvas.width=layout.w;canvas.height=layout.h;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(cache.cloth,0,0,layout.w,layout.h);
  photoShadows(ctx,layout.pieces);
  const buf=photoBuffer??=photoCell();
  buf.back=palette[layout.back].slice(1).match(/../g).map(n=>parseInt(n,16));
  const items=layout.pieces.map(photoBounds);
  let index=0,dirty=false;
  for(let y=0;y<photoHeight;y+=cellH)for(let x=0;x<photoWidth;x+=cellW){
    const group=items.filter(b=>b.x1>x&&b.x0<x+cellW&&b.y1>y&&b.y0<y+cellH);
    const key=group.map(p=>p.key).join('|');
    const old=buf.keys[index];
    buf.keys[index++]=key;
    if(key===(old||''))continue;
    dirty=true;
    buf.x0=x*samples;buf.y0=y*samples;
    buf.pixels.fill(0);buf.depth.fill(0);
    for(const entry of group){
      const item=entry.projected??=photoProject(entry.b,cache);
      const v=item.vertices;
      for(const [a,b,c,cap,face] of item.triangles)
        photoTriangle(v[a],v[b],v[c],cap,face,item,buf);
    }
    resolvePhotoCell(buf,x,y);
  }
  if(dirty)buf.g.putImageData(buf.image,0,0);
  ctx.drawImage(buf.c,0,0);
  for(const tag of layout.tags){
    const text=t(tag.key);
    ctx.font='bold 23px "Helvetica Neue", Arial, "Hiragino Sans", sans-serif';
    const width=ctx.measureText(text).width+24;
    ctx.fillStyle='#092f2bd9';ctx.beginPath();ctx.roundRect(tag.x-width/2,tag.y-17,width,34,7);ctx.fill();
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffe3b6';ctx.fillText(text,tag.x,tag.y);
  }
}
