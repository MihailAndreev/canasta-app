import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDeck, createRoundState, dealRound, shuffleDeck, applyAction,
  assertState, indexCardZones, getCard, isRedThree, isBlackThree, isNatural,
  isWild, validateMeld, openingStatus, settleRound, nextRound, bonus, points,
} from '../../src/engine/index.js';

const deck=createDeck();
const face=r=>deck.filter(id=>getCard(id).rank===String(r));
const h=r=>'D1:H:'+r;
const A=face('A'), W=[...face(2),...face('JOKER')], blacks=deck.filter(isBlackThree);
const set=cards=>({kind:'SET',cards}), run=cards=>({kind:'RUN',cards}), wild=cards=>({kind:'WILD_ONLY',cards});
const meld=m=>({type:'MELD',meld:m});
const add=(m,cardIds,side='END')=>({type:'ADD_TO_MELD',meldId:m.id,cardIds,side});
const discard=cardId=>({type:'DISCARD',cardId});
const take=(keyKind,keyCardIds,extra={})=>({type:'TAKE',keyKind,keyCardIds,...extra});
function fixture(hand,{opened=false,score=0,pile=[],table=[],reds=[],partner=[],opponent=[],draw=false}={}) {
  const s=createRoundState({deck,dealerSeat:3,matchScores:[score,0]});
  s.players[0].hand=[...hand];
  s.players[0].redThrees=[...reds];
  s.players[2].hand=[...partner];
  s.players[1].hand=[...opponent];
  s.teams[0].opened=opened;
  s.teams[0].melds=table.map((m,i)=>({...m,id:'existing'+i}));
  s.discardPile=[...pile];
  const used=[...hand,...reds,...partner,...opponent,...pile,...table.flatMap(m=>m.cards)];
  assert.equal(new Set(used).size,used.length,'fixture overlap');
  s.stock=deck.filter(id=>!used.includes(id));
  s.phase=draw?'DRAW':'PLAY';
  s.turn={acquisition:draw?null:'STOCK'};
  assertState(s);
  return s;
}
function step(s,a,error) {
  const before=structuredClone(s), cmd={actorSeat:s.currentSeat,...a};
  const out=applyAction(s,cmd);
  assert.deepEqual(s,before,'source mutated');
  assert.equal(indexCardZones(out.state).size,110);
  if(error) {
    assert.equal(out.ok,false);
    assert.equal(out.code,error);
    assert.strictEqual(out.state,s);
  } else {
    assert.equal(out.ok,true,JSON.stringify(out));
    assert.notStrictEqual(out.state,s);
  }
  return out.state;
}

test('GR-028,031,033,037,038,086–091: legal combinations, actual settlement separates card value from bonus',()=>{
  const examples=[
    [set(A.slice(0,7)),140,1000],
    [run(['A','K','Q','J',10,9,8].map(h)),70,500],
    [set(face(7).slice(0,7)),35,500],
    [set(face(7)),40,500],
    [set([...A.slice(0,4),...W.slice(0,3)]),140,500],
    [run([h(4),h(5),h(6),W.find(id=>getCard(id).suit==='C'),h(8),h(9),h(10)]),55,300],
    [wild([...W.slice(8,12),...W.slice(0,3)]),260,1500],
    [wild([...W.slice(8,11),...W.slice(0,4)]),230,1000],
    [run([5,6,7,8,9,10,'J'].map(h)),45,500],
    [set([...A.slice(0,3),W[0],...A.slice(3,5),W[1]]),140,500],
  ];
  for (const [m,M,B] of examples) {
    validateMeld(m);
    const spare=deck.find(id=>isNatural(id)&&!m.cards.includes(id));
    const s=step(fixture([...m.cards,spare],{opened:true}),meld(m));
    const end=step(s,discard(spare));
    assert.partialDeepStrictEqual(end.roundEnd.scores[0],{M,B,H:0,R:0,K:0,C:100,delta:M+B+100});
    assert.deepEqual(settleRound(end),end);
  }
});

test('GR-051,053: undo incomplete opening, discard normally, cannot finish without an owned discard',()=>{
  const cards=face(5).slice(0,3), spare=h(4);
  const initial=fixture([...cards,spare]);
  let s=step(initial,meld(set(cards)));
  step(s,discard(spare),'OPENING_THRESHOLD');
  s=step(s,{type:'UNDO'});
  assert.deepEqual(s,initial);
  s=step(s,discard(spare));
  assert.equal(s.teams[0].opened,false);
  assert.equal(s.phase,'DRAW');
  const empty=step(fixture(cards),meld(set(cards)));
  for(const id of deck) step(empty,discard(id),'NOT_OWNED');
  assert.deepEqual(step(empty,{type:'UNDO'}).players[0].hand,cards);
});

test('GR-046,048,049: qualifying opening packages commit only on valid discard',()=>{
  const packages=[
    [7500,[set(face(6).slice(0,3)),set(A.slice(0,3)),run([7,8,9].map(h)),wild(W.slice(0,3))]],
    [0,[wild(W.slice(0,3)),set([...face(6).slice(0,2),W[3]])]],
    [7500,[set(face(7).slice(0,7))]],
  ];
  for(const [score,pkg] of packages){
    const spare=h(4);
    let s=fixture([...pkg.flatMap(m=>m.cards),spare,h(5)],{score});
    for(const m of pkg) s=step(s,meld(m));
    assert.equal(openingStatus(s).status,'READY_TO_OPEN');
    assert.equal(s.teams[0].opened,false);
    s=step(s,discard(spare));
    assert.equal(s.teams[0].opened,true);
    assert.equal(s.phase,'DRAW');
  }
});

test('GR-073: prepend cannot use wrong suit, skip rank, wild, or exceed one hand card across commands',()=>{
  const key=[h(8),h(9)];
  const s=fixture([...key,h(5),h(6),'D1:S:6',W[0],h(4)],{opened:true,draw:true,pile:[h(10),h(7)]});
  const t=step(s,take('RUN',key));
  const m=t.teams[0].melds[0];
  for(const invalid of [[h(5)],['D1:S:6']]) step(t,add(m,invalid,'PREPEND'),'INVALID_MELD');
  step(t,add(m,[W[0]],'PREPEND'),'INVALID_PREPEND');
  const u=step(t,add(m,[h(6)],'PREPEND'));
  step(u,add(m,[h(5)],'PREPEND'),'INVALID_PREPEND');
  assert.deepEqual(step(u,{type:'UNDO'}),t);
});

test('GR-102,103,112: sequential wild melds yield exactly two bonuses; closed first incomplete rejects another',()=>{
  let s=fixture([...W,h(4)],{opened:true});
  s=step(s,meld(wild(W.slice(0,6))));
  step(s,meld(wild(W.slice(7,10))),'UNFINISHED_WILD');
  s=step(s,add(s.teams[0].melds[0],[W[6]]));
  s=step(s,meld(wild(W.slice(7,10))));
  assert.equal(s.teams[0].melds.map(bonus).reduce((a,b)=>a+b),1000);
  s=step(s,add(s.teams[0].melds[1],W.slice(10)));
  const end=step(s,discard(h(4)));
  assert.partialDeepStrictEqual(end.roundEnd.scores[0],{M:460,B:2500,C:100,delta:3060});
});

test('GR-074–077: atomic open+take rollback with valid package but invalid key, undo and discard lock',()=>{
  const k=face('K'), pkg=[set(A.slice(0,3))], low=face(5).slice(0,3);
  const s=fixture([...pkg[0].cards,...k.slice(0,2),...low],{draw:true,pile:[h(4),k[2]]});
  step(s,take('SET',[k[0],low[0]],{openingPackage:pkg}),'INVALID_KEY');
  const t=step(s,take('SET',k.slice(0,2),{openingPackage:pkg}));
  assert.deepEqual(t.stock,s.stock);
  assert.equal(openingStatus(t).total,60);
  const u=step(t,meld(set(low)));
  assert.deepEqual(step(u,{type:'UNDO'}),t);
  const v=step(t,discard(h(4)));
  assert.equal(v.teams[0].opened,true);
  step(v,{type:'UNDO'},'WRONG_PHASE');
});

// Independent settlement oracle: values and signs from RUL-08, no score.js helpers.
const rankValue={4:5,5:5,6:5,7:5,8:5,9:5,10:10,J:10,Q:10,K:10,A:20,2:20,JOKER:50,3:0};
const value=cards=>cards.reduce((v,id)=>v+rankValue[getCard(id).rank],0);
function oracle(s,t) {
  const canastas=t.melds.filter(m=>m.cards.length>=7);
  const sign=canastas.length?1:-1;
  let B=0,R=0,K=0,H=0,C=0;
  for(const m of canastas){
    const ranks=m.cards.map(id=>getCard(id).rank);
    if(m.kind==='WILD_ONLY') B+=ranks.filter(r=>r==='JOKER').length>=4?1500:1000;
    else if(m.kind==='SET'&&ranks[0]==='A') B+=ranks.some(r=>r==='2'||r==='JOKER')?500:1000;
    else B+=ranks.some(r=>r==='2'||r==='JOKER')?300:500;
  }
  for(const seat of t.playerSeats){
    const p=s.players[seat], closing=seat===s.roundEnd.closingSeat;
    H+=value(p.hand); R+=100*sign*p.redThrees.length;
    const n=p.hand.filter(isBlackThree).length;
    K+=n===4?(closing&&s.roundEnd.specialBlackThrees?sign*2000:-2000):-100*n;
    C+=closing?100:0;
  }
  const M=value(t.melds.flatMap(m=>m.cards));
  return {M,H,B,R,K,C,delta:sign*M-H+B+R+K+C};
}

test('Integration: seeded bounded rounds with opening, set TAKE, MELD, ADD, UNDO, discard and independent settlement',t=>{
  const counts={DRAW:0,TAKE:0,MELD:0,ADD_TO_MELD:0,UNDO:0,DISCARD:0,ends:0,capped:0};
  function legal(s,a){
    const before=structuredClone(s);
    const out=applyAction(s,{actorSeat:s.currentSeat,...a});
    assert.deepEqual(s,before);
    assert.equal(indexCardZones(out.state).size,110);
    if(!out.ok){assert.strictEqual(out.state,s);return null;}
    counts[a.type]++;
    for(const team of out.state.teams) for(const m of team.melds) validateMeld(m);
    return out.state;
  }
  for(let seed=0;seed<64;seed++){
    let s=dealRound(createRoundState({deck:shuffleDeck(deck,seed+1000),dealerSeat:seed%4}));
    for(let n=0;n<600&&s.phase!=='ROUND_END';n++){
      let p=s.players[s.currentSeat], team=s.teams[p.teamId];
      const top=s.discardPile.at(-1);
      const key=top&&isNatural(top)?p.hand.filter(id=>getCard(id).rank===getCard(top).rank).slice(0,2):[];
      const taken=team.opened&&key.length===2?legal(s,take('SET',key)):null;
      s=taken??legal(s,{type:'DRAW'});
      assert.ok(s);
      if(s.phase==='ROUND_END') break;
      p=s.players[s.currentSeat];team=s.teams[p.teamId];
      for(const r of ['A','K','Q','J','10','9','8','7','6','5','4']){
        p=s.players[s.currentSeat]; team=s.teams[p.teamId];
        const ids=p.hand.filter(id=>getCard(id).rank===r);
        const reserve=p.redThrees.length?0:1;
        const selected=ids.slice(0,Math.max(0,Math.min(ids.length,p.hand.length-reserve)));
        const existing=team.melds.find(m=>m.kind==='SET'&&getCard(m.cards[0]).rank===r);
        const action=existing&&selected.length?add(existing,selected):selected.length>=3?meld(set(selected.slice(0,7))):null;
        if(action) s=legal(s,action)??s;
      }
      p=s.players[s.currentSeat]; team=s.teams[p.teamId];
      const available=p.hand.filter(isWild).slice(0,Math.max(0,p.hand.length-(p.redThrees.length?0:1)));
      const partial=team.melds.find(m=>m.kind==='WILD_ONLY'&&m.cards.length<7);
      if(partial&&available.length) s=legal(s,add(partial,available.slice(0,7-partial.cards.length)))??s;
      else if(available.length>=3) s=legal(s,meld(wild(available.slice(0,7))))??s;
      if(openingStatus(s).pending&&!openingStatus(s).ready) s=legal(s,{type:'UNDO'});
      else if(n%7===0&&s.turn.undo) s=legal(s,{type:'UNDO'});
      p=s.players[s.currentSeat];
      const id=p.hand.find(isBlackThree)??p.hand[(seed*13+n*7)%p.hand.length]??p.redThrees[0];
      assert.ok(id);
      s=legal(s,discard(id)); assert.ok(s);
    }
    if(s.phase!=='ROUND_END'){counts.capped++;continue;}
    counts.ends++;
    for(const team of s.teams){
      const expected=oracle(s,team),actual=s.roundEnd.scores[team.id];
      assert.partialDeepStrictEqual(actual,expected);
      assert.equal(actual.after,actual.before+expected.delta);
      assert.equal(team.matchScore,actual.after);
    }
    assert.deepEqual(settleRound(s),s);
    if(s.roundEnd.winner===null){
      const next=dealRound(nextRound(s,shuffleDeck(deck,seed+2000)));
      assert.equal(next.dealerSeat,(s.dealerSeat+1)%4);
      assert.deepEqual(next.teams.map(t=>t.matchScore),s.teams.map(t=>t.matchScore));
    }
  }
  for(const kind of ['DRAW','TAKE','MELD','ADD_TO_MELD','UNDO','DISCARD']) assert.ok(counts[kind]>0,kind);
  assert.ok(counts.ends>=32,'at least half of seeds must produce a settlement');
  assert.equal(counts.ends+counts.capped,64);
  t.diagnostic(JSON.stringify(counts));
});

test('GR-049,050,110: eight-card placement and pile-dependent seven cannot bypass exact direct opening',()=>{
  const sevens=face(7);
  const s=fixture([...sevens,h(4)],{score:7500});
  const eight=step(s,meld(set(sevens)));
  assert.equal(openingStatus(eight).total,40);
  assert.equal(openingStatus(eight).ready,false);
  step(eight,discard(h(4)),'OPENING_THRESHOLD');
  const top=sevens[6], key=sevens.slice(0,2);
  const p=fixture([...sevens.slice(0,6),h(4)],{score:7500,draw:true,pile:[h(5),top]});
  step(p,take('SET',key),'TEAM_CLOSED');
  step(p,take('SET',key,{openingPackage:[set([...sevens.slice(2,6),top])]}),'INVALID_CARDS');
  step(p,take('SET',key,{openingPackage:[set([...sevens.slice(0,6),top])]}),'INVALID_OPENING');
});

test('GR-017,104: duplicate, foreign, already placed or substituted physical IDs cannot alter melds',()=>{
  const m=set([A[0],A[1],W[0]]);
  const s=fixture([A[2],A[3],h(4)],{opened:true,table:[m]});
  const existing=s.teams[0].melds[0];
  for(const ids of [[A[2],A[2]],[W[0]],[s.stock[0]],['unknown'],[]]) {
    step(s,add(existing,ids),'INVALID_CARDS');
  }
  const extended=step(s,add(existing,[A[2],A[3]]));
  assert.deepEqual(extended.teams[0].melds[0].cards,[...m.cards,A[2],A[3]]);
  assert.ok(extended.teams[0].melds[0].cards.includes(W[0]));
  const restored=step(JSON.parse(JSON.stringify(extended)),{type:'UNDO'});
  assert.deepEqual(restored,s);
});

test('GR-039,040,041: completed wild and mixed canastas reject wild extensions; mixed accepts only matching natural',()=>{
  let s=fixture([h(4),W[7]],{opened:true,table:[wild(W.slice(0,7))]});
  for(const id of s.players[0].hand) step(s,add(s.teams[0].melds[0],[id]),'INVALID_MELD');
  const cards=[...A.slice(0,4),...W.slice(0,3)];
  s=fixture([A[4],W[3],h(4)],{opened:true,table:[set(cards)]});
  step(s,add(s.teams[0].melds[0],[W[3]]),'INVALID_MELD');
  step(s,add(s.teams[0].melds[0],[h(4)]),'INVALID_MELD');
  const u=step(s,add(s.teams[0].melds[0],[A[4]]));
  assert.equal(points(u.teams[0].melds[0].cards),160);
  assert.equal(bonus(u.teams[0].melds[0]),500);
});

test('GR-106,107: exact target tie, subsequent scores fall below target and a further deal remains legal',()=>{
  let s=fixture([h(4)],{score:9900});
  s.teams[1].matchScore=10000;
  const tie=step(s,discard(h(4)));
  assert.deepEqual(tie.teams.map(t=>t.matchScore),[10000,10000]);
  assert.equal(tie.roundEnd.tieBreak,true);
  const next=dealRound(nextRound(tie,deck));
  assert.equal(openingStatus(next).minimum,150);
  // A second settlement fixture models a tie-break round with both teams losing points.
  s=fixture([...A.slice(0,5)],{score:next.teams[0].matchScore,opponent:[...face('K'),...face('Q'),...face('J').slice(0,4)]});
  s.teams[1].matchScore=next.teams[1].matchScore;
  s.phase='ROUND_END';s.turn={acquisition:null};
  s.roundEnd={reason:'STOCK_EXHAUSTED',closingSeat:null,specialBlackThrees:false};
  const below=settleRound(s);
  assert.deepEqual(below.teams.map(t=>t.matchScore),[9900,9800]);
  assert.equal(below.roundEnd.winner,null);
  assert.equal(below.roundEnd.tieBreak,false);
  assert.doesNotThrow(()=>dealRound(nextRound(below,deck)));
});
