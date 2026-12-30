import test from 'node:test';
import assert from 'node:assert/strict';
import {buildMeld,diagram} from './layout.mjs';
import {withHandDefaults,withRiverDefaults} from './state.mjs';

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

test('all dead wall tiles match nearby melds or discards, including paired indicators',()=>{
  for(const view of ['flat','3d'])for(const rivers of [0,1,4])for(const slots of [false,true]){
    const v=withRiverDefaults({...base,view,riverVisible:!!rivers,fourRivers:rivers===4,river:['9s'],
      melds:[buildMeld('pon','left','6z')],indicatorWall:true});
    for(const paired of [false,true])for(let count=1;count<=5;count++){
      const {pieces}=diagram({...v,win:paired?'ron':'normal',uraVisible:paired,
        indicators:faces.slice(0,count),ura:paired?faces.slice(-count):[]},{slots});
      const tile=pieces.find(b=>!b.angle&&b.code===(rivers?'9s':'6z'));
      const wall=pieces.filter(isWall);
      assert.equal(wall.length,14-(count-1));
      for(const b of wall)assert.deepEqual([b.w,b.h],[tile.w,tile.h]);
    }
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

test('ura slots follow exposed indicators, including kans by other players and unfilled pairs',()=>{
  const ura=['8s',null,'0m-dotted','5z'];
  for(const view of ['flat','3d'])for(const slots of [false,true])for(const indicatorWall of [false,true]){
    for(const [kans,remaining] of rinshan.entries()){
      const v={...base,view,indicatorWall,win:'ron',indicators:faces.slice(0,kans+1),
        uraVisible:true,ura:ura.slice(0,kans+1)};
      const {pieces,hits,indicatorLabel,uraLabel}=diagram(v,{slots});
      const paired=pieces.slice(3);
      assert.equal(paired.length,indicatorWall?14-kans:2*v.indicators.length);
      assert.ok(indicatorLabel.y<uraLabel.y);
      assert.equal(hits.filter(b=>b.key.startsWith('u')).length,v.indicators.length);
      assert.equal(hits.some(b=>b.key==='indicators'),slots&&indicatorWall&&kans<4);
      for(const [i,code] of v.indicators.entries()){
        const top=hits.find(b=>b.key==='i'+i),bottom=hits.find(b=>b.key==='u'+i);
        assert.equal(top.x,bottom.x);
        assert.ok(top.y+top.h<bottom.y);
        assert.ok(!bottom.empty);
        for(const [hit,label,tile] of [[top,indicatorLabel,code],[bottom,uraLabel,v.ura[i]??v.back]]){
          assert.ok(label.x+label.w<hit.x);
          assert.equal(label.y+label.h/2,hit.y+hit.h/2);
          assert.equal(paired.find(p=>p.x===hit.x&&p.y===hit.y).code,tile);
        }
      }
      if(indicatorWall){
        const first=hits.find(b=>b.key==='i0');
        for(const [col,n] of remaining.entries()){
          const stack=paired.filter(p=>p.x===first.x-(2-col)*first.w);
          assert.equal(stack.length,n);
          assert.ok(stack.every(p=>p.code===v.back));
          if(n===1)assert.ok(stack[0].y>first.y);
        }
      }
      for(const hidden of [{win:'normal'},{uraVisible:false}]){
        assert.deepEqual(diagram({...v,...hidden},{slots}),diagram({...v,...hidden,ura:[],uraVisible:false},{slots}));
      }
    }
  }
});

test('paired indicator and win labels keep clear of all tiles, slots, river and stick',()=>{
  const melds=[buildMeld('kakan','right','6z')];
  const rows=[{hand:[],draw:null},{hand:[]},{melds},{melds,hand:Array(10).fill('3s')}];
  for(const view of ['flat','3d'])for(const slots of [false,true])for(const row of rows){
    for(const indicatorWall of [false,true])for(const count of [1,2,5]){
      for(const length of [0,3,24])for(const riverRotated of [false,true]){
        const v={...base,...row,view,indicatorWall,win:'tsumo',uraVisible:true,indicators:faces.slice(0,count),
          riichi:true,riverVisible:true,riverRotated,river:Array(length).fill('1p'),riverRiichi:length?0:null};
        const {pieces,hits,indicatorLabel,uraLabel,winLabel,w,h}=diagram(v,{slots});
        const labels=[indicatorLabel,uraLabel,winLabel].filter(Boolean);
        for(const b of [...pieces,...hits,...labels])assert.ok(b.x>=0&&b.y>=0&&b.x+b.w<=w&&b.y+b.h<=h);
        for(const [i,hit] of hits.entries())assert.ok(!hits.slice(i+1).some(b=>overlaps(hit,b)));
        for(const a of labels)assert.ok(![...pieces,...hits,...labels].some(b=>b!==a&&overlaps(a,b)));
        for(const a of pieces.filter(isWall))assert.ok(!pieces.some(b=>b!==a&&overlaps(a,b)));
      }
    }
  }
});
