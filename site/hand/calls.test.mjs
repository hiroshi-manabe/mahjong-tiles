import test from 'node:test';
import assert from 'node:assert/strict';
import {applyCallPlan,bestMeld,callModel,callSourceSeat,planMeld,proposeMeld} from './calls.mjs';
import {buildMeld} from './layout.mjs';
import {handLimit,parseHandFragment,parseNotation,validHand,withOpponentDefaults} from './state.mjs';

const make=(text,melds=[])=>({...parseNotation(text,melds.length),melds,back:'blue',bg:'transparent',riichi:false});
const count=v=>v.hand.length+Number(!!v.draw)+3*v.melds.length;
const fromRow=(v,type,code)=>proposeMeld(v,type,'across',code);

test('calling directions are relative to the player whose meld is being edited',()=>{
  for(const seat of [0,1,2,3]){
    assert.deepEqual(['left','across','right'].map(from=>callSourceSeat(seat,from)),
      [[3,2,1],[0,3,2],[1,0,3],[2,1,0]][seat]);
  }
});

test('opponents can add and promote a pon without taking tiles from the bottom hand',()=>{
  const v=withOpponentDefaults(make('123456789m555p7s + 0p'));
  v.riverVisible=v.fourRivers=true;
  const before=structuredClone(v);
  for(const seat of [1,2,3]){
    for(const type of ['pon','kakan']){
      const plan=fromRow(callModel(v,seat),type,'5p');
      assert.deepEqual(plan.taken,[]);
      assert.equal(plan.promoted,type==='kakan');
      applyCallPlan(v,seat,plan);
      assert.ok(validHand(v));
      before.opponentMelds[seat-1]=[buildMeld(type,'across','5p')];
      assert.deepEqual(v,before);
    }
  }
});

test('a full two-call hand can become three groups without silently adding tiles',()=>{
  const row=parseHandFragment('#hand1=AboHCBCDTPQbAWVXEkkk');
  const before=structuredClone(row);
  assert.equal(fromRow(row,'pon','8s'),null);
  assert.equal(fromRow(row,'chi','1s'),null);
  const chi=fromRow(row,'chi','3m');
  assert.deepEqual(chi.next.hand,['0p','6p','7p','8s']);
  assert.deepEqual(chi.next.melds[0].tiles,['3m','2m','4m']);
  assert.equal(chi.next.draw,'8s');
  assert.equal(count(chi.next),14);
  assert.deepEqual(row,before);
});

test('calls reuse what is present and only fill free positions',()=>{
  assert.equal(fromRow(make('123456789m12p'),'pon','7z').added,3);
  assert.equal(fromRow(make('123456789m123p'),'pon','7z'),null);
  const result=fromRow(make('123456789m123p'),'pon','1p');
  assert.deepEqual(result.taken,['1p']);
  assert.equal(result.added,2);
  assert.equal(result.next.draw,'3p');
  assert.equal(result.moved,true);
  assert.equal(count(result.next),14);
  const preserved=fromRow(make('23m456p88s + 7z'),'chi','4m');
  assert.deepEqual(preserved.next.hand,['4p','5p','6p','8s','8s']);
  assert.equal(preserved.added,1);
  assert.equal(preserved.next.draw,'7z');
});

test('a draw used for a group can leave a new final tile or a vacancy',()=>{
  const result=fromRow(make('123456789m12p77z + 3p'),'chi','3p');
  assert.equal(result.usedDraw,true);
  assert.equal(result.moved,true);
  assert.equal(result.next.draw,'7z');
  assert.equal(count(result.next),14);
  const short=fromRow(make('888p + 8p'),'ankan','8p');
  assert.equal(short.next.draw,null);
  assert.deepEqual(short.next.hand,[]);
  assert.equal(count(short.next),3);
});

test('existing pon upgrades in place even after the fourth meld',()=>{
  const groups=[buildMeld('ankan','left','1m'),buildMeld('pon','right','0p'),
    buildMeld('chi','left','7s',6),buildMeld('pon','left','7z')];
  const row=make('3s + 0*p',groups);
  const result=bestMeld(row,'kakan','6z');
  assert.equal(result.at,1);
  assert.equal(result.promoted,true);
  assert.equal(result.next.melds.length,4);
  assert.equal(result.next.draw,null);
  assert.deepEqual(result.meld,{type:'kakan',from:'right',tiles:['5p','5p','0p','0p-dotted']});
  assert.deepEqual(result.next.hand,['3s']);
  assert.equal(fromRow(row,'kakan','1s'),null);
  assert.equal(fromRow(row,'pon','3s'),null);
  assert.deepEqual(proposeMeld(row,'kakan','across','5p',1),result);
  const other=fromRow(row,'kakan','7z');
  assert.equal(other.next.draw,'0p-dotted');
  assert.equal(count(other.next),14);
});

test('matching keeps a dotted five in a sequence and visible inside a closed kan',()=>{
  const a=fromRow(make('340*m + 7p'),'chi','3m');
  assert.deepEqual(a.meld.tiles,['3m','4m','0m-dotted']);
  const b=fromRow(make('0*555s'),'ankan','5s');
  assert.deepEqual(b.meld.tiles,['5s','0s-dotted','5s','5s']);
  const c=planMeld(make('0*555s'),buildMeld('ankan','left','5s'),-1,{autoInk:false});
  assert.deepEqual(c.meld.tiles,Array(4).fill('5s'));
});

test('editing an existing meld does not consume unrelated matching tiles',()=>{
  const row=make('22p + 2p',[buildMeld('pon','right','7z')]);
  const result=proposeMeld(row,'pon','left','2p',0);
  assert.deepEqual(result.next.hand,row.hand);
  assert.equal(result.next.draw,row.draw);
  assert.equal(result.next.melds.length,1);
  assert.equal(count(result.next),count(row));
});

test('each offered call fits across all capacities, including kan and draw states',()=>{
  const fallback={chi:'3m',pon:'7z',daiminkan:'4p',kakan:'6z',ankan:'1s'};
  const loose=parseNotation('1234555m00*5p777z').hand;
  for(let m=0;m<=4;m++)for(let n=0;n<=handLimit(m);n++)for(const draw of [null,'2m','7z']){
    const groups=Array.from({length:m},(_,i)=>buildMeld('pon','left',(i+1)+'s'));
    const row={...make('',groups),hand:loose.slice(0,n),draw};
    for(const [kind,k] of Object.entries(fallback)){
      const options=['1m','2m','3m','4m','5m','6m','7m','1s','2s','3s','4s','5p','7z','8s'].map(code=>fromRow(row,kind,code));
      const suggested=bestMeld(row,kind,k);
      assert.equal(!!suggested,options.some(Boolean));
      for(const proposal of [...options,suggested].filter(Boolean)){
        assert.ok(validHand(proposal.next));
        assert.ok(count(proposal.next)<=14);
        assert.equal(proposal.next.hand.length+Number(!!proposal.next.draw)+proposal.taken.length,n+Number(!!draw));
      }
    }
  }
});
