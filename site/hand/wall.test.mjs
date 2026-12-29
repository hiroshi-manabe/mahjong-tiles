import test from 'node:test';
import assert from 'node:assert/strict';
import {buildMeld,diagram} from './layout.mjs';
import {withHandDefaults} from './state.mjs';

const base=withHandDefaults({hand:['2m','3m'],draw:'4m',melds:[],back:'yellow',bg:'transparent',riichi:false});
const faces=['4p','5s','0p-dotted','1z','7z'];
const rinshan=[[2,2],[1,2],[0,2],[0,1],[0,0]];
const overlaps=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;
const isWall=p=>faces.includes(p.code)||p.code===base.back;

test('the labeled display is the default and an empty wall occupies no space',()=>{
  for(const view of ['flat','3d'])for(const slots of [false,true]){
    const v={...base,view,indicators:['4p']};
    const plain=diagram(v,{slots});
    assert.ok(plain.indicatorLabel);
    assert.deepEqual(plain.pieces.filter(isWall).map(p=>p.code),v.indicators);
    assert.deepEqual(diagram({...v,indicatorWall:false},{slots}),plain);
    const empty={...v,indicators:[]};
    assert.deepEqual(diagram({...empty,indicatorWall:true},{slots}),diagram(empty,{slots}));
  }
});

test('each kan reveals the next indicator and takes one replacement tile, top first',()=>{
  for(const view of ['flat','3d'])for(const slots of [false,true]){
    for(const back of ['yellow','blue','green','sky','black']){
      const v={...base,view,back,indicatorWall:true};
      let columns;
      for(const [kans,remaining] of rinshan.entries()){
        const indicators=faces.slice(0,kans+1);
        const {pieces,hits,indicatorLabel}=diagram({...v,indicators},{slots});
        assert.equal(indicatorLabel,undefined);
        const wall=pieces.filter(p=>!v.hand.includes(p.code)&&p.code!==v.draw);
        assert.equal(wall.length,14-kans);
        if(!kans)columns=[...new Set(wall.map(p=>p.x))].sort((a,b)=>a-b);
        assert.equal(columns.length,7);
        const stacks=columns.map(x=>wall.filter(p=>p.x===x));
        assert.deepEqual(stacks.map(s=>s.length),[...remaining,2,2,2,2,2]);
        const [lower,upper]=stacks[2];
        assert.ok(lower.y>upper.y);
        for(const [i,stack] of stacks.entries()){
          if(!stack.length)continue;
          assert.equal(stack[0].code,back);
          assert.equal(stack[0].y,lower.y);
          if(stack.length===1)continue;
          assert.equal(stack[1].y,upper.y);
          assert.equal(stack[1].code,indicators[i-2]??back);
          assert.ok(!stack[1].standing);
        }
        const keys=indicators.map((_,i)=>'i'+i);
        if(slots&&kans<4)keys.push('indicators');
        const targets=hits.filter(b=>b.key.startsWith('i')).sort((a,b)=>a.x-b.x);
        assert.deepEqual(targets.map(b=>b.key),keys);
        for(const [i,hit] of targets.entries()){
          const tile=stacks[i+2][1];
          assert.equal(hit.x,tile.x);
          assert.equal(hit.y,tile.y);
          assert.equal(hit.w,tile.w);
        }
      }
    }
  }
});

test('the wall clears the hand, calls, river and stick in both editor and export',()=>{
  const melds=[buildMeld('kakan','across','6z'),buildMeld('pon','left','9m')];
  const hands=[{hand:[],draw:null},{hand:['2m']},{melds},{melds,hand:Array(7).fill('3s')},
    {hand:Array(13).fill('8s'),separateDraw:false}];
  for(const view of ['flat','3d'])for(const slots of [false,true])for(const row of hands){
    for(const riverRotated of [false,true])for(const length of [0,1,11,24]){
      const v={...base,...row,view,indicatorWall:true,riichi:true,riverVisible:true,
        riverRotated,river:Array(length).fill('9s'),riverRiichi:length?length-1:null};
      let others;
      for(let count=1;count<=5;count++){
        const {pieces,hits,w,h}=diagram({...v,indicators:faces.slice(0,count)},{slots});
        for(const b of [...pieces,...hits]){
          assert.ok(b.x>=0&&b.y>=0&&b.x+b.w<=w&&b.y+b.h<=h,'Clipped '+JSON.stringify(b));
        }
        for(const [i,hit] of hits.entries())assert.ok(!hits.slice(i+1).some(b=>overlaps(hit,b)));
        const rest=pieces.filter(p=>!isWall(p));
        for(const a of pieces.filter(isWall))assert.ok(!rest.some(b=>overlaps(a,b)));
        if(count===1)others=rest;
        else if(row.hand?.length!==0||slots)assert.deepEqual(rest,others);
      }
    }
  }
});
