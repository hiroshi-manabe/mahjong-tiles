import {red, redShadow} from './reds.mjs';
import {Resvg} from '@resvg/resvg-js';
import {contours} from 'd3-contour';
import simplify from 'simplify-js';

const zoom = 8, w = zoom*120, h = zoom*160, area = w*h;
export const raster = (source, scale) => new Resvg(source, {
  fitTo:{mode:'zoom',value:scale}, font:{loadSystemFonts:false}
}).render();

// Compute the Euclidean distance to the closest unpainted point, using
// the lower envelope of parabolas across each row and then each column.
function distance(d) {
  const p=new Int32Array(h), f=new Float32Array(h), edges=new Float32Array(h+1);
  function scan(start,step,n) {
    for(let x=0;x<n;x++) f[x]=d[start+x*step];
    let k=0;
    p[0]=0; edges[0]=-Infinity; edges[1]=Infinity;
    for(let x=1;x<n;x++){
      let s;
      while(true){
        const i=p[k];
        s=((f[x]-f[i])/(x-i)+x+i)*.5;
        if(s>edges[k]) break;
        k--;
      }
      p[++k]=x; edges[k]=s; edges[k+1]=Infinity;
    }
    k=0;
    for(let x=0;x<n;x++){
      while(edges[k+1]<x) k++;
      d[start+x*step]=f[p[k]]+(x-p[k])**2;
    }
  }
  for(let y=0;y<h;y++) scan(y*w,1,w);
  for(let x=0;x<w;x++) scan(x,w,h);
}

// Round the bottom of the V-groove. A narrow pen stroke gets a shallower cut.
function soften(a,r) {
  const tmp=new Float32Array(area);
  for(let i=0;i<area;i++) {
    if(a[i]===0) continue;
    let v=0;
    for(let j=-r;j<=r;j++) v+=a[i+j];
    tmp[i]=v/(r*2+1);
  }
  for(let i=0;i<area;i++) {
    if(tmp[i]===0) continue;
    let v=0;
    for(let j=-r;j<=r;j++) v+=tmp[i+j*w];
    a[i]=v/(r*2+1);
  }
}

// Only the reflection and shade layers are approximated with contours.
// The original curves below them stay fully editable, even at crossings.
function bands(field, thresholds, color, opacity) {
  const paths=[];
  const getContours = contours().size([w,h]);
  let last=0;
  for(const t of thresholds){
    const sub=[];
    for(const polygon of getContours.contour(field,t).coordinates){
      for(const line of polygon) {
        if(line.length<6) continue;
        const pts=simplify(line.map(([x,y])=>({x,y})),0.65,true);
        if(pts.length<=3) continue;
        pts.pop();
        sub.push('M'+pts.map(({x,y})=>Math.round(x*10)+' '+Math.round(y*10)).join(' ')+'Z');
      }
    }
    if(!sub.length) continue;
    const a=opacity*t;
    paths.push('<path opacity="'+((a-last)/(1-last)).toFixed(3)+'" d="'+sub.join('')+'"/>');
    last=a;
  }
  return '<g fill="'+color+'" fill-rule="evenodd" transform="scale('+1/(10*zoom)+')">'+paths.join('\n')+'</g>';
}

export function engrave(marks, {lettering=false, pinzu=false}={}) {
  if(!marks.trim()) return '';
  const src='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160">'+marks+'</svg>';
  const pixels=raster(src,zoom).pixels;
  const depth=new Float32Array(area), dark=new Float32Array(area), gloss=new Float32Array(area);
  for(let i=0;i<area;i++){
    const a=pixels[4*i+3]/255;
    depth[i]=a>=1 ? 1e6 : a*a;
  }
  distance(depth);
  for(let i=0;i<area;i++) depth[i]=Math.max(0,Math.sqrt(depth[i])-.42);
  if(lettering) shadeLettering(depth,dark,gloss);
  else shadeSymbols(depth,dark,gloss);

  // Give only red grooves the warm shadow of 中. Split the shadow field
  // after computing it so the contour, gloss and neighboring inks stay put.
  const layers=[];
  const shadow=(field,color)=>bands(field,lettering ? [.14,.32,.52,.72,.91] : [.16,.38,.60,.84],
    color, lettering ? .86 : pinzu ? .78 : .59);
  if(marks.includes(red)) {
    const warm=new Float32Array(area);
    let other=false;
    for(let i=0;i<area;i++) {
      if(!dark[i]) continue;
      // In this palette red is the only ink with R > G.
      if(pixels[4*i]>pixels[4*i+1]) {
        warm[i]=dark[i];
        dark[i]=0;
      } else other=true;
    }
    if(other) layers.push(shadow(dark,'#030610'));
    layers.push(shadow(warm,redShadow));
  } else layers.push(shadow(dark,'#030610'));
  layers.push(bands(gloss,lettering ? [.065,.12,.19,.275,.38,.52,.68,.84,.96] : [.065,.12,.22,.34,.47,.63,.8,.95],
    '#F8FDFF', lettering ? .9 : pinzu ? .81 : .87));
  const shade=layers.join('\n');
  return '<g data-layer="engraving">\n'+shade+'\n</g>';
}

function shadeSymbols(depth,dark,gloss) {
  soften(depth,2); soften(depth,3); soften(depth,2);
  for(let i=0;i<area;i++) {
    if(!depth[i]) continue;
    const x=(depth[i+2]-depth[i-2])/4, y=(depth[i+2*w]-depth[i-2*w])/4;
    // The normals point inwards. Under a high left key light, the lower
    // and right walls catch the light. A soft strip reflects along the floor.
    const d=depth[i]/zoom;
    const fade=Math.min(1,d*4);
    const key=-.81*x-.586*y;
    const spec=Math.exp(-6*((x+.34)**2 + (y+.23)**2));
    const gleam=Math.exp(-12*((x+.59)**2 + (y+.21)**2));
    const edge=Math.max(0,1-d/.82);
    const floor=Math.exp(-4.2*(x*x+y*y));
    dark[i]=Math.min(1, .52-.37*key+.32*edge)*fade;
    gloss[i]=Math.min(1, Math.max(0, .090*key+.56*spec+.60*gleam+.45*floor) * Math.min(1,.57+d*.32))*fade;
  }
}

// Brush strokes vary from fine tips to broad turns. Sample the groove at
// two scales so a wide reflection can fall inside the thicker strokes
// while the narrower profile keeps the edges and fine lines distinct.
function shadeLettering(depth,dark,gloss) {
  const wide=depth.slice();
  soften(depth,3); soften(depth,4); soften(depth,3);
  soften(wide,8); soften(wide,10); soften(wide,8);
  const clamp=x=>Math.max(0,Math.min(1,x));
  for(let i=0;i<area;i++) {
    if(!depth[i]) continue;
    const d=depth[i]/zoom, fade=clamp(4*d);
    const x=(depth[i+2]-depth[i-2])/4, y=(depth[i+2*w]-depth[i-2*w])/4;
    const u=(wide[i+2]-wide[i-2])/4, v=(wide[i+2*w]-wide[i-2*w])/4;
    const side=-.73*x-.68*y, wallLight=Math.max(0,-.69*u-.72*v);
    const strong=clamp((d-.6)/2.55);
    const edge=Math.max(0,1-d/.82);
    const strip=Math.exp(-7*((x+.115)**2+(y+.16)**2));
    const floor=Math.exp(-5.2*(x*x+y*y));
    const pool=Math.exp(-6.1*((u+.25)**2+(v+.83)**2));
    dark[i]=clamp(.56-.74*side+.28*edge)*fade;
    gloss[i]=clamp((.15+.74*strong)*pool + (.09+.25*strong)*wallLight +
      .14*strip + .05*floor)*fade;
  }
}
