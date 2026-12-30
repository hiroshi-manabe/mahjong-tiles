import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handFragment,parseHandFragment,withOpponentDefaults,riverAt,meldsAt,validHand} from './state.mjs';
import {moveDiscard,removeDiscard,visibleHand} from './river.mjs';

const legacy='#hand5=KRoNABCDEFGLMNTOZaDJAeIgKVRcGZABNAAFEBJAfAShcLFiHSCJIchKIUjMDLCEKAgUHiSAjahMIJ';
const load=hash=>withOpponentDefaults(parseHandFragment(hash));
const newTable=()=>({...withOpponentDefaults({
  hand:['2z'],draw:'2z',melds:[],back:'sky',bg:'felt',riichi:false
}),riverVisible:true,fourRivers:true});
const pon={type:'pon',from:'across',tiles:['5p','0p-dotted','5p']};
const kan={type:'ankan',from:'left',tiles:Array(4).fill('1m')};

test('new four-player tables show backs while earlier diagrams retain their presentation',()=>{
  assert.equal(withOpponentDefaults(null),null);
  assert.deepEqual(meldsAt(parseHandFragment(legacy),1),[]);
  const v=load(legacy);
  assert.equal(v.showOpponents,false);
  assert.equal(handFragment(v),legacy);
  const fresh=newTable();
  assert.equal(fresh.showOpponents,true);
  assert.match(handFragment(fresh),/^#hand6=/);
  for(const fourRivers of [false,true])for(const showOpponents of [false,true]){
    const model={...fresh,fourRivers,showOpponents};
    assert.deepEqual(load(handFragment(model)),model);
  }
  const single='#hand3=AboHCBCDTPQbAWVXEkkkAAAAA';
  assert.equal(handFragment(load(single)),single);
  assert.equal(load(single).showOpponents,true);
});

test('melds belong to fixed seats regardless of the primary river orientation',()=>{
  for(const showOpponents of [false,true])for(const riverRotated of [false,true]){
    const v={...newTable(),showOpponents,riverRotated};
    for(const seat of [1,2,3]){
      const from=['left','across','right'][seat-1];
      meldsAt(v,seat).push({...pon,from},{type:'chi',from:'left',tiles:['0m','3m','4m']},
        {type:seat===1?'daiminkan':'kakan',from,tiles:['5s','0s','5s','5s']},kan);
      assert.equal(meldsAt(v,seat),v.opponentMelds[seat-1]);
    }
    assert.equal(meldsAt(v,0),v.melds);
    assert.deepEqual(v.melds,[]);
    assert.deepEqual(parseHandFragment(handFragment(v)),v);
    assert.deepEqual(visibleHand(v),v);
  }
});

test('hidden opponent groups and called discards remain local',()=>{
  const v=load(legacy);
  v.opponentMelds[0].push(pon);
  for(let seat=0;seat<4;seat++)riverAt(v,seat).called=[seat];
  assert.deepEqual(parseHandFragment(handFragment(visibleHand(v))),v);
  v.fourRivers=false;
  for(const visible of [true,false]){
    v.riverVisible=visible;
    const saved=handFragment(v);
    const shared=load(handFragment(visibleHand(v)));
    assert.deepEqual(shared.opponentMelds,[[],[],[]]);
    assert.deepEqual(shared.called,visible?[0]:[]);
    for(const r of shared.otherRivers)assert.deepEqual(r.called,[]);
    assert.deepEqual(parseHandFragment(saved),v);
    assert.equal(handFragment(v),saved);
  }
});

test('called marks can coexist with sideways and dark tiles and follow reordering',()=>{
  const v=load(legacy);
  const r=riverAt(v,2);
  r.called=[0,7,8];
  assert.equal(r.riverRiichi,7);
  assert.ok(r.tsumogiri.includes(8));
  moveDiscard(r,8,0);
  assert.deepEqual(r.called,[0,1,8]);
  assert.equal(r.riverRiichi,8);
  assert.ok(r.tsumogiri.includes(0));
  removeDiscard(r,1);
  assert.deepEqual(r.called,[0,7]);
  removeDiscard(r,0);
  assert.deepEqual(r.called,[6]);
  assert.equal(r.riverRiichi,6);
  assert.deepEqual(v.called,[]);
  assert.deepEqual(parseHandFragment(handFragment(v)),v);
});

test('switching between 3D and realistic keeps the four-player diagram and its original link intact',()=>{
  const original='#hand6=KRoKBEFGLMNTOZaACBDTIAeIKVRcGZABNAAVAAJAfAShcLFiHAAIHchKIjMDLAAJAgUiSAjahMAABDkkkABAXWY';
  for(const hash of [legacy,original]){
    const previous=parseHandFragment(hash);
    const v={...previous,view:'real'};
    const link=handFragment(v);
    assert.match(link,/^#hand7=/);
    const restored=parseHandFragment(link);
    assert.deepEqual(restored,withOpponentDefaults(v));
    assert.equal(handFragment(visibleHand(restored)),link);
    assert.equal(handFragment({...restored,view:'3d'}),hash);
  }
});

test('realistic links require four visible rivers and a single unambiguous view flag',()=>{
  const v={...newTable(),view:'real'};
  for(const fields of [{fourRivers:false},{riverVisible:false},{fourRivers:false,riverVisible:false}]){
    const invalid={...v,...fields};
    assert.equal(validHand(invalid),false);
    assert.equal(handFragment(invalid),null);
  }
  const link='#hand7=KooAAiAAAAAARAAAAAAAAA';
  assert.equal(handFragment(parseHandFragment(link)),link);
  for(const bad of [link.replace('hand7','hand6'),link.replace('i','C'),link.replace('i','j'),
    link.replace('i','g'),link.replace('R','Q')]){
    assert.equal(parseHandFragment(bad),null);
  }
});

test('hand6 and hand7 support 16 kans, 96 called discards and five paired indicators',()=>{
  const v={...newTable(),win:'ron',uraVisible:true,
    indicators:Array(5).fill('2m'),ura:Array(5).fill('3m')};
  for(let seat=0;seat<4;seat++){
    meldsAt(v,seat).push(...Array(4).fill(kan));
    const r=riverAt(v,seat);
    r.river=Array(24).fill('0s-dotted');
    r.called=Array.from(r.river,(_,i)=>i);
  }
  for(const view of ['flat','real']){
    const model={...v,view};
    const hash=handFragment(model);
    assert.equal(hash.length,7+241);
    assert.deepEqual(parseHandFragment(hash),model);
    for(let i=0;i<hash.length;i++)assert.equal(parseHandFragment(hash.slice(0,i)),null);
    assert.equal(parseHandFragment(hash+'A'),null);
  }
});

test('invalid seat counts, melds and called indices cannot create links',()=>{
  const v={...newTable(),river:['8s','5p']};
  for(const fields of [{showOpponents:null},{opponentMelds:[]},{opponentMelds:new Array(3)},
    {called:[0,0]},{called:[1,0]},{called:[-1]},{called:[2]},{called:[0.5]},{called:null}]){
    assert.equal(handFragment({...v,...fields}),null);
  }
  for(const bad of [null,new Array(1),Array(5).fill(kan),[{...pon,type:'kakan'}],
    [{...pon,tiles:['1p','2p','8z']}],[{...pon,from:'self'}],[{...pon,extra:true}]]){
    assert.equal(handFragment({...v,opponentMelds:[[],bad,[]]}),null);
  }
  riverAt(v,3).called=[0];
  assert.equal(handFragment(v),null);
});

test('malformed hand6 meld tags, counts, tile codes and partial row masks are rejected',()=>{
  const v=newTable();
  const prefix=handFragment(v).slice(0,-3);
  for(const suffix of ['AAF','AAB_aaa','AABMAAAA_','AABM_AAA','AABMAAA']){
    assert.equal(parseHandFragment(prefix+suffix),null);
  }
  v.river=['7z'];v.called=[0];
  const hash=handFragment(v);
  assert.deepEqual(parseHandFragment(hash),v);
  assert.equal(parseHandFragment(hash.slice(0,-1)+'C'),null);
});
