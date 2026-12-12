import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {raster} from './cut.mjs';
import {plans} from './joined.mjs';

const base = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, base),'utf8');
const ids = ['m','p','s','z'].flatMap(suit =>
  Array.from(suit==='z' ? '1234567' : '1234567890', rank => rank + suit + '.svg')
).sort();
const folders = ['faces','flat','engraved'];
for (const dir of folders) {
  const actual = readdirSync(new URL(dir+'/', base)).filter(file=>file.endsWith('.svg')).sort();
  assert.deepEqual(actual,ids,dir);
}
function coverage(pixels) {
  let alpha = 0;
  for (let i=3; i<pixels.length; i+=4) alpha+=pixels[i];
  return 100*alpha/(255*pixels.length/4);
}

for (const name of ids) {
  const [face,flat,cut] = folders.map(dir => read(dir+'/'+name));
  const blank = name==='5z.svg';
  const group = face.match(/<g data-layer="face"[\s\S]+<\/g>/)?.[0];
  assert.ok(group && flat.includes(group) && cut.includes(group), name);
  assert.equal(flat===cut,blank,name);
  for (const svg of [face,flat,cut]) {
    assert.doesNotMatch(svg,/NaN|undefined|Infinity|<(?:image|text|script)\b|href="(?!#)/i);
  }
  for (const zoom of [.3,1,2]) {
    const [marks,body,lit] = [face,flat,cut].map(svg=>{
      const result=raster(svg,zoom);
      assert.equal(result.width,120*zoom,name);
      assert.equal(result.height,160*zoom,name);
      return Buffer.from(result.pixels);
    });
    assert.equal(coverage(marks)===0,blank,name);
    assert.ok(coverage(body)>90 && coverage(lit)>90,name);
    assert.equal(body.equals(lit),blank,name);
  }
}
console.log('All 111 SVGs passed at 36, 120 and 240 px. Outlines match across all three folders.');
for (const file of ['src/earlier-five.svg','faces/5p.svg']) {
  console.log(file,coverage(raster(read(file),10).pixels).toFixed(3)+'% ink coverage');
}

for (const [key,{points,diameter,links}] of Object.entries(plans)) {
  const folder=key==='7p-linked'?'alternate/':'';
  const [face,flat,cut]=folders.map(dir=>read(folder+dir+'/'+key+'.svg'));
  const marks=face.match(/<g data-layer="face"[\s\S]+<\/g>/)[0];
  assert.ok(flat.includes(marks) && cut.includes(marks));
  for (const svg of [face,flat,cut]){
    assert.doesNotMatch(svg,/NaN|undefined|Infinity|<(?:image|text|script)\b|href="(?!#)/i);
    for (const [,id] of svg.matchAll(/(?:url\(#|href="#)([\w-]+)/g))assert.ok(svg.includes('id="'+id+'"'),id);
  }
  const {pixels,width}=raster(face,8);
  const ink=(x,y)=>pixels[4*(Math.floor(y*8)*width+Math.floor(x*8))+3]>128;
  for(const [i,[x,y]] of points.entries()){
    for(let n=0;n<360;n++){
      const a=n/180*Math.PI, r=diameter*.382;
      assert.ok(!ink(x+r*Math.cos(a),y+r*Math.sin(a)),key+' white ring '+i);
    }
    for(const [j,[u,v]] of points.entries()){
      if(j<=i || Math.hypot(x-u,y-v)>1.4*diameter) continue;
      const joint=String(i+1)+(j+1);
      assert.equal(ink((x+u)/2,(y+v)/2), links.split(' ').includes(joint),key+' joint '+joint);
    }
  }
  if(key.startsWith('7')) assert.ok(!ink(60,109.25));
  if(key==='6p') assert.ok(!ink(60,106));
  console.log(key,'passed shape, join, opening, and SVG reference checks');
}
for(const [id,older] of [['8p','68'],['9p','79']]) {
  for(const dir of folders) {
    const approved='comparison-'+older+'/'+dir+'/'+id+'.svg';
    if(existsSync(new URL(approved,base))) assert.equal(read(dir+'/'+id+'.svg'),read(approved),approved);
  }
}
