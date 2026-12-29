import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import {backgrounds,scenes} from './catalog.mjs';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const layouts=Object.fromEntries([...scenes,...backgrounds].map(({key})=>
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
