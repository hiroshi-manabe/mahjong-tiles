import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handLimit,validHand,handFragment,parseHandFragment,handNotation,parseNotation,
  withHandDefaults,withWinDefaults,riverLimit,indicatorLimit,parseRiverNotation} from './state.mjs';

const codes=Object.keys(JSON.parse(readFileSync(new URL('../../3d/manifest.json',import.meta.url))).tiles);
const sample={
  hand:'2m 3m 4m 0p 6p 7p 8s'.split(' '),draw:'8s',
  melds:[{type:'chi',from:'left',tiles:['3s','2s','4s']},
    {type:'pon',from:'across',tiles:['7z','7z','7z']}],
  riichi:false,back:'yellow',bg:'transparent'
};

test('notation preserves the explicit draw, order, fullwidth input and red fives',()=>{
  assert.equal(handNotation(sample),'234m067p8s + 8s');
  assert.deepEqual(parseNotation('２３４Ｍ０６７Ｐ８ｓ　＋　８Ｓ'),{hand:sample.hand,draw:sample.draw});
  assert.deepEqual(parseNotation(' ０＊Ｐ ０ｍ０ｓ + 0*s '),{hand:['0p-dotted','0m','0s'],draw:'0s-dotted'});
  for(const text of ['', '+ 0*m','5m', '19m19p19s1234567z','19m19p19s1234567z + 7z']){
    assert.equal(handNotation(parseNotation(text)),text);
  }
  for(const code of codes){
    const value={hand:Array(13).fill(code),draw:code};
    assert.deepEqual(parseNotation(handNotation(value)),value);
  }
  for(const bad of [null,'+','2m+','1m++7p','0z','8z','3*m','*0p','1s + 33z','m','22','1'.repeat(19)+'m']){
    assert.equal(parseNotation(bad),null);
  }
});

test('each fixed group costs three slots and the last tile can be a draw',()=>{
  const melds=[...sample.melds,
    {type:'ankan',from:'left',tiles:Array(4).fill('1m')},
    {type:'kakan',from:'right',tiles:Array(4).fill('1p')}];
  for(const [count,limit] of [13,10,7,4,1].entries()){
    assert.equal(handLimit(count),limit);
    const hand=codes.slice(0,limit);
    const v={...sample,hand,draw:'0s-dotted',melds:melds.slice(0,count),riichi:true};
    const row=handNotation({hand,draw:null});
    assert.deepEqual(parseNotation(row,count),{hand,draw:null});
    assert.deepEqual(parseNotation(row+' + 0*s',count),{hand,draw:v.draw});
    assert.deepEqual(parseNotation(row+'0*s',count),{hand,draw:v.draw});
    assert.equal(parseNotation(row+'0*s + 3p',count),null);
    assert.equal(parseNotation(row+'0*s3p',count),null);
    for(const draw of [null,v.draw]){
      const value={...v,draw};
      assert.deepEqual(parseHandFragment(handFragment(value)),value);
      const over={...value,hand:[...hand,'9s']};
      assert.equal(validHand(over),false);
      assert.equal(handFragment(over),null);
    }
  }
  for(const count of [-1,1.5,5,'1',null])assert.equal(parseNotation('1m',count),null);
});

test('special hands keep the same order without forcing a decomposition',()=>{
  assert.equal(handNotation(parseNotation('19m19p19s12345677z')),'19m19p19s1234567z + 7z');
  assert.equal(handNotation(parseNotation('112233m4455p660*5s')),'112233m4455p660*s + 5s');
  assert.deepEqual(parseNotation('０＊Ｐ０Ｐ',4),{hand:['0p-dotted'],draw:'0p'});
});

test('legacy inline draws move into the last position without truncating too-long links',()=>{
  const old='#hand1=AooICBCDTPQbbAWVXEkkk';
  assert.deepEqual(parseHandFragment(old),sample);
  assert.equal(handFragment(parseHandFragment(old)),handFragment(sample));
  assert.deepEqual(parseHandFragment('#hand1=AooICBCDTPQbnAWVXEkkk'),{...sample,draw:'0s-dotted'});
  assert.equal(handNotation(parseHandFragment('#hand1=AooOAAIKSUcefghijkk')),'19m19p19s1234567z + 7z');
  for(const bad of ['#hand1=AcoICBCDTPQbbAWVXEkkk','#hand1=AooJCBCDTPQbbcAWVXEkkk',
    '#hand1=AooICBCDTPQboAWVXEkkk','#hand1=AooICBCDTPQb_AWVXEkkk']){
    assert.equal(parseHandFragment(bad),null);
  }
  // Four kans plus two inline tiles is the longest convertible v1 link.
  const oldKans=parseHandFragment('#hand1=AooCEbb'+'MAAAA'.repeat(4));
  assert.deepEqual(oldKans.hand,['8s']);
  assert.equal(oldKans.draw,'8s');
  assert.deepEqual(parseHandFragment(handFragment(oldKans)),oldKans);
});

test('the v1 example keeps its tile order and all partial links are rejected',()=>{
  const hash='#hand1=AboHCBCDTPQbAWVXEkkk';
  assert.equal(handFragment(sample),hash);
  assert.deepEqual(parseHandFragment(hash),sample);
  for(let i=0;i<hash.length;i++)assert.equal(parseHandFragment(hash.slice(0,i)),null);
  for(const bad of [null,hash+'A',hash+'=',hash.replace('1','2'),'#hand1=_____','#hand1=AooBAo','#hand1=AooAA%']){
    assert.equal(parseHandFragment(bad),null);
  }
});

test('all tile codes, calls, directions, colors and backgrounds round-trip',()=>{
  const types=['chi','pon','daiminkan','kakan','ankan'];
  for(const [i,k] of codes.entries()){
    for(const from of ['left','across','right']){
      const melds=Array.from({length:4},(_,n)=>{
        const type=types[(i+n)%5],length=['chi','pon'].includes(type)?3:4;
        const tiles=Array.from({length},(_,j)=>codes[(i+j+n)%codes.length]);
        return {type,from,tiles};
      });
      const value={hand:[k],draw:k,melds,riichi:i%2===0,
        back:['yellow','blue','green','sky','black'][i%5],bg:['transparent','felt','white'][i%3]};
      const hash=handFragment(value);
      assert.match(hash,/^#hand1=[A-Za-z0-9_-]{5,43}$/);
      assert.deepEqual(parseHandFragment(hash),value);
    }
  }
  const empty={...sample,hand:[],draw:null,melds:[]};
  assert.deepEqual(parseHandFragment(handFragment(empty)),empty);
});

test('invalid data is rejected without imposing gameplay rules',()=>{
  const call=sample.melds[0];
  for(const bad of [null,{}, ...[
    {hand:[null]}, {hand:new Array(2)}, {hand:Array(19).fill('1m')}, {draw:'9z'}, {discard:'9p'},
    {riichi:1}, {extra:true}, {bg:'invalid'}, {back:'orange'}, {melds:Array(5).fill(call)},
    ...[{tiles:['1m']},{type:'kan'},{from:'bottom'},{type:'ankan'},{extra:0}].map(x=>({melds:[{...call,...x}]}))
  ].map(fields=>({...sample,...fields}))]){
    assert.equal(validHand(bad),false);
    assert.equal(handFragment(bad),null);
  }
});

test('legacy snapshots upgrade to a flat hand with a separate draw and no river or indicators',()=>{
  const legacy=parseHandFragment('#hand1=AboHCBCDTPQbAWVXEkkk');
  const updated=withHandDefaults(legacy);
  assert.deepEqual(updated,{...sample,view:'flat',river:[],riverVisible:false,riverRotated:false,riverRiichi:null,
    separateDraw:true,drawIndex:null,indicators:[],indicatorWall:false});
  assert.deepEqual(legacy,sample);
  assert.equal(withHandDefaults(null),null);
  assert.equal(handFragment(updated),'#hand3=AboHCBCDTPQbAWVXEkkkAAAAA');
  assert.deepEqual(parseHandFragment(handFragment(updated)),updated);
  updated.river.push('1m');
  updated.indicators.push('2p');
  assert.deepEqual(withHandDefaults(legacy).river,[]);
  assert.deepEqual(withHandDefaults(legacy).indicators,[]);
});

test('old declaration tiles are dropped without changing the stick or the river',()=>{
  const hand={...parseNotation('234678m340p2366s'),melds:[],riichi:true,back:'yellow',bg:'transparent'};
  const withRiver={...hand,view:'3d',riverVisible:true,riverRotated:true,riverRiichi:10,
    river:parseRiverNotation('1z9m3z1p2s8p 9s7m6s3p4m9p')};
  for(const [hash,expected] of [
    ['#hand1=BoSNABCDFGHMNTVWZZ',hand],
    ['#hand2=BoSNABCDFGHMNTVWZZHMLeIgKVRcGZMDS',withRiver]
  ]){
    const parsed=parseHandFragment(hash);
    assert.deepEqual(parsed,expected);
    assert.equal(handFragment(parsed),hash.replace('BoS','Boo'));
    assert.deepEqual(parseHandFragment(handFragment(parsed)),expected);
    assert.equal(parseHandFragment(hash.replace('BoS','Bo_')),null);
  }
});

test('river notation keeps chronological order and accepts four rows of six',()=>{
  assert.equal(riverLimit,24);
  assert.deepEqual(parseRiverNotation(''),[]);
  assert.deepEqual(parseRiverNotation('０＊５Ｐ ０ｍ０＊Ｓ\n 1234567z'),
    ['0p-dotted','5p','0m','0s-dotted','1z','2z','3z','4z','5z','6z','7z']);
  for(const code of codes){
    const hand=Array(riverLimit).fill(code);
    assert.deepEqual(parseRiverNotation(handNotation({hand,draw:null})),hand);
  }
  assert.deepEqual(parseRiverNotation('0*m'.repeat(24)),Array(24).fill('0m-dotted'));
  for(const bad of [undefined,1,[],'+1z','12p + 3s','１ｓ＋','8z','0*z','5*m','1'.repeat(25)+'m','0*s'.repeat(25)]){
    assert.equal(parseRiverNotation(bad),null);
  }
});

test('the 3D example stores a rotated river and the position of the sideways discard',()=>{
  const hash='#hand2=AboHCBCDTPQbAWVXEkkkHMLeIgKVRcGZMDS';
  const v={...sample,view:'3d',riverVisible:true,riverRotated:true,riverRiichi:10,
    river:parseRiverNotation('1z9m3z1p2s8p 9s7m6s3p4m9p')};
  assert.equal(handFragment(v),hash);
  assert.deepEqual(parseHandFragment(hash),v);
  assert.deepEqual(withHandDefaults(v),{...v,separateDraw:true,drawIndex:null,indicators:[],indicatorWall:false});
  assert.equal(v.river[v.riverRiichi],'4m');
  const upright={...v,riverRotated:false};
  assert.equal(handFragment(upright),'#hand2=AboHCBCDTPQbAWVXEkkkDMLeIgKVRcGZMDS');
  assert.deepEqual(parseHandFragment(handFragment(upright)),upright);
  for(let i=0;i<hash.length;i++)assert.equal(parseHandFragment(hash.slice(0,i)),null);
  assert.equal(parseHandFragment(hash.replace('HML','HMM')).riverRiichi,11);
  for(const bad of [hash+'A',hash+'=',hash.replace('hand2','hand3'),hash.replace('hand2','hand1'),
    hash.replace('HML','IML'),hash.replace('HML','HMN'),
    hash.replace('HML','HKL'),hash.replace('HML','HNL'),hash.slice(0,-1)+'o',hash.slice(0,-1)+'_',
    '#hand2=AooICBCDTPQbbAWVXEkkkAAA']){
    assert.equal(parseHandFragment(bad),null);
  }
});

test('hand2 snapshots preserve hidden rivers, back colors, marked positions, and maximum-length hands',()=>{
  const kans=Array.from({length:4},()=>({type:'ankan',from:'left',tiles:Array(4).fill('0p-dotted')}));
  for(const view of ['flat','3d'])for(const riverVisible of [true,false])for(const riverRotated of [true,false]){
    for(let length=0;length<=riverLimit;length++){
      const river=codes.slice(codes.length-length);
      for(const riverRiichi of length?[null,0,length-1]:[null]){
        const v={hand:['7z'],draw:'0m-dotted',melds:kans,riichi:true,bg:'white',back:'black',
          view,riverVisible,riverRotated,river,riverRiichi};
        const hash=handFragment(v);
        assert.equal(hash.length,7+26+3+length);
        assert.deepEqual(parseHandFragment(hash),v);
      }
    }
  }
});

test('hand2 validates the complete set of fields, tile codes and discard index',()=>{
  const v={...parseHandFragment('#hand2=AboHCBCDTPQbAWVXEkkkAAA'),river:['1p','2s']};
  for(const fields of [{view:'2d'},{view:3},{river:null},{river:[null]},{river:new Array(1)},
    {river:['0z']},{river:['5s-dotted']},{river:Array(25).fill('9m')},{riverVisible:1},
    {riverRotated:'true'},{riverRiichi:2},{riverRiichi:1.5},{riverRiichi:-1},{riverRiichi:'0'},
    {river:[],riverRiichi:0},{extra:false}]){
    assert.equal(validHand({...v,...fields}),false);
    assert.equal(handFragment({...v,...fields}),null);
  }
  for(const key of ['river','view','riverVisible','riverRotated','riverRiichi']){
    const partial={...v};
    delete partial[key];
    assert.equal(validHand(partial),false);
    assert.equal(validHand({...sample,[key]:v[key]}),false);
  }
});

test('hand3 preserves draw identity, joined position and all indicator codes',()=>{
  assert.equal(indicatorLimit,5);
  const old=parseHandFragment('#hand2=AboHCBCDTPQbAWVXEkkkHMLeIgKVRcGZMDS');
  for(const separateDraw of [true,false])for(const drawIndex of [null,0,4,old.hand.length]){
    for(const [i,k] of codes.entries()){
      const indicators=[k,...codes.slice(0,i%indicatorLimit)];
      const v={...old,separateDraw,drawIndex,indicators,indicatorWall:i%2===0};
      const hash=handFragment(v);
      assert.match(hash,/^#hand3=[A-Za-z0-9_-]+$/);
      assert.deepEqual(parseHandFragment(hash),v);
      assert.deepEqual(withHandDefaults(parseHandFragment(hash)),v);
    }
  }
  const partial={...withHandDefaults(sample),hand:[],draw:null,separateDraw:false,indicators:['5z']};
  assert.deepEqual(parseHandFragment(handFragment(partial)),partial);
  const full={...partial,hand:codes.slice(0,13),draw:'0p-dotted',melds:[],drawIndex:13};
  assert.deepEqual(parseHandFragment(handFragment(full)),full);
});

test('hand3 history preserves the wall setting and keeps existing indicator links unchanged',()=>{
  const original='#hand3=BOoNABCDFGHMNVWZZZPMLeIgKVRcGZMDSJBN';
  const wall='#hand3=BOoNABCDFGHMNVWZZZfMLeIgKVRcGZMDSJBN';
  const first=parseHandFragment(original);
  assert.equal(first.indicatorWall,false);
  const shown={...first,indicatorWall:true};
  const history=[first,shown,{...shown,indicators:['4p','5s']},{...shown,indicators:[]}];
  const saved=history.map(handFragment);
  assert.deepEqual(saved.slice(0,3),[original,wall,wall.slice(0,-2)+'CNY']);
  assert.deepEqual(saved.map(hash=>withHandDefaults(parseHandFragment(hash))),history);
  assert.equal(handFragment({...shown,indicatorWall:false}),original);
  assert.equal(parseHandFragment('#hand2=AboHCBCDTPQbAWVXEkkkQAA'),null);
});

test('hand3 stores the maximum hand and rejects partial or malformed links',()=>{
  const v={...withHandDefaults(sample),hand:['1z'],draw:'0s-dotted',riichi:true,
    melds:Array.from({length:4},()=>({type:'ankan',from:'left',tiles:Array(4).fill('1m')})),
    view:'3d',riverVisible:true,riverRotated:true,river:codes.slice(0,riverLimit),riverRiichi:23,
    separateDraw:false,drawIndex:1,indicators:['1m','0p','0s-dotted','4z','7z'],indicatorWall:true};
  const hash=handFragment(v);
  assert.equal(hash.length,7+60);
  assert.deepEqual(parseHandFragment(hash),v);
  for(let i=0;i<hash.length;i++)assert.equal(parseHandFragment(hash.slice(0,i)),null);
  const prefix='#hand3=AboHCBCDTPQbAWVXEkkk';
  for(const tail of ['gAAAA','IAAJB0','IAAAA0','IAAABo','IAAAB_','IAAAGABCDEF']){
    assert.equal(parseHandFragment(prefix+tail),null);
  }
  assert.equal(parseHandFragment('#hand3=AooAAIAABA'),null);
});

test('hand3 rejects invalid presentation fields or draw positions',()=>{
  const v=withHandDefaults(sample);
  for(const fields of [{separateDraw:0},{drawIndex:'1'},{drawIndex:-1},{drawIndex:1.5},
    {drawIndex:8},{draw:null,drawIndex:0},{hand:null,drawIndex:0},{indicators:null},
    {indicators:[null]},{indicators:['8z']},{indicators:new Array(1)},{indicators:Array(6).fill('2m')},
    {indicatorWall:1},{indicatorWall:'false'},{indicatorWall:null},{view:'bad'},{riverRiichi:0},{extra:0}]){
    assert.equal(validHand({...v,...fields}),false);
    assert.equal(handFragment({...v,...fields}),null);
  }
  for(const key of ['separateDraw','drawIndex','indicators','indicatorWall']){
    const partial={...v};delete partial[key];
    assert.equal(validHand(partial),false);
  }
});

test('hand1–3 load in normal view and normal examples keep their hand3 links',()=>{
  assert.equal(withWinDefaults(null),null);
  for(const hash of ['#hand1=AboHCBCDTPQbAWVXEkkk','#hand2=AboHCBCDTPQbAWVXEkkkAAA',
    '#hand3=AYoKBBCDNTPWXaaEkkkQAAABN','#hand3=AYoKBBCDNTPWXaaEkkkRAAABN']){
    const original=parseHandFragment(hash);
    const v=withWinDefaults(original);
    assert.deepEqual(v,{...withHandDefaults(original),win:'normal',uraVisible:false,ura:[]});
    const saved=handFragment(v);
    assert.equal(saved,hash.startsWith('#hand3=')?hash:handFragment(withHandDefaults(original)));
    assert.deepEqual(withWinDefaults(parseHandFragment(saved)),v);
    v.ura.push('1m');
    assert.deepEqual(withWinDefaults(original).ura,[]);
  }
});

test('hand4 preserves win view, joined draw position and hidden or incomplete ura columns',()=>{
  const previous=parseHandFragment('#hand3=BOoNABCDFGHMNVWZZZfMLeIgKVRcGZMDSJBN');
  const base={...previous,indicators:['4p','9s','3z']};
  for(const win of ['normal','tsumo','ron'])for(const uraVisible of [false,true]){
    for(const ura of [[],[null],['3m','4z'],...codes.map(c=>[null,c,null])]){
      const v={...base,win,uraVisible,ura};
      const hash=handFragment(v);
      if(win==='normal'&&!uraVisible&&!ura.length)assert.equal(hash,handFragment(base));
      else assert.match(hash,/^#hand4=[A-Za-z0-9_-]+$/);
      assert.deepEqual(withWinDefaults(parseHandFragment(hash)),v);
    }
  }
  const empty={...withWinDefaults(sample),win:'ron',draw:null,hand:[],melds:[]};
  assert.deepEqual(parseHandFragment(handFragment(empty)),empty);
});

test('hand4 accepts the maximum history entry and rejects corrupt or truncated payloads',()=>{
  const v={...withWinDefaults(sample),hand:['1z'],draw:'0s-dotted',riichi:true,
    melds:Array.from({length:4},()=>({type:'ankan',from:'left',tiles:Array(4).fill('1m')})),
    view:'3d',riverVisible:true,riverRotated:true,river:codes.slice(0,riverLimit),riverRiichi:23,
    separateDraw:false,drawIndex:1,indicators:['1m','0p','0s-dotted','4z','7z'],indicatorWall:true,
    win:'tsumo',uraVisible:true,ura:['0p-dotted','1m','3p','6s','7z']};
  const hash=handFragment(v);
  assert.equal(hash.length,7+67);
  assert.deepEqual(parseHandFragment(hash),v);
  for(let i=0;i<hash.length;i++)assert.equal(parseHandFragment(hash.slice(0,i)),null);
  const prefix='#hand4=AYoKBBCDNTPWXaaEkkkRAAABN';
  assert.deepEqual(parseHandFragment(prefix+'GBk'),{
    ...parseHandFragment(prefix.replace('hand4','hand3')),win:'ron',uraVisible:true,ura:['7z']
  });
  for(const tail of ['','A','DA','HA','IA','_A','GCAB','GB_','GB','GBAA','GBA=']){
    assert.equal(parseHandFragment(prefix+tail),null);
  }
  assert.equal(parseHandFragment(hash.replace('hand4','hand3')),null);
  assert.equal(parseHandFragment(hash.replace('hand4','hand5')),null);
  assert.equal(parseHandFragment(hash+'A'),null);
});

test('hand4 validates the complete win fields and only allows paired ura indicators',()=>{
  const v={...withWinDefaults(sample),indicators:['1p'],win:'ron',uraVisible:true,ura:['2s']};
  for(const fields of [{win:'draw'},{win:1},{win:null},{uraVisible:1},{uraVisible:'yes'},
    {ura:null},{ura:'1p'},{ura:['0z']},{ura:['5s-dotted']},{ura:new Array(1)},
    {ura:[undefined]},{ura:['1p',null]},{indicators:[]},{indicators:null}]){
    assert.equal(validHand({...v,...fields}),false);
    assert.equal(handFragment({...v,...fields}),null);
  }
  for(const key of ['win','uraVisible','ura','indicators']){
    const partial={...v};delete partial[key];
    assert.equal(validHand(partial),false);
  }
});

test('the winning examples in both READMEs open with their advertised tiles and layouts',()=>{
  for(const file of ['README.md','README.ja.md']){
    const md=readFileSync(new URL('../../'+file,import.meta.url),'utf8');
    const hands=md.match(/#hand4=[A-Za-z0-9_-]+/g).map(parseHandFragment);
    const ron=hands.find(v=>v.win==='ron');
    assert.equal(ron.draw,'8s');
    assert.deepEqual(ron.melds.map(g=>g.type),['chi','pon']);
    const tsumo=hands.find(v=>v.win==='tsumo'&&v.indicatorWall);
    assert.equal(tsumo.draw,'3z');
    assert.equal(tsumo.melds[0].type,'ankan');
    assert.ok(tsumo.uraVisible);
    assert.deepEqual(tsumo.indicators,['4p','7s']);
    assert.deepEqual(tsumo.ura,['2z','2m']);
    assert.deepEqual(hands.find(v=>v.win==='tsumo'&&!v.indicatorWall),{...tsumo,indicatorWall:false});
  }
});
