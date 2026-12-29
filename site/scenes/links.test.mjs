import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import {catalog,editable,featured} from './catalog.mjs';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const layouts=Object.fromEntries(editable.map(({key})=>
  [key,JSON.parse(read('data/'+key+'-positions.json'))]));
const location=new URL('https://example.org/mahjong-tiles/scenes/?lang=ja&scene=river#old');
// Exercise the same script that build.mjs inlines in the browser.
const makeLinks=runInNewContext(read('links.js')+'\nmakeSceneLinks',{atob,btoa,location,URL});
const links=makeLinks(layouts);

test('the Big Three Dragons links in both READMEs keep their meaning',()=>{
  const snapshot={hand:'2m 3m 4m 5p 5z 5z 5z 6z 6z 6z 7z 7z 7z 5p'.split(' '),
    turned:new Set(),down:new Set(),color:'blue'};
  const hash='#v1=EQECAw4iIiIjIyMkJCQO';
  const base=location.origin+location.pathname+'?scene=win';
  assert.equal(links.url('win',snapshot),base+hash);
  assert.equal(links.url('win',snapshot,true),base+'&view=image'+hash);
  assert.deepEqual(Array.from(links.decode('win',hash).hand),snapshot.hand);
  for(const invalid of [hash.slice(0,-1),hash+'x',hash.replace('v1','v2'),hash.replace('EQEC','ET8C')]){
    assert.equal(links.decode('win',invalid),null);
  }
  assert.equal(links.decode('foreground',hash),null);
});

test('physical slots keep their faces and flags when the tray order changes',()=>{
  const codes=Object.keys(JSON.parse(read('../../3d/manifest.json')).tiles);
  for(const [key,{items}] of Object.entries(layouts)){
    const reversed=makeLinks({[key]:{items:items.slice().reverse()}});
    for(const color of ['yellow','blue','green','sky','black']){
      for(let n=0;n<codes.length;n++){
        const hand=items.map((_,i)=>codes[(i+n)%codes.length]);
        const flags=bit=>new Set(items.flatMap((_,i)=>(i+n)&bit?[i]:[]));
        const turned=flags(1),down=flags(2);
        const hash=links.encode(key,{hand,turned,down,color});
        const restored=reversed.decode(key,hash);
        assert.equal(restored.color,color);
        for(const [i,code] of hand.entries()){
          const j=hand.length-1-i;
          assert.equal(restored.hand[j],code);
          assert.equal(restored.turned.has(j),turned.has(i));
          assert.equal(restored.down.has(j),down.has(i));
        }
      }
    }
  }
});

test('all gallery downloads and featured editor links have matching assets',()=>{
  assert.equal(new Set(catalog.map(s=>s.key)).size,catalog.length);
  assert.ok(featured.every(item=>editable.includes(item)));
  for(const {key,size,alpha,count,start} of catalog){
    const png=readFileSync(new URL('../../scenes/'+key+'.png',import.meta.url));
    const [width,height]=[png.readUInt32BE(16),png.readUInt32BE(20)];
    assert.equal(png[25]===6,!!alpha,key);
    if(size){
      assert.deepEqual([width,height],size);
      assert.ok(!layouts[key]);
      continue;
    }
    const scene=layouts[key];
    assert.deepEqual([width,height],[scene.width,scene.height]);
    assert.equal(scene.items.length,count);
    assert.ok(scene.items.some(s=>s.id===start));
    for(const {rect:[x,y,w,h],xy:[cx,cy]} of scene.items){
      assert.ok(x>=0 && y>=0 && w>0 && h>0 && x+w<=width && y+h<=height,key);
      assert.ok(cx>=0 && cy>=0 && cx<width && cy<height,key);
    }
  }
});

test('bulk entry in Hand and Four Rivers preserves the river and dora slots',()=>{
  const {items}=layouts.puzzle;
  assert.equal(items.filter(s=>s.group==='near').length,14);
  assert.ok(items.slice(0,14).every(s=>s.group==='near'));
  assert.equal(items.filter(s=>s.group==='dora').length,1);
  for(const seat of ['self','right','opposite','left']){
    assert.equal(items.filter(s=>s.group===seat).length,9);
  }
});
