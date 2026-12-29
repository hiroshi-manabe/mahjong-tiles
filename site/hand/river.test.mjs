import {test} from 'node:test';
import assert from 'node:assert/strict';
import {moveDiscard,removeDiscard,visibleHand} from './river.mjs';
import {parseHandFragment,handFragment,validHand} from './state.mjs';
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
