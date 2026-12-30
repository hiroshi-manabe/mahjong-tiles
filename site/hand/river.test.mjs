import {test} from 'node:test';
import assert from 'node:assert/strict';
import {moveDiscard,removeDiscard,visibleHand} from './river.mjs';
import {parseHandFragment,handFragment,validHand,withRiverDefaults,emptyRiver,riverAt,riverLimit} from './state.mjs';
import {diagram} from './layout.mjs';

const example=()=>parseHandFragment('#hand2=AboHCBCDTPQbAWVXEkkkHMLeIgKVRcGZMDS');

test('a sideways tile follows its move or a move across it in either direction',()=>{
  for(const rotated of [true,false])for(let from=0;from<12;from++)for(let to=0;to<12;to++){
    const v=example();
    v.riverRotated=rotated;
    const moved=v.river[from];
    moveDiscard(v,from,to);
    assert.equal(v.river[to],moved);
    assert.equal(v.river[v.riverRiichi],'4m');
    assert.ok(validHand(v));
    assert.deepEqual(parseHandFragment(handFragment(v)),v);
  }
});

test('deletion keeps the riichi tile in sync and clears it when removed',()=>{
  for(let i=0;i<12;i++){
    const v=example();
    removeDiscard(v,i);
    assert.equal(v.river.length,11);
    if(i===10)assert.equal(v.riverRiichi,null);
    else assert.equal(v.river[v.riverRiichi],'4m');
    assert.ok(validHand(v));
  }
});

test('a hidden river stays in local history but leaves no trace in shared images or links',()=>{
  const v=example();
  assert.equal(visibleHand(v),v);
  const original=diagram(v);
  v.riverVisible=false;
  const shared=visibleHand(v);
  assert.deepEqual(shared.river,[]);
  assert.equal(shared.riverRiichi,null);
  assert.equal(shared.riverRotated,false);
  assert.ok(validHand(shared));
  assert.deepEqual(diagram(shared),diagram(v));
  assert.ok(diagram(shared).h<original.h);
  const restored=parseHandFragment(handFragment(v));
  restored.riverVisible=true;
  assert.deepEqual(diagram(restored),original);
});

test('older links keep their original river and do not need a hand5 extension',()=>{
  assert.equal(withRiverDefaults(null),null);
  for(const hash of ['#hand1=AboHCBCDTPQbAWVXEkkk',handFragment(example()),
    '#hand3=BOoNABCDFGHMNVWZZZfMLeIgKVRcGZMDSJBN','#hand4=AboHCBCDTPQbAWVXEkkkBAAABNCA']){
    const v=withRiverDefaults(parseHandFragment(hash));
    assert.equal(v.fourRivers,false);
    assert.deepEqual(v.tsumogiri,[]);
    assert.deepEqual(v.otherRivers,[emptyRiver(),emptyRiver(),emptyRiver()]);
    assert.equal(riverAt(v,v.riverRotated?2:0),v);
    assert.equal(riverAt(v,v.riverRotated?0:2),v.otherRivers[1]);
    assert.equal(riverAt(v,1),v.otherRivers[0]);
    assert.equal(riverAt(v,3),v.otherRivers[2]);
    if(hash.startsWith('#hand3')||hash.startsWith('#hand4'))assert.equal(handFragment(v),hash);
    assert.deepEqual(withRiverDefaults(parseHandFragment(handFragment(v))),v);
    riverAt(v,1).river.push('1m');
    assert.deepEqual(riverAt(v,3),emptyRiver());
  }
});

test('each seat stores 0–24 discards and its own stick, sideways tile and row masks',()=>{
  for(let n=0;n<=riverLimit;n++)for(const riverRotated of [false,true]){
    const v={...withRiverDefaults(example()),riverRotated,fourRivers:true};
    for(let seat=0;seat<4;seat++){
      const length=(n+seat*7)%(riverLimit+1);
      Object.assign(riverAt(v,seat),{
        river:Array.from({length},(_,i)=>i%2?'0p-dotted':'2m'),
        riichi:seat===n%4,riverRiichi:length?length-1:null,
        tsumogiri:Array.from({length},(_,i)=>i).filter(i=>i%3!==seat%3)
      });
    }
    const hash=handFragment(v);
    assert.match(hash,/^#hand5=[A-Za-z0-9_-]+$/);
    assert.deepEqual(parseHandFragment(hash),v);
    assert.deepEqual(visibleHand(v),v);
  }
});

test('switching to one or zero rivers keeps the hidden seats local',()=>{
  const v={...withRiverDefaults(example()),fourRivers:true,tsumogiri:[2,6],riichi:true};
  for(const r of v.otherRivers)Object.assign(r,{river:['7p'],riichi:true,riverRiichi:0,tsumogiri:[0]});
  const hash=handFragment(v);
  v.fourRivers=false;
  for(const visible of [true,false]){
    v.riverVisible=visible;
    const saved=parseHandFragment(handFragment(v));
    assert.deepEqual(saved,v);
    const shared=withRiverDefaults(parseHandFragment(handFragment(visibleHand(v))));
    assert.deepEqual(shared.otherRivers,[emptyRiver(),emptyRiver(),emptyRiver()]);
    assert.deepEqual(shared.tsumogiri,visible?[2,6]:[]);
    assert.deepEqual(shared.river,visible?example().river:[]);
    assert.equal(shared.riverRiichi,visible?10:null);
    assert.equal(shared.riverRotated,visible);
    assert.equal(shared.riichi,true);
    assert.equal(handFragment({...v,riverVisible:true,fourRivers:true}),hash);
  }
});

test('dark marks follow moves and deletions independently of sideways status',()=>{
  const v={...withRiverDefaults(example()),fourRivers:true};
  const r=riverAt(v,3);
  Object.assign(r,{river:['1m','2m','3m','4m','5m','6m','7m'],riverRiichi:2,tsumogiri:[0,2,5]});
  moveDiscard(r,0,6);
  assert.deepEqual(r.tsumogiri,[1,4,6]);
  moveDiscard(r,5,0);
  assert.deepEqual(r.tsumogiri,[2,5,6]);
  removeDiscard(r,2);
  assert.equal(r.riverRiichi,null);
  assert.deepEqual(r.tsumogiri,[4,5]);
  assert.deepEqual(r.tsumogiri.map(i=>r.river[i]),['6m','1m']);
  assert.deepEqual(v.tsumogiri,[]);
  assert.deepEqual(parseHandFragment(handFragment(v)),v);
});

test('hand5 supports the maximum hand and rejects truncated data and invalid row masks',()=>{
  const v={...withRiverDefaults(example()),fourRivers:true,hand:['7z'],
    melds:Array.from({length:4},()=>({type:'ankan',from:'left',tiles:Array(4).fill('1m')})),
    indicators:Array(5).fill('1s'),win:'tsumo',uraVisible:true,ura:Array(5).fill('3s')};
  for(const r of [v,...v.otherRivers]){
    Object.assign(r,{river:Array(24).fill('0m-dotted'),riverRiichi:23,riichi:true,
      tsumogiri:Array.from({length:24},(_,i)=>i)});
  }
  const hash=handFragment(v);
  assert.equal(hash.length,7+162);
  assert.deepEqual(parseHandFragment(hash),v);
  for(let i=0;i<hash.length;i++)assert.equal(parseHandFragment(hash.slice(0,i)),null);
  const partial={...withRiverDefaults(example()),fourRivers:true};
  riverAt(partial,3).river.push('4p');
  const last=handFragment(partial).slice(0,-1);
  assert.deepEqual(riverAt(parseHandFragment(last+'B'),3).tsumogiri,[0]);
  for(const tail of ['C','_','AA',''])assert.equal(parseHandFragment(last+tail),null);
});

test('hand5 rejects incomplete seats, invalid indices and duplicate or unsorted marks',()=>{
  const v={...withRiverDefaults(example()),fourRivers:true};
  for(const fields of [{fourRivers:1},{riverVisible:false},{otherRivers:null},
    {otherRivers:[]},{otherRivers:new Array(3)},{tsumogiri:[-1]},{tsumogiri:[0,0]},
    {tsumogiri:[3,1]},{tsumogiri:[12]},{tsumogiri:[0.1]},{tsumogiri:new Array(1)}]){
    assert.equal(handFragment({...v,...fields}),null);
  }
  for(const fields of [{extra:1},{riichi:1},{river:[null]},{river:Array(25).fill('1s')},
    {riverRiichi:0},{tsumogiri:null},{tsumogiri:[0]}]){
    assert.equal(handFragment({...v,otherRivers:[emptyRiver(),{...emptyRiver(),...fields},emptyRiver()]}),null);
  }
});
