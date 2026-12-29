import test from 'node:test';
import assert from 'node:assert/strict';
import {rowKeys,sortRow,appendRowTile,moveRowTile,removeRowTile,toggleDrawTile} from './row.mjs';
import {parseNotation,withHandDefaults,withWinDefaults,validHand} from './state.mjs';
import {buildMeld} from './layout.mjs';
import {planMeld} from './calls.mjs';

const make=(text,drawIndex=null)=>withHandDefaults({...parseNotation(text),melds:[],riichi:false,
  back:'yellow',bg:'transparent',separateDraw:false,drawIndex});
const codes=v=>rowKeys(v).map(k=>k==='draw'?v.draw:v.hand[+k.slice(1)]);

test('a win separates the draw without losing the saved joined position',()=>{
  for(const win of ['tsumo','ron']){
    const v=withWinDefaults({...make('421m + 3m',2),win});
    assert.deepEqual(codes(v),['4m','2m','1m','3m']);
    assert.equal(moveRowTile(v,'draw','h1'),'draw');
    sortRow(v);
    assert.deepEqual(codes(v),['1m','2m','4m','3m']);
    assert.equal(v.drawIndex,2);
    v.win='normal';
    assert.deepEqual(codes(v),['1m','2m','3m','4m']);
    v.win=win;
    toggleDrawTile(v,'h1');
    assert.equal(v.draw,'2m');
    assert.deepEqual(codes(v),['1m','3m','4m','2m']);
    assert.ok(validHand(v));
  }
});

test('joining preserves order until sorting, and separation restores the original draw',()=>{
  const v=make('234678m34p23666s + 5p');
  const original=codes(v);
  v.separateDraw=true;
  sortRow(v);
  assert.deepEqual(codes(v),original);
  v.separateDraw=false;
  assert.deepEqual(codes(v),original);
  sortRow(v);
  const sorted=parseNotation('234678m345p23666s');
  assert.deepEqual(codes(v),[...sorted.hand,sorted.draw]);
  assert.equal(rowKeys(v)[8],'draw');
  v.separateDraw=true;
  assert.deepEqual(codes(v),original);
  v.separateDraw=false;
  assert.equal(rowKeys(v)[8],'draw');
  assert.ok(validHand(v));
});

test('stable sorting tracks a draw among duplicate fives, red fives and dotted fives',()=>{
  const v=make('650*05p + 5p',2);
  sortRow(v);
  assert.deepEqual(codes(v),['0p-dotted','0p','5p','5p','5p','6p']);
  assert.equal(v.drawIndex,3);
  assert.equal(v.draw,'5p');
});

test('adding a tile after a joined draw fills the next visible position',()=>{
  const v=make('23p + 4p');
  appendRowTile(v,'5p');
  appendRowTile(v,'6p');
  assert.deepEqual(codes(v),['2p','3p','4p','5p','6p']);
  v.separateDraw=true;
  assert.deepEqual(codes(v),['2p','3p','5p','6p','4p']);
  assert.ok(validHand(v));
});

test('dragging across or onto a joined draw keeps both identity and selection',()=>{
  for(const drawIndex of [null,0,1,2,3])for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const v=make('135p + 4p',drawIndex),keys=rowKeys(v),expected=codes(v);
    expected.splice(j,0,...expected.splice(i,1));
    const next=moveRowTile(v,keys[i],keys[j]);
    assert.equal(next,rowKeys(v)[j]);
    assert.deepEqual(codes(v),expected);
    assert.equal(v.draw,'4p');
    assert.ok(validHand(v));
  }
});

test('deleting tiles before, after and at the draw preserves the other positions',()=>{
  const v=make('1245m + 3m',2);
  v.separateDraw=true;
  removeRowTile(v,'h1');
  v.separateDraw=false;
  assert.deepEqual(codes(v),['1m','3m','4m','5m']);
  removeRowTile(v,'h1');
  assert.deepEqual(codes(v),['1m','3m','5m']);
  removeRowTile(v,'draw');
  assert.deepEqual(codes(v),['1m','5m']);
  assert.equal(v.drawIndex,null);
  assert.ok(validHand(v));
});

test('changing the draw in place preserves the joined order and respects hand capacity',()=>{
  const v=make('124m + 3m',2),original=codes(v);
  for(const key of ['h0','h2','draw','h1','draw']){
    const pos=rowKeys(v).indexOf(key);
    toggleDrawTile(v,key);
    assert.deepEqual(codes(v),original);
    assert.equal(v.draw,key==='draw'?null:original[pos]);
    assert.ok(validHand(v));
  }
  const full=make('234678m34p23666s + 5p',8);
  toggleDrawTile(full,'draw');
  assert.equal(full.draw,'5p');
  assert.ok(validHand(full));
  full.separateDraw=true;
  toggleDrawTile(full,'h0');
  assert.equal(full.draw,'2m');
  assert.equal(full.hand[0],'5p');
  assert.equal(full.drawIndex,null);
});

test('melds account for removed tiles on either side of a joined draw or using the draw itself',()=>{
  const v=make('123m7p + 6p',2);
  const result=planMeld(v,buildMeld('chi','left','1m',1));
  assert.equal(v.drawIndex,2);
  assert.deepEqual(codes(result.next),['6p','7p']);
  assert.ok(validHand(result.next));
  const full=make('123456789m12p77z + 3p',11);
  const replaced=planMeld(full,buildMeld('chi','left','3p',1));
  assert.equal(replaced.next.draw,'7z');
  assert.equal(replaced.next.drawIndex,null);
  assert.ok(validHand(replaced.next));
});
