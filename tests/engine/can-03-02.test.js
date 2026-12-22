import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDeck, createRoundState, assertState, isRedThree, getCard, applyAction,
  ACTION, PHASE, ACQUISITION, ROUND_END_REASON, shuffleDeck, dealRound,
} from '../../src/engine/index.js';

const c=(n,s,r)=>`D${n}:${s}:${r}`;
const j=n=>`JOKER:${n}`;
const all=createDeck();
const other=c(1,'S','A'), spare=c(2,'S','A');
const red=c(1,'H','3'), red2=c(2,'D','3'), black=c(1,'S','3');
const blackThrees=all.filter(id=>getCard(id).rank==='3'&&!isRedThree(id));
const stockBottom=c(1,'C','4');
const draw=(actorSeat=0)=>({type:ACTION.DRAW,actorSeat});
const discard=(cardId,actorSeat=0)=>({type:ACTION.DISCARD,actorSeat,cardId});
const take=(keyKind,keyCardIds,extra={},actorSeat=0)=>({type:ACTION.TAKE,actorSeat,keyKind,keyCardIds,...extra});
const setKey=[c(1,'C','K'),c(2,'S','K')], setTop=c(1,'H','K');
const filler=c(1,'D','8');

/**
 * Partial scenario made into a complete, conservation-valid 110-card state.
 * If stock is explicit, put unspecified cards in a non-current player's hand
 * or red-three zone. Otherwise place them below the requested stock tops.
 */
function fixture({hands={},reds={},melds={},discardPile=[],stock,stockTops=[],
  opened=[true,true],phase=PHASE.DRAW,seat=0,block=0}={}) {
  const s=createRoundState({deck:all,dealerSeat:3});
  s.phase=phase;s.currentSeat=seat;s.turn={acquisition:phase===PHASE.PLAY?ACQUISITION.STOCK:null};
  s.redThreeBlockRemaining=block;s.discardPile=[...discardPile];
  s.players.forEach(p=>{p.hand=[...(hands[p.seat]??[])];p.redThrees=[...(reds[p.seat]??[])];});
  s.teams.forEach(t=>{t.opened=opened[t.id];t.melds=structuredClone(melds[t.id]??[]);});
  const used=[...s.discardPile,...s.players.flatMap(p=>[...p.hand,...p.redThrees]),
    ...s.teams.flatMap(t=>t.melds.flatMap(m=>m.cards)),...(stock??stockTops)];
  assert.equal(new Set(used).size,used.length,'fixture contains duplicate ID');
  const rest=all.filter(id=>!used.includes(id));
  if (stock!==undefined) {
    s.stock=[...stock];
    const otherPlayer=s.players[(seat+3)%4];
    otherPlayer.hand.push(...rest.filter(id=>!isRedThree(id)));
    otherPlayer.redThrees.push(...rest.filter(isRedThree));
  } else s.stock=[...rest,...stockTops];
  assertState(s);
  return s;
}

function accepted(s,a) {
  const before=structuredClone(s);
  const out=applyAction(s,a);
  assert.equal(out.ok,true,JSON.stringify({code:out.code,message:out.message}));
  assert.notStrictEqual(s,out.state);
  assert.deepEqual(s,before);
  assertState(out.state);
  return out.state;
}
function rejected(s,a,code) {
  const before=structuredClone(s);
  const out=applyAction(s,a);
  assert.equal(out.ok,false);
  assert.equal(out.code,code);
  assert.strictEqual(out.state,s);
  assert.deepEqual(s,before);
  assertState(s);
}

test('GR-008 DRAW then TAKE, and double DRAW, are rejected without mutation',()=>{
  let s=fixture({hands:{0:[...setKey,other]},discardPile:[filler,setTop],stockTops:[spare]});
  s=accepted(s,draw());
  assert.equal(s.phase,PHASE.PLAY);
  assert.equal(s.turn.acquisition,ACQUISITION.STOCK);
  assert.equal(s.players[0].hand.at(-1),spare);
  rejected(s,take('SET',setKey),'WRONG_PHASE');
  rejected(s,draw(),'WRONG_PHASE');
});

test('GR-009/054 valid set TAKE then DRAW and repeat TAKE are rejected',()=>{
  let s=fixture({hands:{0:[...setKey,other]},discardPile:[filler,setTop]});
  const stock=[...s.stock];
  s=accepted(s,take('SET',setKey));
  assert.equal(s.phase,PHASE.PLAY);
  assert.equal(s.turn.acquisition,ACQUISITION.PILE);
  assert.deepEqual(s.stock,stock);
  assert.deepEqual(s.discardPile,[]);
  assert.deepEqual(s.players[0].hand,[other,filler]);
  assert.deepEqual(s.teams[0].melds[0].cards,[...setKey,setTop]);
  rejected(s,draw(),'WRONG_PHASE');
  rejected(s,take('SET',setKey),'WRONG_PHASE');
});

test('GR-010/011: draw, discard exactly one, advance; no discard before draw',()=>{
  let s=fixture({hands:{0:[other]},discardPile:[filler],stockTops:[spare]});
  rejected(s,discard(other),'WRONG_PHASE');
  s=accepted(s,draw());
  s=accepted(s,discard(other));
  assert.equal(s.phase,PHASE.DRAW);
  assert.equal(s.currentSeat,1);
  assert.equal(s.turn.acquisition,null);
  assert.deepEqual(s.players[0].hand,[spare]);
  assert.deepEqual(s.discardPile,[filler,other]);
});

test('GR-012: foreign actor cannot draw/take or discard',()=>{
  const s=fixture({hands:{0:[other]},discardPile:[filler,setTop]});
  rejected(s,draw(1),'WRONG_PLAYER');
  rejected(s,take('SET',setKey,{},1),'WRONG_PLAYER');
  rejected(accepted(s,draw()),discard(other,1),'WRONG_PLAYER');
});

test('GR-013: repeated red-three replacement is one acquisition',()=>{
  let s=fixture({hands:{0:[other]},stockTops:[spare,red2,red]});
  s=accepted(s,draw());
  assert.deepEqual(s.players[0].redThrees,[red,red2]);
  assert.deepEqual(s.players[0].hand,[other,spare]);
  assert.equal(s.turn.acquisition,ACQUISITION.STOCK);
  rejected(s,draw(),'WRONG_PHASE');
  rejected(s,take('SET',setKey),'WRONG_PHASE');
});

test('GR-014/015: own red three can be discarded, not a partner red three',()=>{
  let s=fixture({hands:{0:[other]},reds:{0:[red],2:[red2]},phase:PHASE.PLAY});
  rejected(s,discard(red2),'NOT_OWNED');
  s=accepted(s,discard(red));
  assert.deepEqual(s.players[0].hand,[other]);
  assert.deepEqual(s.players[0].redThrees,[]);
  assert.deepEqual(s.players[2].redThrees,[red2]);
  assert.equal(s.discardPile.at(-1),red);
  assert.equal(s.redThreeBlockRemaining,3);
  assert.equal(s.phase,PHASE.DRAW);
});

test('GR-017: repeated physical key ID is rejected; no zone changes',()=>{
  const s=fixture({hands:{0:[...setKey,other]},discardPile:[filler,setTop]});
  rejected(s,take('SET',[setKey[0],setKey[0]]),'DUPLICATE_OR_INVALID_IDS');
  rejected(s,take('SET',[setKey[0],setTop]),'DUPLICATE_OR_INVALID_IDS');
  rejected(s,take('SET',[setKey[0],setKey[1]],{additionalWildIds:[setKey[0]]}),'DUPLICATE_OR_INVALID_IDS');
});

test('GR-055/056/063: set keys cannot use wild, existing meld instead of hand, or wild key on natural top',()=>{
  const s=fixture({hands:{0:[...setKey,j(1),j(2),j(3),j(4),j(5),other]},discardPile:[filler,setTop],
    melds:{0:[{id:'m1',kind:'SET',cards:[c(2,'C','K'),c(1,'D','K'),c(2,'D','K')]}]}});
  rejected(s,take('SET',[setKey[0],j(1)]),'INVALID_KEY');
  rejected(s,take('SET',[setKey[0]]),'INVALID_KEY');
  rejected(s,take('SET',[setKey[0],c(2,'C','K')]),'NOT_OWNED');
  rejected(s,take('WILD_ONLY',[j(1),j(2),j(3),j(4),j(5)]),'INVALID_KEY');
});

const h=r=>c(1,'H',String(r));
test('GR-057/058 run key top at either end; sorted legal direction retained',()=>{
  for (const [top,key] of [[h(7),[h(5),h(6)]],[h(5),[h(6),h(7)]]]) {
    const s=fixture({hands:{0:[...key,other]},discardPile:[filler,top]});
    const next=accepted(s,take('RUN',key));
    assert.deepEqual(next.teams[0].melds[0].cards,[h(5),h(6),h(7)]);
    assert.equal(next.teams[0].melds[0].direction,'UP');
    assert.equal(next.teams[0].melds[0].suit,'H');
  }
});

test('GR-059/060: reject middle-top, wrong suit, gaps or wild run keys',()=>{
  const key=[h(5),h(7),c(1,'D','5'),h(4),j(1)];
  const s=fixture({hands:{0:[...key,other]},discardPile:[filler,h(6)]});
  for (const cards of [[h(5),h(7)],[c(1,'D','5'),h(7)],[h(4),h(7)],[h(5),j(1)]])
    rejected(s,take('RUN',cards),'INVALID_KEY');
});

test('Ambiguous 8-9-10 run key explicitly accepts both valid directions',()=>{
  const s=fixture({hands:{0:[h(8),h(9),other]},discardPile:[filler,h(10)]});
  rejected(s,take('RUN',[h(8),h(9)]),'RUN_DIRECTION_REQUIRED');
  const up=accepted(s,take('RUN',[h(8),h(9)],{runDirection:'UP'}));
  const down=accepted(s,take('RUN',[h(8),h(9)],{runDirection:'DOWN'}));
  assert.deepEqual(up.teams[0].melds[0].cards,[h(8),h(9),h(10)]);
  assert.deepEqual(down.teams[0].melds[0].cards,[h(10),h(9),h(8)]);
});

test('GR-061/062 wild key requires five wild from hand plus wild top',()=>{
  const key=[c(1,'C','2'),c(1,'H','2'),j(1),j(2),c(1,'D','2')];
  const s=fixture({hands:{0:[...key,other]},discardPile:[filler,j(3)]});
  rejected(s,take('WILD_ONLY',key.slice(0,4)),'INVALID_KEY');
  const next=accepted(s,take('WILD_ONLY',key));
  assert.deepEqual(next.teams[0].melds[0].cards,[...key,j(3)]);
  assert.deepEqual(next.players[0].hand,[other,filler]);
});

test('GR-064: single-card pile cannot be acquired even with valid key',()=>{
  const s=fixture({hands:{0:[...setKey,other]},discardPile:[setTop]});
  rejected(s,take('SET',setKey),'PILE_TOO_SMALL');
});

test('GR-006: initial red three in one-card pile cannot be taken and does not create red block',()=>{
  const s=fixture({hands:{0:[...setKey,other]},discardPile:[red]});
  assert.equal(s.redThreeBlockRemaining,0);
  rejected(s,take('SET',setKey),'PILE_TOO_SMALL');
});

test('GR-065: black/red three top forbids keys even without red block',()=>{
  for (const top of [red,black]) {
    const s=fixture({hands:{0:[...setKey,other]},discardPile:[filler,top]});
    rejected(s,take('SET',setKey),'THREE_ON_TOP');
  }
});

test('GR-065: covering black three removes the top-only restriction',()=>{
  let s=fixture({hands:{0:[setTop,other],1:[...setKey,spare]},discardPile:[filler,black],phase:PHASE.PLAY});
  s=accepted(s,discard(setTop));
  assert.equal(s.redThreeBlockRemaining,0);
  s=accepted(s,take('SET',setKey,{},1));
  assert.equal(s.turn.acquisition,ACQUISITION.PILE);
  assert.ok(s.players[1].hand.includes(black));
});

test('GR-066: three next players blocked and countdown expires back at original discarder',()=>{
  const key4=[c(2,'D','4'),c(1,'H','4')];
  const key5=[c(1,'D','5'),c(2,'S','5')];
  let s=fixture({hands:{0:[other,...setKey],1:[c(2,'C','4'),c(1,'C','5')],2:[...key4,c(2,'C','5')],3:[setTop,...key5]},
    reds:{0:[red]},phase:PHASE.PLAY,discardPile:[filler],stockTops:[c(2,'H','7'),c(2,'H','6'),c(2,'H','5')]});
  s=accepted(s,discard(red));
  for (const [seat,cardId,key] of [[1,c(2,'C','4'),[c(2,'C','4'),c(1,'C','5')]],[2,c(2,'C','5'),key4],[3,setTop,key5]]) {
    assert.equal(s.redThreeBlockRemaining,4-seat);
    rejected(s,take('SET',key,{},seat),'RED_THREE_BLOCK');
    s=accepted(s,draw(seat));
    s=accepted(s,discard(cardId,seat));
  }
  assert.equal(s.currentSeat,0);
  assert.equal(s.redThreeBlockRemaining,0);
  s=accepted(s,take('SET',setKey));
  assert.equal(s.turn.acquisition,ACQUISITION.PILE);
});

test('GR-067: new red discard resets countdown; covering top does not reset',()=>{
  let s=fixture({hands:{3:[other],0:[spare]},reds:{3:[red2]},phase:PHASE.PLAY,seat:3,block:1,
    discardPile:[red,filler],stockTops:[c(2,'H','6')]});
  s=accepted(s,discard(red2,3));
  assert.equal(s.currentSeat,0);
  assert.equal(s.redThreeBlockRemaining,3);
  s=accepted(s,draw(0));
  s=accepted(s,discard(spare,0));
  assert.equal(s.redThreeBlockRemaining,2);
});

test('GR-068: red three under legal top is exposed without replacement draw',()=>{
  const s=fixture({hands:{0:[...setKey,other]},discardPile:[red,filler,setTop]});
  const next=accepted(s,take('SET',setKey));
  assert.deepEqual(next.players[0].redThrees,[red]);
  assert.deepEqual(next.players[0].hand,[other,filler]);
  assert.deepEqual(next.stock,s.stock);
});

test('Closed-team TAKE requires package and fails closed until opening validator exists',()=>{
  const s=fixture({hands:{0:[...setKey,other]},discardPile:[filler,setTop],opened:[false,true]});
  rejected(s,take('SET',setKey),'TEAM_CLOSED');
  rejected(s,take('SET',setKey,{openingPackage:[{cards:[other]}]}),'RULES_PENDING');
});

test('GR-078/079: last-card discard closes both with and without canasta (scoring deferred)',()=>{
  const canasta=all.filter(id=>getCard(id).rank==='7').slice(0,7);
  for (const melds of [{0:[{id:'m1',kind:'SET',cards:canasta}]},{}]) {
    const s=fixture({hands:{0:[other]},phase:PHASE.PLAY,melds});
    const next=accepted(s,discard(other));
    assert.equal(next.phase,PHASE.ROUND_END);
    assert.deepEqual(next.roundEnd,{reason:ROUND_END_REASON.CLOSED,closingSeat:0,specialBlackThrees:false});
    assert.deepEqual(next.teams.map(t=>t.matchScore),s.teams.map(t=>t.matchScore));
    rejected(next,draw(),'WRONG_PHASE');
  }
});

test('GR-081/082: own red three discard closes empty hand only; normal otherwise',()=>{
  for (const hand of [[],[other]]) {
    const next=accepted(fixture({hands:{0:hand},reds:{0:[red]},phase:PHASE.PLAY}),discard(red));
    assert.equal(next.phase,hand.length?PHASE.DRAW:PHASE.ROUND_END);
    assert.deepEqual(next.players[0].redThrees,[]);
  }
});

test('GR-083/105: special close with all four physical black threes and another discard or own red three',()=>{
  const variants=[
    {hands:{0:[...blackThrees,other]},reds:{},discardId:other},
    {hands:{0:[...blackThrees]},reds:{0:[red]},discardId:red},
  ];
  for (const v of variants) {
    const next=accepted(fixture({...v,phase:PHASE.PLAY}),discard(v.discardId));
    assert.deepEqual(next.players[0].hand,blackThrees);
    assert.deepEqual(next.roundEnd,{reason:ROUND_END_REASON.CLOSED,closingSeat:0,specialBlackThrees:true});
  }
});

test('GR-095/096: stock recycle leaves top, draws oldest first, and preserves active red block',()=>{
  let s=fixture({hands:{0:[other],1:[spare]},stock:[],discardPile:[stockBottom,filler,setTop],block:2});
  s=accepted(s,draw());
  assert.equal(s.players[0].hand.at(-1),stockBottom);
  assert.deepEqual(s.discardPile,[setTop]);
  assert.deepEqual(s.stock,[filler]);
  assert.equal(s.redThreeBlockRemaining,2);
  s=accepted(s,discard(other));s=accepted(s,draw(1));
  assert.equal(s.players[1].hand.at(-1),filler);
});

test('GR-097: empty stock and pile at most one yields automatic round end without closing seat',()=>{
  for (const discardPile of [[],[setTop]]) {
    const s=fixture({hands:{0:[other]},stock:[],discardPile});
    const next=accepted(s,draw());
    assert.deepEqual(next.roundEnd,{reason:ROUND_END_REASON.STOCK_EXHAUSTED,closingSeat:null,specialBlackThrees:false});
    assert.equal(next.phase,PHASE.ROUND_END);
    assert.deepEqual(next.teams.map(t=>t.matchScore),s.teams.map(t=>t.matchScore));
  }
});

test('GR-108: red replacement recycles oldest or ends automatically when unavailable',()=>{
  let s=fixture({hands:{0:[other]},stock:[red],discardPile:[stockBottom,setTop]});
  s=accepted(s,draw());
  assert.deepEqual(s.players[0].redThrees,[red]);
  assert.deepEqual(s.players[0].hand,[other,stockBottom]);
  assert.deepEqual(s.discardPile,[setTop]);
  assert.equal(s.phase,PHASE.PLAY);
  s=fixture({hands:{0:[other]},stock:[red],discardPile:[setTop]});
  s=accepted(s,draw());
  assert.deepEqual(s.players[0].redThrees,[red]);
  assert.deepEqual(s.players[0].hand,[other]);
  assert.equal(s.roundEnd.reason,ROUND_END_REASON.STOCK_EXHAUSTED);
  assert.equal(s.roundEnd.closingSeat,null);
});

test('GR-109: set key merges with existing same-rank set (four + three = seven)',()=>{
  const rank='5';const cards=all.filter(id=>getCard(id).rank===rank);
  const s=fixture({hands:{0:[cards[4],cards[5],other]},discardPile:[filler,cards[6]],
    melds:{0:[{id:'m1',kind:'SET',cards:cards.slice(0,4)}]}});
  const next=accepted(s,take('SET',cards.slice(4,6)));
  assert.equal(next.teams[0].melds.length,1);
  assert.deepEqual(next.teams[0].melds[0].cards,cards.slice(0,7));
});

test('GR-113: run key with optional adjacent natural unused remains legal',()=>{
  const s=fixture({hands:{0:[h(8),h(9),h(6),other]},discardPile:[filler,h(7)]});
  const next=accepted(s,take('RUN',[h(8),h(9)]));
  assert.deepEqual(next.teams[0].melds[0].cards,[h(7),h(8),h(9)]);
  assert.ok(next.players[0].hand.includes(h(6)));
});

test('GR-112: existing four wild + six acquired wild split into seven and three',()=>{
  const old=[j(1),j(2),c(1,'C','2'),c(1,'D','2')];
  const key=[j(3),j(4),c(2,'C','2'),c(2,'D','2'),c(1,'H','2')];
  const s=fixture({hands:{0:[...key,other]},discardPile:[filler,j(5)],
    melds:{0:[{id:'m1',kind:'WILD_ONLY',cards:old}]}});
  const next=accepted(s,take('WILD_ONLY',key));
  assert.deepEqual(next.teams[0].melds.map(m=>m.cards),[[...old,...key.slice(0,3)],[...key.slice(3),j(5)]]);
});

test('Wild key with unfinished three needs one additional eligible wild card',()=>{
  const old=[j(1),c(1,'C','2'),c(1,'D','2')];
  const key=[j(2),j(3),c(2,'C','2'),c(2,'D','2'),c(1,'H','2')];
  const extra=j(4);
  const s=fixture({hands:{0:[...key,extra,other]},discardPile:[filler,j(5)],
    melds:{0:[{id:'m1',kind:'WILD_ONLY',cards:old}]}});
  rejected(s,take('WILD_ONLY',key),'INVALID_KEY');
  rejected(s,take('WILD_ONLY',key,{additionalWildIds:[other]}),'INVALID_KEY');
  const next=accepted(s,take('WILD_ONLY',key,{additionalWildIds:[extra]}));
  assert.deepEqual(next.teams[0].melds.map(m=>m.cards.length),[7,3]);
  assert.ok(next.teams[0].melds[1].cards.includes(extra));
});

test('Pending closed-team meld state cannot bypass unimplemented opening validation',()=>{
  const s=fixture({hands:{0:[other]},phase:PHASE.PLAY,opened:[false,true],
    melds:{0:[{id:'m1',kind:'SET',cards:[c(1,'C','5'),c(1,'D','5'),c(1,'S','5')]}]}});
  rejected(s,discard(other),'RULES_PENDING');
});

test('Wild key may supply necessary additional wild from the acquired pile',()=>{
  const old=[j(1),c(1,'C','2'),c(1,'D','2')];
  const key=[j(2),j(3),c(2,'C','2'),c(2,'D','2'),c(1,'H','2')];
  const extra=j(4);
  const s=fixture({hands:{0:[...key,other]},discardPile:[filler,extra,j(5)],
    melds:{0:[{id:'m1',kind:'WILD_ONLY',cards:old}]}});
  const next=accepted(s,take('WILD_ONLY',key,{additionalWildIds:[extra]}));
  assert.deepEqual(next.teams[0].melds.map(m=>m.cards.length),[7,3]);
  assert.ok(next.teams[0].melds[1].cards.includes(extra));
  assert.deepEqual(next.players[0].hand,[other,filler]);
});

test('Optional melds and undo cannot bypass deferred rules or mutate state',()=>{
  const s=fixture({hands:{0:[...setKey,other]},phase:PHASE.PLAY});
  for (const type of [ACTION.MELD,ACTION.ADD_TO_MELD,ACTION.UNDO])
    rejected(s,{type,actorSeat:0},'RULES_PENDING');
});

test('Malformed actions and discard of foreign stock/card/array are rejected',()=>{
  const s=fixture({hands:{0:[other],1:[spare]},phase:PHASE.PLAY});
  for (const action of [null,[],{}, {type:'INVENTED',actorSeat:0},{type:'DRAW',actorSeat:0,score:999}])
    rejected(s,action,'INVALID_ACTION');
  for (const id of [spare,s.stock[0],[other],'not-a-card'])
    rejected(s,discard(id),'NOT_OWNED');
});

test('TAKE at empty stock may use valid pile before stock is needed; discard then auto-ends if only one card',()=>{
  let s=fixture({hands:{0:[...setKey,other]},discardPile:[filler,setTop],stock:[]});
  s=accepted(s,take('SET',setKey));
  assert.equal(s.phase,PHASE.PLAY);
  s=accepted(s,discard(filler));
  assert.equal(s.phase,PHASE.ROUND_END);
  assert.equal(s.roundEnd.reason,ROUND_END_REASON.STOCK_EXHAUSTED);
  assert.equal(s.roundEnd.closingSeat,null);
});

test('TAKE mandatory cards cannot consume the last possible discard',()=>{
  const old=[j(1),c(1,'C','2'),c(1,'D','2')];
  const key=[j(2),j(3),c(2,'C','2'),c(2,'D','2'),c(1,'H','2')];
  const extra=j(4);
  const s=fixture({hands:{0:key},discardPile:[extra,j(5)],melds:{0:[{id:'m1',kind:'WILD_ONLY',cards:old}]}});
  rejected(s,take('WILD_ONLY',key,{additionalWildIds:[extra]}),'NO_DISCARD');
});

test('Deterministic command simulation: 64 rounds, normal draw/discard only, invariant after every transition',()=>{
  let transitions=0;
  for (let seed=0;seed<64;seed++) {
    let s=dealRound(createRoundState({deck:shuffleDeck(all,seed),dealerSeat:seed%4}));
    for (let turn=0;turn<40 && s.phase!==PHASE.ROUND_END;turn++) {
      const seat=s.currentSeat;
      s=accepted(s,draw(seat)); transitions++;
      if(s.phase===PHASE.ROUND_END)break;
      assert.equal(s.phase,PHASE.PLAY);
      const hand=s.players[seat].hand;
      s=accepted(s,discard(hand.at(-1),seat)); transitions++;
      assert.ok(s.phase===PHASE.DRAW || s.phase===PHASE.ROUND_END);
    }
  }
  assert.equal(transitions,5120);
});
