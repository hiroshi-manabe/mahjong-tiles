import test from 'node:test';
import assert from 'node:assert/strict';
import {handLimit,meldsAt,parseHandFragment,riverAt,validHand,withOpponentDefaults} from './state.mjs';
import {buildMeld} from './layout.mjs';
import {drawCount,photoWidth,photoHeight,projectTable,tableDiagram,tablePoint} from './table-layout.mjs';

const seats=[0,1,2,3];
const example='#hand7=KRoKBEFGLMNTOZaACBDyIAeIKVRcGZABNAAVAAJAfAShcLFiHAAIHchKIjMDLAAJAgUiSAjahMAABDkkkABAXWY';
const quarters=b=>(Math.round(2*Math.atan2(b.s,b.c)/Math.PI)+4)%4;
function contains(b,p){
  const x=(p.x-b.x)/b.w,y=(p.y-b.y-(b.slope||0)*(p.x-b.x-b.w/2))/b.h;
  return x>=0&&y>=0&&x<=1&&y<=1&&(!b.cutout||x<b.cutout.x||y<b.cutout.y);
}
function table(lengths=[0,0,0,0]){
  const v=withOpponentDefaults({view:'real',riverVisible:true,fourRivers:true,showOpponents:true,
    hand:Array(13).fill('2p'),draw:'1p',melds:[],back:'green',bg:'felt',riichi:false});
  for(const seat of seats)riverAt(v,seat).river=Array(lengths[seat]).fill((seat+1)+'z');
  return v;
}

// Check footprints on the table. Perspective can make adjacent tiles overlap
// in the image. Test separation along both local axes of both objects in mm.
function footprint(b){
  const [w,h,z]=b.code==='stick'?[33,3.5,1.5]:b.standing?[10.5,8,14]:[10.5,14,8];
  return {...b,w,h,halfZ:z};
}
function extent(b,u,v){
  return b.w*Math.abs(b.c*u+b.s*v)+b.h*Math.abs(b.s*u-b.c*v);
}
function overlaps(a,b){
  const tolerance=.3; // Rounded corners
  if(Math.abs(a.z-b.z)>=a.halfZ+b.halfZ-tolerance)return false;
  const separated=(u,v)=>Math.abs((a.x-b.x)*u+(a.y-b.y)*v)>=extent(a,u,v)+extent(b,u,v)-tolerance;
  return !separated(a.c,a.s)&&!separated(-a.s,a.c)&&!separated(b.c,b.s)&&!separated(-b.s,b.c);
}
function check(v){
  assert.ok(validHand(v));
  const layout=tableDiagram(v);
  const {w,h,hits,tags}=layout;
  assert.deepEqual([layout.view,w,h],['real',photoWidth,photoHeight]);
  const pieces=layout.pieces.map(footprint);
  const inside=p=>p.x>=0&&p.y>=0&&p.x<=w&&p.y<=h;
  for(const [i,a] of pieces.entries()){
    for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
      const p=tablePoint(a,a.w*x,(a.standing?a.halfZ:a.h)*y,(a.standing?a.h:a.halfZ)*z);
      if(!inside(p))assert.fail('Clipped tile '+JSON.stringify(a));
    }
    for(let j=0;j<i;j++)if(overlaps(a,pieces[j]))assert.fail('Tiles overlap '+JSON.stringify([a,pieces[j]]));
  }
  for(const hit of hits){
    assert.ok(hit.w>0&&hit.h>0&&inside(hit)&&inside({x:hit.x+hit.w,y:hit.y+hit.h}));
    const center={x:hit.x+hit.w/2,y:hit.y+hit.h/2};
    const conflict=hits.find(other=>other!==hit&&contains(other,center));
    if(conflict)assert.fail('Obscured target '+JSON.stringify([hit,conflict]));
  }
  assert.ok(tags.every(inside));
  return layout;
}

test('the 41° perspective centers the camera target and enlarges the near hand',()=>{
  const center=projectTable(0,-47,12);
  assert.deepEqual([center.x,center.y],[photoWidth/2,photoHeight/2]);
  const width=y=>projectTable(10.5,y,0).x-projectTable(-10.5,y,0).x;
  assert.ok(width(-260)>width(260));
  assert.ok(projectTable(0,-47,28).y<center.y);
  for(const standing of [false,true]){
    const b={x:0,y:-47,z:12,c:1,s:0,standing};
    assert.deepEqual(tablePoint(b,0,0,0),center);
    assert.deepEqual(tablePoint(b,0,0,8),standing?projectTable(0,-55,12):projectTable(0,-47,20));
  }
});

test('the four-player example has 136 tiles and one riichi stick, with four circles on the right wall',()=>{
  const v=parseHandFragment(example);
  const layout=check(v);
  const {pieces,hits}=layout;
  assert.equal(drawCount(v),35);
  assert.equal(pieces.length,137);
  assert.equal(pieces.filter(b=>b.code==='stick').length,1);
  assert.equal(pieces.filter(b=>b.standing).length,11+10+13+10);
  assert.equal(pieces.filter(b=>b.down).length,48);
  assert.equal(hits.filter(b=>b.key==='m0').length,3);
  const dora=pieces.find(b=>b.code==='4p'&&b.level===1);
  assert.ok(dora.x>0&&contains(hits.find(b=>b.key==='i0'),tablePoint(dora,0,0,8)));
  assert.deepEqual(tableDiagram(v),layout);
});

test('the opening deal and up to four replacement draws retain all 136 tiles',()=>{
  const opening=table();
  opening.draw=null;
  assert.equal(drawCount(opening),70);
  assert.equal(check(opening).pieces.length,136);
  for(let kans=0;kans<=4;kans++)for(const uraVisible of [false,true]){
    const v=table([6,6,6,6]);
    for(let s=0;s<kans;s++)meldsAt(v,s).push(buildMeld('ankan','left',(s+5)+'s'));
    v.hand.length=handLimit(v.melds.length);
    Object.assign(v,{win:'tsumo',uraVisible,indicatorWall:true,
      indicators:Array(kans+1).fill('3m'),ura:Array(kans+1).fill('4m')});
    const {pieces,hits}=check(v);
    assert.equal(drawCount(v),70-24-1-kans);
    assert.equal(pieces.length,136);
    assert.equal(hits.filter(h=>/^u\d+$/.test(h.key)).length,uraVisible?kans+1:0);
  }
});

test('river targets identify each seat, preserve markings and follow its discard direction',()=>{
  for(const rotated of [false,true]){
    const v=table([7,8,11,12]);
    v.riverRotated=rotated;
    for(const s of seats)Object.assign(riverAt(v,s),{riichi:true,riverRiichi:2,tsumogiri:[2,3],called:[2]});
    const {pieces,hits}=check(v);
    assert.equal(drawCount(v),70-38+4-1);
    for(const seat of seats){
      const r=riverAt(v,seat);
      const tiles=pieces.filter(b=>b.code===r.river[0]);
      assert.equal(tiles.length,r.river.length);
      for(const [i,b] of tiles.entries()){
        assert.equal(quarters(b),(seat+Number(i===2))%4);
        assert.equal(b.called,i===2);
        assert.equal(b.tsumogiri,i===2||i===3);
        const hit=hits.find(h=>h.key==='r'+i&&h.seat===seat);
        assert.ok(contains(hit,tablePoint(b,0,0,8)));
      }
      const [first,next,,,,,seventh]=tiles;
      assert.ok((next.x-first.x)*first.c+(next.y-first.y)*first.s>0);
      assert.ok((seventh.x-first.x)*first.s-(seventh.y-first.y)*first.c>0);
    }
  }
});

test('each player’s called tile faces the source, including the extra tile in an added kan',()=>{
  for(const showOpponents of [true,false]){
    const v=table();
    v.showOpponents=showOpponents;
    v.hand=['1m'];
    for(const s of seats)meldsAt(v,s).push(buildMeld('chi','left','3m',2),buildMeld('pon','across','5s'),
      buildMeld('kakan','right','7p'),buildMeld('ankan','left','9s'));
    const {pieces,hits}=check(v);
    assert.equal(hits.filter(h=>h.key.startsWith('m')).length,16);
    assert.equal(hits.filter(h=>h.key==='concealed').length,0);
    assert.equal(pieces.filter(b=>b.standing).length,showOpponents?5:2);
    for(const s of seats){
      const groups=meldsAt(v,s);
      for(const [i,g] of groups.entries()){
        const hit=hits.find(h=>h.key==='m'+i&&(h.seat??0)===s);
        const tiles=pieces.filter(b=>!b.standing&&contains(hit,tablePoint(b,0,0,8)));
        assert.equal(tiles.length,g.tiles.length);
        assert.deepEqual(tiles.map(b=>(quarters(b)+4-s)%4),[[1,0,0],[0,1,0],[0,0,3,3],[0,0,0,0]][i]);
        if(i===3)assert.deepEqual(tiles.map(b=>b.code),[v.back,'9s','9s',v.back]);
      }
    }
  }
});

test('the opposite hand target covers each standing tile from its top to the base of its back',()=>{
  for(let n=0;n<4;n++){
    const v=table();
    for(let i=0;i<n;i++)meldsAt(v,2).push(buildMeld('pon','right',(i+1)+'m'));
    const {hits,pieces}=check(v);
    const hit=hits.find(h=>h.key==='concealed'&&h.seat===2);
    const tiles=pieces.filter(b=>b.standing&&quarters(b)===2);
    assert.equal(tiles.length,handLimit(n));
    for(const b of tiles){
      assert.ok(contains(hit,tablePoint(b,0,14,6)));
      assert.ok(contains(hit,tablePoint(b,0,-12,-8)));
    }
  }
});

test('the far wall only masks the part of the opposite hand it covers',()=>{
  const {hits,pieces}=check(table([8,9,19,9]));
  const hit=hits.find(h=>h.key==='concealed'&&h.seat===2);
  const row=pieces.filter(b=>b.standing&&quarters(b)===2);
  assert.ok(contains(hit,tablePoint(row.at(-1),0,-12,-8)));
  assert.ok(contains(hit,tablePoint(row[0],0,0,-8)));
  assert.ok(!contains(hit,tablePoint(row[0],0,-12,-8)));
});

test('partial hands retain separate draw, empty hand slots and four river targets',()=>{
  for(const win of ['normal','tsumo','ron'])for(const separateDraw of [false,true])for(const draw of [null,'1p']){
    const v={...table(),hand:['2p','4p'],draw,separateDraw,win};
    const {hits,pieces}=check(v);
    assert.equal(hits.filter(h=>h.empty&&h.key.startsWith('empty')).length,11);
    assert.equal(hits.filter(h=>h.empty&&h.key==='river').length,4);
    assert.equal(hits.filter(h=>h.key==='concealed').length,3);
    const slot=hits.find(h=>h.key==='draw');
    assert.equal(!!slot.empty,!draw);
    if(draw)assert.ok(contains(slot,tablePoint(pieces.find(b=>b.code===draw),0,0,8)));
  }
});

test('full rivers clear every kan, paired indicator and opponent row even at the fourth row break',()=>{
  for(const length of [18,24])for(const type of ['kakan','daiminkan'])for(const n of [0,3,4]){
    for(const indicatorWall of [false,true])for(const count of [1,5]){
      const v=table([24,length,24,24]);
      for(const s of seats){
        riverAt(v,s).riichi=true;
        for(let i=0;i<n;i++)meldsAt(v,s).push(buildMeld(type,'right','8p'));
      }
      Object.assign(v,{hand:Array(handLimit(n)).fill('2p'),win:'ron',uraVisible:true,indicatorWall,
        indicators:Array(count).fill('3m'),ura:Array(count).fill('4m')});
      const {pieces,hits,tags}=check(v);
      assert.equal(drawCount(v),0);
      assert.equal(hits.filter(h=>h.key==='river').length,Number(length===18));
      assert.equal(hits.filter(h=>/^i\d+$/.test(h.key)).length,count);
      assert.equal(hits.filter(h=>/^u\d+$/.test(h.key)).length,count);
      assert.equal(pieces.filter(b=>b.code==='stick').length,4);
      assert.deepEqual(tags.map(t=>t.key).sort(),['doraTag','ronTag','uraTag']);
    }
  }
});
