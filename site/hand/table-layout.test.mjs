import test from 'node:test';
import assert from 'node:assert/strict';
import {buildMeld,diagram} from './layout.mjs';
import {riverAt,withRiverDefaults} from './state.mjs';

const seats=[0,1,2,3];
const colors=['1z','2z','3z','4z'];
const overlaps=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;
const centerX=b=>b.x+b.w/2;
const centerY=b=>b.y+b.h/2;
function table(view,counts,riverRotated=false){
  const v=withRiverDefaults({hand:['3m','4m'],draw:'5m',melds:[],back:'blue',bg:'transparent',
    riichi:false,view,riverVisible:true,fourRivers:true,riverRotated});
  for(const seat of seats){
    const player=riverAt(v,seat),n=counts[seat];
    player.river=Array(n).fill(colors[seat]);
    player.riverRiichi=n?Math.min(2,n-1):null;
    player.tsumogiri=[2,6,9].filter(i=>i<n);
  }
  return v;
}

function check(layout){
  const {w,h,pieces,hits,indicatorLabel,uraLabel,winLabel}=layout;
  const labels=[indicatorLabel,uraLabel,winLabel].filter(Boolean);
  const all=[...pieces,...hits,...labels];
  for(const b of all)assert.ok(b.x>=0&&b.y>=0&&b.x+b.w<=w&&b.y+b.h<=h);
  for(const [i,b] of hits.entries())assert.ok(!hits.slice(i+1).some(a=>overlaps(a,b)));
  for(const b of labels)assert.ok(!all.some(a=>a!==b&&overlaps(a,b)));
  for(const b of pieces){
    // The camera-facing edge of each 3D tile may be obscured by the next tile.
    if(colors.includes(b.code))assert.ok(!pieces.some(a=>a.code!==b.code&&overlaps(a,b)));
    if(b.code==='stick')assert.ok(!all.some(a=>a!==b&&overlaps(a,b)));
  }
}

test('all four players discard from their own left and advance each row toward themselves',()=>{
  for(const view of ['flat','3d'])for(const rotated of [false,true]){
    const v=table(view,[7,8,10,9],rotated);
    v.indicators=['9m'];
    for(const seat of seats)riverAt(v,seat).riichi=true;
    const layout=diagram(v),{pieces,hits}=layout;
    check(layout);
    const center=hits.find(b=>b.key==='i0');
    const sticks=pieces.filter(b=>b.code==='stick');
    assert.equal(sticks.length,4);
    for(const seat of seats){
      const [first,next,,,,,seventh]=hits.filter(b=>b.seat===seat);
      const vertical=seat%2===1,sign=seat<2?1:-1;
      const along=vertical?centerY:centerX,outward=vertical?centerX:centerY;
      assert.equal(Math.sign(along(next)-along(first)),vertical?-sign:sign);
      assert.equal(along(first),along(seventh));
      assert.equal(Math.sign(outward(seventh)-outward(first)),sign);
      const stick=sticks[seat];
      assert.equal(stick.angle,vertical?1:0);
      assert.ok((outward(first)-outward(stick))*sign>0);
      assert.ok((outward(stick)-outward(center))*sign>0);
    }
  }
});

test('unequal rivers keep seat-specific hit targets, sideways tiles and dark marks at all lengths',()=>{
  for(const view of ['flat','3d'])for(let n=0;n<=24;n++)for(const slots of [false,true]){
    const counts=[n,24-n,(n+7)%25,(n+13)%25];
    const v=table(view,counts,n%2===1);
    const layout=diagram(v,{slots});
    check(layout);
    for(const seat of seats){
      const player=riverAt(v,seat);
      const positions=layout.hits.filter(b=>b.seat===seat);
      const tiles=layout.pieces.filter(b=>b.code===colors[seat]);
      assert.equal(tiles.length,counts[seat]);
      if(view==='3d')assert.ok(tiles.every((b,i)=>!i||tiles[i-1].y<=b.y));
      const keys=player.river.map((_,i)=>'r'+i);
      if(slots&&counts[seat]<24)keys.push('river');
      assert.deepEqual(positions.map(b=>b.key),keys);
      for(const [i,hit] of positions.entries()){
        if(hit.empty)continue;
        const p=tiles.find(b=>b.x===hit.x&&b.y===hit.y);
        assert.ok(p&&p.h>=hit.h&&p.w===hit.w);
        assert.equal(p.angle,i===player.riverRiichi?[-1,2,1,0][seat]:[0,-1,2,1][seat]);
        assert.equal(!!p.tsumogiri,player.tsumogiri.includes(i));
      }
    }
  }
});

test('the central indicators fit between all sticks and rivers, including a paired dead wall',()=>{
  for(const view of ['flat','3d'])for(const slots of [false,true])for(const indicatorWall of [false,true]){
    for(const uraVisible of [false,true])for(const n of [1,2,5])for(const lengths of [[0,0,0,0],[24,24,24,24]]){
      const v=table(view,lengths);
      Object.assign(v,{win:'ron',uraVisible,indicatorWall,indicators:Array(n).fill('8s'),
        ura:Array(n).fill('7s'),melds:[buildMeld('kakan','right','9p')]});
      for(const seat of seats)riverAt(v,seat).riichi=true;
      const layout=diagram(v,{slots});
      check(layout);
      assert.ok(layout.winLabel);
      assert.equal(!!layout.uraLabel,uraVisible);
      assert.equal(layout.hits.filter(b=>/^i\d+$/.test(b.key)).length,n);
      assert.equal(layout.hits.filter(b=>/^u\d+$/.test(b.key)).length,uraVisible?n:0);
      assert.equal(layout.hits.some(b=>b.key==='indicators'),slots&&indicatorWall&&n<5);
    }
  }
});

test('empty seats are editor targets only and single rivers retain their tsumogiri marks',()=>{
  for(const view of ['flat','3d']){
    const v=table(view,[0,0,0,0]);
    assert.deepEqual(diagram(v),diagram({...v,riverVisible:false,fourRivers:false}));
    const slots=diagram(v,{slots:true}).hits.filter(b=>b.key==='river');
    assert.deepEqual(slots.map(b=>b.seat),seats);
    for(const riverRotated of [false,true]){
      const one=table(view,[10,9,7,6],riverRotated);
      one.fourRivers=false;
      const dark=diagram(one).pieces.filter(b=>b.tsumogiri);
      assert.deepEqual(dark.map(p=>p.code),one.tsumogiri.map(i=>one.river[i]));
      assert.equal(diagram(one).hits.some(b=>b.seat!==undefined),false);
    }
  }
});
