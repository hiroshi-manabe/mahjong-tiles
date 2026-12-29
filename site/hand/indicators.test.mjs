import test from 'node:test';
import assert from 'node:assert/strict';
import {nextUra,setUra,moveIndicator,removeIndicator} from './indicators.mjs';
import {validHand,parseHandFragment,handFragment,withWinDefaults} from './state.mjs';
import {visibleHand} from './river.mjs';
import {diagram} from './layout.mjs';

const example=()=>withWinDefaults({hand:['1s'],draw:'2s',melds:[],riichi:false,bg:'white',back:'yellow',
  win:'ron',indicators:['1m','2m','3m'],uraVisible:true});

test('fill, replace and clear lower indicators out of order without shifting any pair',()=>{
  const v=example();
  setUra(v,2,'0p-dotted');
  assert.deepEqual(v.ura,[null,null,'0p-dotted']);
  assert.equal(nextUra(v),0);
  setUra(v,0,'1p');setUra(v,1,'2p');
  assert.equal(nextUra(v),-1);
  setUra(v,3,'4p');
  setUra(v,1,null);
  assert.deepEqual(v.ura,['1p',null,'0p-dotted']);
  assert.equal(nextUra(v),1);
  assert.deepEqual(parseHandFragment(handFragment(v)),v);
  setUra(v,2,null);
  assert.deepEqual(v.ura,['1p']);
  assert.ok(validHand(v));
});

test('moving or removing an upper indicator carries its lower partner even when hidden',()=>{
  const v=example();
  setUra(v,0,'1p');setUra(v,2,'3p');
  v.uraVisible=false;
  moveIndicator(v,2,0);
  assert.deepEqual(v.indicators,['3m','1m','2m']);
  assert.deepEqual(v.ura,['3p','1p']);
  moveIndicator(v,2,1);
  assert.deepEqual(v.ura,['3p',null,'1p']);
  removeIndicator(v,0);
  assert.deepEqual(v.indicators,['2m','1m']);
  assert.deepEqual(v.ura,[null,'1p']);
  v.uraVisible=true;
  moveIndicator(v,1,0,true);
  assert.deepEqual(v.indicators,['2m','1m']);
  assert.deepEqual(v.ura,['1p']);
  removeIndicator(v,0);
  assert.deepEqual(v.ura,[]);
  assert.ok(validHand(v));
});

test('hidden ura survives local history but leaves no faces in the exported hand or shared links',()=>{
  for(const win of ['normal','tsumo','ron'])for(const uraVisible of [false,true]){
    for(const riverVisible of [false,true]){
      const v={...example(),win,uraVisible,ura:['1p',null,'3p'],river:['7z'],riverVisible};
      const share=visibleHand(v);
      assert.deepEqual(parseHandFragment(handFragment(v)),v);
      const decoded=withWinDefaults(parseHandFragment(handFragment(share)));
      assert.deepEqual(decoded.ura,win!=='normal'&&uraVisible?v.ura:[]);
      assert.deepEqual(decoded.river,riverVisible?v.river:[]);
      assert.deepEqual(diagram(decoded),diagram(v));
    }
  }
});
