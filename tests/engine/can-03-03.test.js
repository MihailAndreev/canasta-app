import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDeck,createRoundState,assertState,applyAction,validateMeld,validPattern,threshold,
  openingStatus,bonus,points,matchResult,settleRound,nextRound,dealRound,getCard,isBlackThree
} from '../../src/engine/index.js';

const deck=createDeck();
const face=r=>deck.filter(id=>getCard(id).rank===String(r));
const h=r=>'D1:H:'+r, sp=r=>'D1:S:'+r;
const A=face('A'), K=face('K'), W=[...face(2),...face('JOKER')];
const red=h(3), blacks=deck.filter(isBlackThree);
const set=cards=>({kind:'SET',cards}),run=cards=>({kind:'RUN',cards}),wild=cards=>({kind:'WILD_ONLY',cards});
const meld=m=>({type:'MELD',meld:m});
const add=(m,cardIds,side='END')=>({type:'ADD_TO_MELD',meldId:m.id,cardIds,side});
const undo={type:'UNDO'}, discard=cardId=>({type:'DISCARD',cardId});
const take=(keyCardIds,openingPackage,keyKind='SET')=>({type:'TAKE',keyKind,keyCardIds,openingPackage});

function fixture(hand,{opened=false,score=0,pile=[],reds=[],table=[],partner=[],opp=[],otherScore=0}={}) {
  const s=createRoundState({deck,dealerSeat:3,matchScores:[score,otherScore]});
  s.players[0].hand=[...hand];
  s.players[0].redThrees=[...reds];
  s.players[2].hand=[...partner];
  s.players[1].hand=[...opp];
  s.teams[0].opened=opened;
  s.teams[0].melds=table.map((m,i)=>({...m,id:'existing'+i}));
  s.discardPile=[...pile];
  const used=new Set([...hand,...opp,...partner,...pile,...reds,...table.flatMap(m=>m.cards)]);
  s.stock=deck.filter(id=>!used.has(id));
  s.phase=pile.length?'DRAW':'PLAY';
  s.turn={acquisition:pile.length?null:'STOCK'};
  assertState(s);
  return s;
}
function step(s,a,error) {
  const before=structuredClone(s);
  const out=applyAction(s,{actorSeat:s.currentSeat,...a});
  assert.deepEqual(s,before);
  assertState(out.state);
  if (error) {
    assert.equal(out.code,error);
    assert.equal(out.ok,false);
    assert.strictEqual(out.state,s);
  } else assert.equal(out.ok,true,out.message);
  return out.state;
}
const current=s=>s.teams[0].melds[0];
const value=m=>points(m.cards)+bonus(m);

test('GR-018–029 pure set/run, boundaries, suits and immutable direction',()=>{
  validateMeld(set(K.slice(0,3)));
  for (const m of [set(K.slice(0,2)),set([K[0],h('Q'),K[1]]),set(blacks.slice(0,3)),
    run([9,10,'J'].map(h)),run([10,'J','Q'].map(h)),run([6,5,4].map(h)),
    run([h(4),sp(5),h(6)]),run([4,6,7].map(h)),run([h('A'),h('K'),h('Q'),h('J'),h(10),h(9),h(7)])])
    assert.throws(()=>validateMeld(m));
  assert.equal(validateMeld(run([4,5,6].map(h))).direction,'UP');
  assert.equal(validateMeld(run(['A','K','Q'].map(sp))).direction,'DOWN');
  validateMeld(run(['J',10,9].map(h)));
  validateMeld(run([h(4),h(5),W[0],h(7)]));
  assert.equal(bonus(run([5,6,7,8,9,10,'J'].map(h))),500);
  assert.throws(()=>validateMeld(run([h(4),h(5),h(6),h(7),h(8),h(9),h(10),W[0]])));
});

test('GR-030–035,042 exhaustive mixed seven-position oracle, 128 inputs',()=>{
  const expected='NNWNNNN NNNWNNN NNNNWNN NNNNNWN NNNNNNW NNWNNWN NNWNNNW NNNWNNW NNNWWNN NNNNWWN NNNNNWW NNNNWWW'.split(' ');
  for (const first of [false,true]) {
    let count=0;
    for(let i=0;i<128;i++) {
      const p=i.toString(2).padStart(7,'0').replaceAll('0','N').replaceAll('1','W');
      const mixed=p.includes('W') && validPattern(p,first);
      assert.equal(mixed,expected.includes(p)&&(!first||p.startsWith('NNN')),p);
      if (mixed) count++;
    }
    assert.equal(count,first?9:12);
  }
  assert.equal(validPattern('NNW'),true);
  assert.equal(validPattern('NNW',true),false);
});

test('GR-036–041,086–091,094 bonuses, physical rank values and extension',()=>{
  validateMeld(wild(W.slice(0,3)),true);
  const big=wild([...W.slice(8,12),...W.slice(0,3)]);
  const small=wild([...W.slice(8,11),...W.slice(0,4)]);
  assert.deepEqual([value(big),value(small)],[1760,1230]);
  assert.throws(()=>validateMeld(wild(W.slice(0,8))));
  assert.equal(value(set(A.slice(0,7))),1140);
  assert.equal(value(run(['A','K','Q','J',10,9,8].map(sp))),570);
  assert.deepEqual([value(set(face(7).slice(0,7))),value(set(face(7)))],[535,540]);
  assert.equal(value(set([...A.slice(0,4),...W.slice(0,3)])),640);
  assert.equal(value(run([h(4),h(5),h(6),W[0],h(8),h(9),h(10)])),355);
  assert.equal(points([...[4,5,6,7,8,9,10,'J','Q','K','A',2].map(h),W[8]]),160);
});

test('GR-043,044,052 opening boundaries and commit only at discard',()=>{
  assert.deepEqual([-100,2495,2499,2500,4999,5000,7499,7500,10000].map(threshold),[60,60,60,90,90,120,120,150,150]);
  let s=fixture([...A.slice(0,3),h(4),h(5)]);
  assert.equal(step(s,discard(h(4))).teams[0].opened,false);
  s=step(s,meld(set(A.slice(0,3))));
  assert.equal(openingStatus(s).status,'READY_TO_OPEN');
  assert.equal(s.teams[0].opened,false);
  assert.equal(step(s,discard(h(4))).teams[0].opened,true);
});

test('GR-045,047,051,080 incomplete opening blocks discard and close, undo resets',()=>{
  const low=set(face(5).slice(0,3)), mixed=run([h('Q'),h('J'),W[0]]);
  const initial=fixture([...low.cards,...mixed.cards,h(4)]);
  step(initial,meld(mixed),'INVALID_MELD');
  let s=step(step(initial,meld(low)),meld(mixed));
  assert.equal(openingStatus(s).total,55);
  step(s,discard(h(4)),'OPENING_THRESHOLD');
  assert.deepEqual(step(s,undo),initial);
});

test('GR-046,048 multi-meld 150 and wild-first opening',()=>{
  for (const pkg of [[set(face(6).slice(0,3)),set(A.slice(0,3)),run([7,8,9].map(h)),wild(W.slice(0,3))],
    [wild(W.slice(0,3)),set([h(6),sp(6),W[3]])]]) {
    let s=fixture([...pkg.flatMap(m=>m.cards),h(4)],{score:pkg.length===4?7500:0});
    for (const m of pkg) s=step(s,meld(m));
    assert.equal(openingStatus(s).ready,true);
    if(pkg.length===4) assert.equal(openingStatus(s).total,150);
  }
});

test('GR-049,050,053 direct 7 vs 3+4, empty hand can undo',()=>{
  const seven=face(7).slice(0,7);
  const s=fixture([...seven,h(4)],{score:7500});
  assert.equal(openingStatus(step(s,meld(set(seven)))).ready,true);
  let split=step(s,meld(set(seven.slice(0,3))));
  split=step(split,add(current(split),seven.slice(3)));
  step(split,discard(h(4)),'OPENING_THRESHOLD');
  const empty=step(fixture(seven),meld(set(seven)));
  step(empty,discard(seven[0]),'NOT_OWNED');
  assert.deepEqual(step(empty,undo).players[0].hand,seven);
});

test('GR-074–076,110 atomic open + take, no overlap or pile credit, locked undo',()=>{
  const pkg=[set(A.slice(0,3))],key=K.slice(0,2),extra=face(5).slice(0,3);
  const s=fixture([...pkg[0].cards,...key,...extra],{pile:[A[3],K[2]]});
  step(s,take(key,[set(extra)]),'OPENING_THRESHOLD');
  step(s,take(key,[set([K[0],K[1],K[3]])]),'INVALID_OPENING');
  step(s,take([K[0],extra[0]],pkg),'INVALID_KEY');
  const locked=step(s,take(key,pkg));
  assert.equal(locked.teams[0].melds.length,2);
  assert.equal(openingStatus(locked).total,60);
  assert.equal(locked.players[0].hand.includes(A[3]),true);
  step(locked,undo,'NOTHING_TO_UNDO');
  assert.deepEqual(step(step(locked,meld(set(extra))),undo),locked);
  assert.equal(step(locked,discard(A[3])).teams[0].opened,true);
  const six=face(7).slice(0,6);
  const fail=fixture(six,{score:7500,pile:[h(4),face(7)[6]]});
  step(fail,take(six.slice(0,2),[set(six.slice(2))]),'OPENING_THRESHOLD');
});

test('E-07 direct low-value canasta entirely from hand opens with independent key',()=>{
  const cards=face(7).slice(0,7);
  const s=fixture([...cards,...K.slice(0,2)],{score:7500,pile:[h(4),K[2]]});
  const next=step(s,take(K.slice(0,2),[set(cards)]));
  assert.equal(openingStatus(next).ready,true);
  assert.equal(openingStatus(next).total,35);
  assert.equal(step(next,discard(h(4))).roundEnd.scores[0].B,500);
});

test('GR-069,070,071,073,077 prepend from hand and pile, then undo only additions',()=>{
  const key=[h(8),h(9)];
  const s=fixture([...key,h(6),h(4),W[0]],{opened:true,pile:[h(5),h(7)]});
  const locked=step(s,take(key,undefined,'RUN'));
  step(locked,add(current(locked),[W[0]],'PREPEND'),'INVALID_PREPEND');
  step(locked,add(current(locked),[h(5)],'PREPEND'),'INVALID_MELD');
  const a=step(locked,add(current(locked),[h(6)],'PREPEND'));
  const b=step(a,add(current(a),[h(5)],'PREPEND'));
  assert.deepEqual(current(b).cards,[5,6,7,8,9].map(h));
  assert.deepEqual(step(b,undo),locked);
  const both=fixture([...key,h(5),h(6)],{opened:true,pile:[h(4),h(7)]});
  const t=step(both,take(key,undefined,'RUN'));
  step(t,add(current(t),[h(5),h(6)],'PREPEND'),'INVALID_PREPEND');
  const alt=step(both,take([h(5),h(6)],undefined,'RUN'));
  assert.deepEqual(current(step(alt,add(current(alt),key))).cards,[5,6,7,8,9].map(h));
});

test('GR-072 mirrored DOWN prepend, same turn only',()=>{
  const key=[sp('J'),sp(10)];
  const s=fixture([...key,h(5)],{opened:true,pile:[sp('A'),sp('K'),sp('Q')]});
  const t=step(s,take(key,undefined,'RUN'));
  const u=step(t,add(current(t),[sp('A'),sp('K')],'PREPEND'));
  assert.deepEqual(current(u).cards,['A','K','Q','J',10].map(sp));
  const later=fixture([sp('K')],{opened:true,table:[current(t)]});
  step(later,add(current(later),[sp('K')],'PREPEND'),'INVALID_PREPEND');
});

test('GR-102–104,111 sequential wild combinations, overlap by face only',()=>{
  let s=fixture(W,{opened:true});
  s=step(s,meld(wild(W.slice(0,4))));
  step(s,meld(wild(W.slice(7,10))),'UNFINISHED_WILD');
  s=step(s,add(current(s),W.slice(4,7)));
  step(s,add(current(s),[W[7]]),'INVALID_MELD');
  s=step(s,meld(wild(W.slice(7))));
  assert.equal(s.teams[0].melds.length,2);
  const a=run([4,5,6,7].map(h)),b=run(['D2:H:6','D2:H:7',h(8),h(9)]);
  const t=step(fixture([...a.cards,...b.cards],{opened:true}),meld(a));
  step(t,meld(a),'INVALID_CARDS');
  assert.equal(step(t,meld(b)).teams[0].melds.length,2);
  const mixed=step(fixture([h(4),h(5),W[0],h(6)],{opened:true}),meld(run([h(4),h(5),W[0]])));
  step(mixed,add(current(mixed),[h(6)]),'INVALID_MELD');
});

test('GR-078,079,081–085,105 closing, four black threes and separate bonus',()=>{
  for (const table of [[],[set(A.slice(0,7))]]) {
    const sign=table.length?1:-1;
    for(const fromTable of [false,true]) {
      const s=fixture(fromTable?blacks:[...blacks,h(4)],{opened:true,table,reds:fromTable?[red]:[]});
      const end=step(s,discard(fromTable?red:h(4)));
      const r=end.roundEnd.scores[0];
      assert.equal(r.K,sign*2000);
      assert.equal(r.C,100);
      assert.equal(r.R,0);
      assert.equal(r.delta,(table.length?1140:0)+sign*2000+100);
      assert.deepEqual(settleRound(end),end);
    }
    const p=step(fixture([h(4)],{opened:true,table,partner:blacks}),discard(h(4)));
    assert.equal(p.roundEnd.scores[0].K,-2000);
    assert.equal(p.roundEnd.scores[0].C,100);
  }
});

test('GR-092,093 exact signed score breakdowns',()=>{
  const hand=[...A.slice(0,4),W[8]];
  const s=fixture(hand,{opened:true,reds:[red],table:[wild(W.slice(0,6))]});
  s.phase='ROUND_END';s.turn={acquisition:null};
  s.roundEnd={reason:'STOCK_EXHAUSTED',closingSeat:null,specialBlackThrees:false};
  assert.equal(settleRound(s).roundEnd.scores[0].delta,-350);
  const t=fixture([h(4)],{opened:true,reds:[red],partner:[W[0],blacks[0]],
    table:[set(face('K').slice(0,7)),set(A.slice(0,5)),set(face('Q').slice(0,3))]});
  assert.equal(step(t,discard(h(4))).roundEnd.scores[0].delta,780);
});

test('GR-007,098–101,106,107 winner, tie and next round rotation',()=>{
  for(const [a,b,winner,tieBreak] of [[10200,9800,0,false],[10200,10500,1,false],
    [10200,10200,null,true],[9995,9990,null,false],[10000,10000,null,true],[9900,9800,null,false]])
    assert.deepEqual(matchResult([a,b]),{winner,tieBreak});
  const end=step(fixture([h(4)],{score:9900,otherScore:10000}),discard(h(4)));
  const next=dealRound(nextRound(end,deck));
  assert.equal(next.dealerSeat,0);
  assert.equal(next.currentSeat,1);
  assert.equal(next.roundNumber,2);
  assert.deepEqual(next.teams.map(t=>threshold(t.matchScore)),[150,150]);
  assert.throws(()=>nextRound(step(fixture([h(4)],{score:9900}),discard(h(4))),deck));
});

test('GR-010,016,020,026,027,040,041 DRAW, optional plays, undo and discard across a real turn',()=>{
  const s=fixture([...A,h(4),h(5),h(6),h(7),h(8),h(9),h(10),h('J'),W[0]],{opened:true,pile:[red]});
  const drawn=step(s,{type:'DRAW'});
  let t=step(drawn,meld(set(A.slice(0,7))));
  step(t,add(current(t),[W[0]]),'INVALID_MELD');
  t=step(t,add(current(t),A.slice(7)));
  assert.equal(bonus(current(t)),1000);
  t=step(t,meld(run([5,6,7].map(h))));
  const m=t.teams[0].melds[1];
  step(t,add(m,[h(4)],'PREPEND'),'INVALID_PREPEND');
  t=step(t,add(m,[8,9,10,'J'].map(h)));
  assert.deepEqual(step(t,undo),drawn);
  const end=step(t,discard(h(4)));
  assert.equal(end.currentSeat,1);
  assert.equal(end.phase,'DRAW');
  step(end,undo,'WRONG_PHASE');
  const u=fixture([h('J'),W[0]],{opened:true,table:[run([4,5,6,7,8,9,10].map(h))]});
  assert.equal(bonus(current(step(u,add(current(u),[h('J')])))),500);
  step(u,add(current(u),[W[0]]),'INVALID_MELD');
});

test('GR-070 multiple pile cards prepended in final order, GR-085 individual black penalties',()=>{
  const key=[h(8),h(9)];
  const s=fixture([...key,h(4)],{opened:true,pile:[h(6),h(5),h(7)]});
  const locked=step(s,take(key,undefined,'RUN'));
  const next=step(locked,add(current(locked),[h(5),h(6)],'PREPEND'));
  assert.deepEqual(current(next).cards,[5,6,7,8,9].map(h));
  for (let n=1;n<4;n++) {
    const end=step(fixture([h(4)],{partner:blacks.slice(0,n)}),discard(h(4)));
    assert.equal(end.roundEnd.scores[0].K,-100*n);
  }
});

test('GR-079,081,082 exposed reds change sign, closing red is excluded',()=>{
  const low=set(face(7).slice(0,3));
  const end=step(fixture([h(4)],{opened:true,reds:[red],table:[low]}),discard(h(4)));
  assert.equal(end.roundEnd.scores[0].delta,-15);
  const win=step(fixture([],{opened:true,reds:[red,'D2:H:3'],table:[set(A.slice(0,7))]}),discard(red));
  assert.equal(win.roundEnd.scores[0].delta,1340);
  const normal=step(fixture([h(4)],{reds:[red]}),discard(red));
  assert.equal(normal.roundEnd,null);
});
