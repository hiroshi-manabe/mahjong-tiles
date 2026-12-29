import test from 'node:test';
import assert from 'node:assert/strict';
import {tileW,tileH,buildMeld,meldLayout,diagram} from './layout.mjs';
import {tileOrder,sortRow} from './row.mjs';

const base={hand:[],draw:null,melds:[],back:'blue',bg:'transparent',riichi:false};
const sources=['left','across','right'];
const kinds=['chi','pon','daiminkan','kakan','ankan'];
const center=b=>b.x+b.w/2;
const inside=(a,b)=>a.x>=b.x&&a.y>=b.y&&a.x+a.w<=b.x+b.w&&a.y+a.h<=b.y+b.h;

function checkGeometry(model,options){
  const {pieces,hits,w,h}=diagram(model,options);
  const frame={x:0,y:0,w,h};
  assert.ok(w>0&&h>0);
  for(const boxes of [pieces,hits]){
    for(const [i,a] of boxes.entries()){
      assert.ok(a.w>0&&a.h>0&&inside(a,frame),'Clipped '+JSON.stringify(a));
      for(const b of boxes.slice(i+1)){
        assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,
          'Overlap '+JSON.stringify([a,b]));
      }
    }
  }
  assert.equal(new Set(hits.map(b=>b.key)).size,hits.length);
  for(const p of pieces){
    if(p.code==='stick')continue;
    assert.equal(hits.filter(b=>!b.empty&&inside(p,b)).length,1,'Missing hit region for '+p.code);
    assert.deepEqual([p.w,p.h],p.angle?[tileH,tileW]:[tileW,tileH]);
  }
  return {pieces,hits,w,h};
}

test('chi keeps the called rank on the left, including a high or red five',()=>{
  for(const suit of 'mps')for(let start=1;start<=7;start++)for(let n=start;n<=start+2;n++){
    const meld=buildMeld('chi','right',n+suit,start);
    assert.equal(meld.from,'left');
    assert.equal(meld.tiles[0],n+suit);
    assert.deepEqual(meld.tiles.slice().sort(),[start,start+1,start+2].map(i=>i+suit));
    assert.deepEqual(meldLayout(meld,'yellow').boxes.map(b=>b.angle),[-1,0,0]);
  }
  assert.deepEqual(buildMeld('chi','left','0p-dotted',3).tiles,['0p-dotted','3p','4p']);
  assert.equal(buildMeld('chi','left','1z',1),null);
  assert.equal(buildMeld('chi','left','8s',3),null);
});

test('pon and kan point to the supplier, with added tiles stacked above the call',()=>{
  for(const kind of ['pon','daiminkan','kakan'])for(const [i,source] of sources.entries()){
    const called=kind==='daiminkan'&&source==='right'?3:i;
    const meld=buildMeld(kind,source,'0m');
    const {boxes,h}=meldLayout(meld,'blue');
    const angle=source==='right'?1:-1;
    assert.equal(boxes[called].code,'0m');
    for(const [n,p] of boxes.entries()){
      const extra=kind==='kakan'&&n===3;
      assert.equal(p.angle,n===called||extra?angle:0);
      assert.equal(p.y+p.h,extra?boxes[called].y:0);
      if(extra)assert.equal(p.x,boxes[called].x);
    }
    assert.equal(h,kind==='kakan'?2*tileW:tileH);
  }
});

test('concealed kan exposes its middle faces, including red, and hides both ends',()=>{
  const meld=buildMeld('ankan','left','0s-dotted');
  for(const back of ['yellow','blue','green','sky','black']){
    const {boxes}=meldLayout(meld,back);
    assert.deepEqual(boxes.map(p=>p.code),[back,'0s-dotted','5s',back]);
    assert.ok(boxes.every(p=>p.angle===0));
  }
});

test('sorting keeps a red five before a regular five of the same suit',()=>{
  assert.deepEqual(['6m','0m','5m','1p','4m'].sort((a,b)=>tileOrder(a)-tileOrder(b)),
    ['4m','0m','5m','6m','1p']);
});

test('empty concealed and draw positions reserve space only in the editor',()=>{
  for(const [count,capacity] of [13,10,7,4,1].entries()){
    const melds=Array.from({length:count},(_,i)=>buildMeld(['kakan','pon','ankan','daiminkan'][i],'right','3s'));
    for(const length of [0,capacity-1,capacity])for(const draw of [null,'7z']){
      for(const riichi of [false,true]){
        const hand=Array(length).fill('2p'),model={...base,hand,draw,riichi,melds};
        const edit=checkGeometry(model,{slots:true}),compact=checkGeometry(model);
        const {pieces,hits}=edit;
        const missing=Array.from({length:capacity-length},(_,i)=>'empty'+(length+i));
        if(!draw)missing.push('draw');
        assert.deepEqual(hits.filter(b=>b.empty).map(b=>b.key),missing);
        assert.equal(hits[capacity].key,'draw');
        assert.equal(hits[capacity].x-hits[capacity-1].x-tileW,44);
        if(riichi)assert.ok(pieces.find(p=>p.code==='stick').y+42<hits[0].y);
        assert.deepEqual(pieces.map(p=>p.code),compact.pieces.map(p=>p.code));
        assert.ok(compact.hits.every(b=>!b.empty));
        if(!missing.length)assert.deepEqual(edit,compact);
        else assert.ok(compact.w<edit.w);
      }
    }
  }
});

test('riichi adds only a centered stick and leaves the hand and draw upright',()=>{
  for(const view of ['flat','3d'])for(const length of [0,1,2,3,13])for(const draw of [null,'1z']){
    const hand=Array(length).fill('4p');
    const model={...base,view,hand,draw,riichi:true};
    const {pieces,hits,w,h}=diagram(model);
    const stick=pieces.find(p=>p.code==='stick');
    assert.equal(center(stick),w/2);
    const row=pieces.filter(p=>p.code!=='stick');
    assert.equal(pieces.length,hand.length+Number(!!draw)+1);
    assert.equal(hits.length,row.length);
    assert.ok(row.every(p=>p.angle===0));
    if(row.length){
      assert.equal(row[0].x+row.at(-1).x+tileW,w);
      assert.equal(row[0].y,stick.y+stick.h+26);
    }else assert.equal(h,stick.h+12);
    if(draw&&length)assert.ok(row.at(-1).x>row.at(-2).x+tileW);
  }
});

test('the stick follows river rotation without changing the tiles or the sideways marker',()=>{
  for(const view of ['flat','3d'])for(const riverRotated of [false,true])for(const riverRiichi of [null,2]){
    const model={...base,view,hand:['1z','2z'],river:['1p','2p','3p'],riverVisible:true,riverRotated,riverRiichi};
    for(const slots of [false,true]){
      const before=diagram(model,{slots}),after=diagram({...model,riichi:true},{slots});
      // In a compact image the stick may be wider than either row.
      const river=layout=>layout.pieces.filter(p=>p.code.endsWith('p')).map(p=>({...p,x:p.x-layout.w/2,
        y:p.y-(riverRotated?layout.h-before.h:0)}));
      assert.deepEqual(river(after),river(before));
      assert.equal(river(after).filter(p=>p.angle%2).length,Number(riverRiichi!==null));
      assert.deepEqual(after.hits.map(p=>p.key),before.hits.map(p=>p.key));
      assert.equal(after.pieces.length,before.pieces.length+1);
      assert.equal(after.h-before.h,(view==='3d'?46:42)+26);
      const stick=after.pieces.find(p=>p.code==='stick');
      const row=after.pieces.filter(p=>p.code.endsWith('p'));
      if(riverRotated)assert.equal(stick.y+stick.h+26,Math.min(...row.map(b=>b.y)));
      else assert.ok(stick.y>Math.max(...row.map(b=>b.y+b.h)));
      assert.equal(center(stick),after.w/2);
    }
  }
});

test('all meld types fit with short rows and up to four calls without overlapping hits or artwork',()=>{
  for(const type of kinds)for(const from of sources)for(const bg of ['transparent','felt','white']){
    const m=buildMeld(type,from,'5p',4);
    for(const count of [1,2,3,4])for(const length of [0,13-3*count]){
      const hand=Array(length).fill('9m');
      const melds=[m,...Array.from({length:count-1},(_,i)=>buildMeld(kinds[i+1],sources[i],'1z'))];
      for(const riichi of [false,true]){
        const {hits}=checkGeometry({...base,hand,draw:length?'8s':null,melds,riichi,bg});
        for(const [i,group] of melds.entries()){
          const region=hits.find(p=>p.key==='m'+i);
          assert.equal(region.w,meldLayout(group,base.back).w);
        }
      }
    }
  }
});

const discards=['1z','9m','3z','1p','2s','8p','9s','7m','6s','3p','4m','9p'];

test('hidden and empty rivers leave no space in the exported hand',()=>{
  for(const view of ['flat','3d']){
    const v={...base,hand:['5p'],view};
    const hidden={...v,riverVisible:false,river:discards,riverRiichi:10,riverRotated:true};
    const empty={...v,riverVisible:true,river:[]};
    assert.deepEqual(diagram(hidden),diagram(v));
    assert.deepEqual(diagram(hidden,{slots:true}),diagram(v,{slots:true}));
    assert.deepEqual(diagram(empty),diagram(v));
    assert.ok(diagram(empty,{slots:true}).hits.some(b=>b.key==='river'&&b.empty));
    const solo=diagram({...v,riverVisible:true,river:['4m'],riverRiichi:0,riverRotated:true});
    const sideways=solo.pieces.find(p=>p.code==='4m');
    assert.equal(sideways.y,6);
    assert.equal(center(sideways),solo.w/2);
  }
});

test('turn the complete river, including the riichi tile and the short row, while preserving discard order',()=>{
  for(const view of ['flat','3d'])for(const river of [discards,discards.slice(0,11)]){
    const model={...base,view,hand:['5z'],riichi:true,river,riverVisible:true,riverRiichi:10};
    const upright=diagram(model),rotated=diagram({...model,riverRotated:true});
    const getRiver=layout=>layout.pieces.filter(b=>river.includes(b.code));
    const row=getRiver(upright),opposite=getRiver(rotated);
    const bottom=Math.max(...row.map(b=>b.y+b.h));
    const stick=rotated.pieces.find(b=>b.code==='stick');
    const far=Math.min(...opposite.map(b=>b.y));
    assert.ok(bottom<upright.pieces.find(b=>b.code==='stick').y);
    assert.ok(stick.y+stick.h<far);
    assert.equal(center(stick),rotated.w/2);
    assert.deepEqual(rotated.pieces.find(b=>b.code==='5z'),upright.pieces.find(b=>b.code==='5z'));
    const discardHits=rotated.hits.filter(b=>b.key.startsWith('r'));
    assert.deepEqual(discardHits.map(b=>b.key),river.map((_,i)=>'r'+i));
    assert.equal(discardHits[0].x+tileW,rotated.w-6);
    assert.equal(discardHits[0].x,discardHits[6].x);
    assert.ok(discardHits[0].y>discardHits[6].y);
    for(const [i,code] of river.entries()){
      const a=row.find(p=>p.code===code),b=opposite.find(p=>p.code===code);
      assert.equal(a.angle,i===10?-1:0);
      assert.equal(b.angle,a.angle+2);
      assert.equal(a.x+b.x+b.w,rotated.w);
      assert.equal(a.y+b.y+b.h,bottom+far);
      assert.ok(inside(discardHits[i],b));
    }
  }
});

test('joined rows place the draw alongside occupied tiles, keeping empty positions and meld gaps independent',()=>{
  for(const view of ['flat','3d'])for(const slots of [false,true])for(const n of [0,3,10]){
    const melds=[buildMeld('pon','left','2p')];
    const v={...base,view,hand:Array(n).fill('3m'),draw:'1m',melds,separateDraw:false};
    const hits=()=>diagram(v,{slots}).hits;
    const byKey=key=>hits().find(b=>b.key===key);
    assert.equal(byKey('draw').x,n*tileW+6);
    assert.equal(byKey('m0').x,(slots?11:n+1)*tileW+82+6);
    sortRow(v);
    assert.equal(hits()[0].key,'draw');
    assert.equal(byKey('m0').x,(slots?11:n+1)*tileW+82+6);
    v.separateDraw=true;
    const width=(slots?10:n)*tileW;
    assert.equal(byKey('draw').x,width+(width?44:0)+6);
    assert.equal(byKey('m0').x,byKey('draw').x+tileW+82);
  }
});

test('winning hands lay the entire row down and separate the labeled final tile before the melds',()=>{
  const melds=[buildMeld('pon','across','7z'),buildMeld('ankan','left','1s')];
  const hand=['2m','3m','4m','4p','0p','6p','8s'];
  for(const win of ['tsumo','ron'])for(const view of ['flat','3d'])for(const slots of [false,true]){
    const v={...base,win,view,hand,draw:'8s',melds,separateDraw:false,drawIndex:2};
    const {pieces,hits,winLabel,w,h}=diagram(v,{slots});
    assert.deepEqual(pieces.slice(0,8).map(p=>p.code),[...hand,v.draw]);
    assert.ok(pieces.every(p=>!p.standing));
    const drawn=hits.find(b=>b.key==='draw');
    assert.equal(drawn.x,hits[6].x+tileW+44);
    assert.equal(drawn.h,view==='3d'?184:160);
    assert.equal(hits.find(b=>b.key==='m0').x,drawn.x+tileW+82);
    assert.equal(pieces[9].angle,-1);
    assert.deepEqual(pieces.slice(-4).map(p=>p.code),['blue','1s','1s','blue']);
    assert.ok(inside(winLabel,{x:0,y:0,w,h}));
    assert.equal(center(winLabel),center(drawn));
    assert.ok(drawn.y+drawn.h<winLabel.y);
    const empty=diagram({...v,draw:null,drawIndex:null},{slots});
    assert.equal(empty.winLabel,undefined);
    assert.equal(empty.hits.some(b=>b.key==='draw'&&b.empty),slots);
  }
});

test('one to five labeled indicators stay separate and face up, without shifting the river or the stick',()=>{
  for(const view of ['flat','3d'])for(const slots of [false,true])for(const riverRotated of [false,true]){
    for(const n of [0,1,13])for(const count of [1,2,5]){
      const v={...base,view,hand:Array(n).fill('2m'),riichi:true,riverVisible:true,riverRotated,
        river:discards,riverRiichi:10,indicators:['4p','0p-dotted','5z','6z','7z'].slice(0,count)};
      const layout=diagram(v,{slots}),{indicatorLabel:label,hits,pieces,w,h}=layout;
      const frame={x:0,y:0,w,h};
      assert.ok(inside(label,frame));
      for(const b of [...pieces,...hits])assert.ok(inside(b,frame));
      const indicators=hits.filter(b=>b.key.startsWith('i'));
      assert.equal(indicators.length,count);
      assert.equal(center(label),(indicators[0].x+indicators.at(-1).x+tileW)/2);
      for(const [i,box] of indicators.entries()){
        assert.equal(box.key,'i'+i);
        assert.ok(box.y+box.h<label.y);
        const tile=pieces.find(p=>inside(p,box));
        assert.equal(tile.code,v.indicators[i]);
        assert.equal(tile.angle,0);
        assert.ok(!tile.standing);
      }
      if(n||slots){
        const plain=diagram({...v,indicators:[]},{slots});
        const upper=layout=>layout.pieces.filter(p=>p.code==='stick'||discards.includes(p.code));
        assert.deepEqual(upper(layout),upper(plain));
        const riverHits=layout=>layout.hits.filter(b=>b.key.startsWith('r'));
        assert.deepEqual(riverHits(layout),riverHits(plain));
      }
    }
  }
});

test('only standing hand tiles use the low angle, with rear tiles painted before their neighbors',()=>{
  const melds=[buildMeld('kakan','right','0m'),buildMeld('ankan','left','1s')];
  const model={...base,view:'3d',hand:['5p'],draw:'8s',melds,riichi:true,
    river:discards,riverVisible:true,riverRotated:true,riverRiichi:10};
  const {view,pieces}=diagram(model);
  assert.equal(view,'3d');
  assert.deepEqual(pieces.filter(p=>p.standing).map(p=>p.code),['5p','8s']);
  for(const p of pieces){
    const dimensions=p.code==='stick'?[396,46]:p.standing?[120,183]:p.angle%2?[160,147.5]:[120,184];
    assert.deepEqual([p.w,p.h],dimensions);
  }
  assert.equal(pieces.filter(p=>p.code==='blue').length,2);
  const stack=pieces.filter(p=>p.code==='0m'||p.code==='5m').filter(p=>p.angle===1);
  assert.equal(stack[0].x,stack[1].x);
  assert.equal(stack[0].y+stack[0].h-stack[1].y,39);
  const rear=pieces.findIndex(p=>p.code==='9s'),front=pieces.findIndex(p=>p.code==='1z');
  assert.ok(rear<front);
  assert.equal(pieces[rear].y+pieces[rear].h-pieces[front].y,39);
});

test('river hits never overlap or clip, including the next position in partial rows',()=>{
  for(const view of ['flat','3d'])for(const riverRotated of [false,true])for(let n=0;n<=24;n++){
    const model={...base,view,riverVisible:true,riverRotated,hand:['6m'],river:Array(n).fill('3s'),
      riverRiichi:n?n-1:null};
    for(const slots of [false,true]){
      const {w,h,pieces,hits}=diagram(model,{slots});
      assert.equal(hits.some(b=>b.key==='river'&&b.empty),slots&&(!n||n%6!==0));
      for(const b of [...pieces,...hits])assert.ok(inside(b,{x:0,y:0,w,h}));
      for(const [i,a] of hits.entries())for(const b of hits.slice(i+1)){
        assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y);
      }
    }
  }
});
