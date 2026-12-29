import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {raster} from './cut.mjs';
import {red, engravedReds} from './reds.mjs';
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
  const cutGroup = engravedReds(name,group);
  assert.ok(group && flat.includes(group) && cut.includes(cutGroup), name);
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
    if (face.includes(red) && zoom===2) {
      const totals = [0,0,0];
      let count=0;
      for (let i=0; i<marks.length; i+=4) {
        if (marks[i+3]!==255 || marks[i]<=marks[i+1]) continue;
        for (let c=0;c<3;c++) totals[c]+=lit[i+c]-body[i+c];
        count++;
      }
      assert.ok(count && totals.every(delta=>Math.abs(delta/count)<2),name+' red front color '+totals.map(delta=>delta/count));
    }
  }
}
console.log('All 111 SVGs passed at 36, 120 and 240 px. Outlines match across all three folders.');

// Check both the isolated artwork and the assembled tiles, including their
// internal filter references and their projected height on the table.
const redFives = ['0m.svg','0p.svg','0s.svg'];
function checkView(path, view, dotted) {
  const svg = read(path);
  const laid = view === 'laid/';
  assert.equal(svg.includes('data-layer="side"'),laid,path);
  assert.equal(svg.includes('data-part="seam"'),laid,path);
  assert.equal(svg.includes('data-layer="polished-body"'),view!=='',path);
  assert.equal(svg.includes('data-part="reflections"'),view!=='',path);
  assert.equal((svg.match(/data-part="red-dot"/g)||[]).length, dotted ? 1 : 0,path);
  assert.doesNotMatch(svg,/NaN|undefined|Infinity|\{(code|label|art)\}|<(?:image|text|script)\b|href="(?!#)/i);
  for (const [,id] of svg.matchAll(/(?:url\(#|href="#)([\w-]+)/g))
    assert.ok(svg.includes('id="'+id+'"'),path+' #'+id);
  for (const zoom of [.3,1,2]) {
    const {width,height,pixels} = raster(svg,zoom);
    assert.equal(width,120*zoom,path);
    assert.equal(height,(laid?180:160)*zoom,path);
    if (!path.includes('faces/')) assert.ok(coverage(pixels)>90,path);
    // The blank white dragon and the back expose the resin without ink.
    // On the laid tile, turning it over also reverses the two side bands.
    const back = path.endsWith('/back.svg');
    if (view && zoom===1 && (back || path.endsWith('/5z.svg'))) {
      const sample = (y, rgb) => {
        const start = 4*(y*width+60);
        assert.ok(rgb.every((v,i)=>Math.abs(pixels[start+i]-v)<=3),path+' resin at y='+y);
      };
      sample(80,back ? [237,174,71] : [237,234,229]);
      if (laid) {
        sample(149,back ? [177,128,43] : [177,176,174]);
        sample(172,back ? [174,172,170] : [175,126,42]);
      }
    }
  }
}
for (const name of redFives) {
  const path = 'dotted/faces/'+name, svg = read(path);
  const dot = svg.match(/\n<circle data-part="red-dot"[^>]+\/>/)[0];
  assert.ok(svg.replace(dot,'')===read('faces/'+name),path+' changed the base artwork');
  const [,cx,cy,r] = dot.match(/cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/).map(Number);
  const {width,pixels} = raster(read('faces/'+name),2);
  for (let i=3;i<pixels.length;i+=4) {
    if (pixels[i]<128) continue;
    const n = (i-3)/4;
    const distance = Math.hypot((n%width+.5)/2-cx,(Math.floor(n/width)+.5)/2-cy);
    assert.ok(distance>r+4,path+' dot touches existing ink');
  }
  checkView(path,'',true);
}
for (const view of ['','upright/','laid/']) {
  if (view) checkView(view+'back.svg',view,false);
  for (const dotted of [false,true]) {
    if (!view && !dotted) continue;
    const dir = (dotted?'dotted/':'')+view;
    for (const finish of ['flat/','engraved/']) {
      const names = dotted ? redFives : ids;
      assert.deepEqual(readdirSync(new URL(dir+finish,base)).filter(s=>s.endsWith('.svg')).sort(),names);
      for (const name of names) {
        const path = dir+finish+name;
        checkView(path,view,dotted);
        const classic = (dotted?'dotted/':'')+finish+name;
        const art = read(classic).match(/<g data-layer="body">[\s\S]*?<\/g>([\s\S]*)<\/svg>/)[1];
        assert.ok(read(path).includes(art.replace(/[ \t]+$/gm,'')),path+' lost artwork or engraving');
      }
    }
  }
}
console.log('Both glossy views, backs and all 21 dotted options passed.');
for (const file of ['src/earlier-five.svg','faces/5p.svg']) {
  console.log(file,coverage(raster(read(file),10).pixels).toFixed(3)+'% ink coverage');
}

for (const [key,{points,diameter,links}] of Object.entries(plans)) {
  const folder=key==='7p-linked'?'alternate/':'';
  const [face,flat,cut]=folders.map(dir=>read(folder+dir+'/'+key+'.svg'));
  const marks=face.match(/<g data-layer="face"[\s\S]+<\/g>/)[0];
  assert.ok(flat.includes(marks) && cut.includes(engravedReds(key,marks)));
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
