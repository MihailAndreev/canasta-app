import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARD_CATALOG, DECK_SIZE, RANKS, SUITS, getCard, createDeck,
  assertDeck, shuffleDeck, isNatural, isWild, isRedThree, isBlackThree,
  assertState, indexCardZones, createRoundState, dealRound, resolveDealerDraw,
  nextSeat, teamForSeat, rotateDealer, PHASE,
} from '../../src/engine/index.js';

const deck = createDeck();
const card = (copy, suit, rank) => `D${copy}:${suit}:${rank}`;
const withoutReds = deck.filter(id => !isRedThree(id));
const others = ids => deck.filter(id => !ids.includes(id));

// Construct a complete, physically possible stock for specified top-to-bottom draws.
function orderedStock(draws, bottom = []) {
  assert.equal(new Set([...draws, ...bottom]).size, draws.length + bottom.length);
  const remaining = others([...draws, ...bottom]);
  const stock = [...bottom, ...remaining, ...draws.slice().reverse()];
  assertDeck(stock);
  return stock;
}
const create = (stock = deck, dealerSeat = 3) => createRoundState({deck: stock, dealerSeat});
const clone = structuredClone;

test('GR-001: 110 physical cards, exact multiplicity of each face and six jokers', () => {
  assert.equal(DECK_SIZE, 110);
  assert.equal(CARD_CATALOG.length, 110);
  assert.equal(new Set(deck).size, 110);
  const ordinary = CARD_CATALOG.filter(c => c.rank !== 'JOKER');
  assert.equal(ordinary.length, 104);
  for (const suit of SUITS) for (const rank of RANKS) {
    const copies = ordinary.filter(c => c.suit === suit && c.rank === rank);
    assert.deepEqual(copies.map(c => c.id), [card(1,suit,rank), card(2,suit,rank)]);
  }
  assert.equal(CARD_CATALOG.filter(c => c.rank === 'JOKER' && c.suit === null).length, 6);
  assert.equal(deck.filter(id => getCard(id).rank === '2').length, 8);
  assert.equal(deck.filter(isRedThree).length, 4);
  assert.equal(deck.filter(isBlackThree).length, 4);
  assert.equal(deck.filter(isWild).length, 14);
  assert.equal(deck.filter(isNatural).length, 88);
  for (const id of deck) {
    assert.equal([isWild(id), isNatural(id), isRedThree(id), isBlackThree(id)].filter(Boolean).length, 1);
  }
  assert.notStrictEqual(createDeck(), createDeck());
  assert.equal(assertDeck(deck), true);
});

test('Physical catalog cannot be mutated; J is jack, JOKER is separate', () => {
  assert.equal(getCard(card(1,'H','J')).rank, 'J');
  assert.equal(isWild(card(1,'H','J')), false);
  assert.equal(getCard('JOKER:1').rank, 'JOKER');
  assert.throws(() => { getCard(card(1,'H','J')).rank = 'JOKER'; }, TypeError);
  assert.throws(() => CARD_CATALOG.push({}), TypeError);
  for (const bad of ['D3:H:A','D1:X:K','D1:H:15','D1:H:JOKER','JOKER:7','__proto__', null]) {
    assert.throws(() => getCard(bad), /Unknown physical card ID/);
  }
});

test('Full deck rejects a missing, duplicated, unknown or sparse physical ID', () => {
  assert.throws(() => assertDeck(deck.slice(1)), /110 cards/);
  const duplicate = [...deck]; duplicate[0] = duplicate[1];
  assert.throws(() => assertDeck(duplicate), /Duplicate physical card/);
  const unknown = [...deck]; unknown[0] = 'D3:H:2';
  assert.throws(() => assertDeck(unknown), /Unknown physical card ID/);
  const sparse = [...deck]; delete sparse[0];
  assert.throws(() => assertDeck(sparse), /Unknown physical card ID/);
});

test('Seeded shuffle is reproducible and independent of caller order mutation', () => {
  const snapshot = [...deck];
  const a = shuffleDeck(deck, 12345);
  const b = shuffleDeck(deck, 12345);
  assert.deepEqual(a, b);
  assert.deepEqual(a.slice(0,8), [
    "D1:D:10", "D2:S:9", "JOKER:6", "D1:H:5", "D2:C:7", "D1:C:Q", "D1:D:A", "D1:C:3",
  ]);
  assert.notDeepEqual(a, shuffleDeck(deck, 12346));
  assert.notDeepEqual(a, deck);
  assert.equal(assertDeck(a), true);
  assert.deepEqual(deck, snapshot);
  for (const seed of [0, 0xffffffff]) assert.equal(assertDeck(shuffleDeck(deck, seed)), true);
  for (const seed of [-1, 0.1, NaN, 2**32, '42', undefined]) {
    assert.throws(() => shuffleDeck(deck, seed), /uint32/);
  }
});

test('Four players, two opposite-seat teams, seat wrapping and signed match scores', () => {
  const state = createRoundState({deck, dealerSeat: 2, matchScores: [-50, 900]});
  assert.equal(state.currentSeat, 3);
  assert.equal(state.phase, PHASE.SETUP);
  assert.deepEqual(state.players.map(p => [p.id, p.teamId]), [['P1',0],['P2',1],['P3',0],['P4',1]]);
  assert.deepEqual(state.teams.map(t => [t.playerSeats, t.matchScore]), [[[0,2],-50],[[1,3],900]]);
  assert.deepEqual(state.players.map(p => p.hand.length), [0,0,0,0]);
  assert.equal(indexCardZones(state).size, 110);
  assert.deepEqual([0,1,2,3].map(nextSeat), [1,2,3,0]);
  assert.deepEqual([0,1,2,3].map(teamForSeat), [0,1,0,1]);
});

test('GR-002: JOKER wins election over A, K and 10; suit never matters', () => {
  assert.deepEqual(resolveDealerDraw([0,1,2,3], [
    {seat:0, cardId:card(1,'H','A')},
    {seat:1, cardId:'JOKER:1'},
    {seat:2, cardId:card(1,'C','K')},
    {seat:3, cardId:card(2,'S','10')},
  ]), {dealerSeat:1,tiedSeats:[]});
  // Dealer ranking is not point-value ranking: 3 outranks 2.
  assert.equal(resolveDealerDraw([0,1], [
    {seat:0, cardId:card(1,'S','2')}, {seat:1, cardId:card(2,'C','3')},
  ]).dealerSeat,1);
});

test('GR-003: tie on A, only those tied are eligible in next draw', () => {
  const result = resolveDealerDraw([0,1,2,3], [
    {seat:0, cardId:card(1,'H','A')}, {seat:1, cardId:card(1,'H','K')},
    {seat:2, cardId:card(2,'C','A')}, {seat:3, cardId:card(1,'S','10')},
  ]);
  assert.deepEqual(result, {dealerSeat:null,tiedSeats:[0,2]});
  assert.throws(() => resolveDealerDraw(result.tiedSeats, [
    {seat:0,cardId:'JOKER:1'}, {seat:1,cardId:'JOKER:2'},
  ]), /ineligible/);
  assert.deepEqual(resolveDealerDraw(result.tiedSeats, [
    {seat:0,cardId:card(1,'D','Q')}, {seat:2,cardId:'JOKER:3'},
  ]), {dealerSeat:2,tiedSeats:[]});
});

test('Dealer draw rejects duplicate cards, seats and missing participants', () => {
  assert.throws(() => resolveDealerDraw([0,1], [
    {seat:0,cardId:'JOKER:1'}, {seat:1,cardId:'JOKER:1'},
  ]), /duplicate/);
  assert.throws(() => resolveDealerDraw([0,1], [
    {seat:0,cardId:'JOKER:1'}, {seat:0,cardId:'JOKER:2'},
  ]), /duplicate/);
  assert.throws(() => resolveDealerDraw([0,1], []), /one dealer draw/);
  assert.throws(() => resolveDealerDraw([0,0], []), /distinct/);
  assert.throws(() => resolveDealerDraw([0,4], []), /Invalid seat/);
});

for (const k of [0,1,2,3]) {
  test(`GR-004: first player preselects ${k} bottom cards, compensated round-robin deal`, () => {
    const bottom = withoutReds.slice(0,3);
    const draws = withoutReds.slice(3,56);
    const stock = orderedStock(draws,bottom);
    const selection = k === 2 ? [bottom[2],bottom[0]] : bottom.slice(0,k);
    const state = create(stock);
    const snapshot = clone(state);
    const next = dealRound(state,{takeBottomIds: selection});
    assert.deepEqual(state,snapshot);
    assert.equal(next.phase,PHASE.DRAW);
    assert.equal(next.currentSeat,0);
    assert.deepEqual(next.players.map(p => p.hand.length), [13,13,13,13]);
    assert.deepEqual(next.players.map(p => p.redThrees.length), [0,0,0,0]);
    assert.deepEqual(next.players[0].hand.slice(0,k), bottom.filter(id => selection.includes(id)));
    let cursor = 0;
    for (let pass=0; pass<13; pass++) {
      if (pass>=k) assert.equal(next.players[0].hand[pass], draws[cursor++]);
      for (let seat=1;seat<4;seat++) assert.equal(next.players[seat].hand[pass],draws[cursor++]);
    }
    assert.equal(cursor,52-k);
    assert.deepEqual(next.discardPile,[draws[cursor]]);
    assert.deepEqual(next.stock.slice(0,3-k),bottom.filter(id => !selection.includes(id)));
    assert.equal(next.stock.length,57);
    assert.equal(assertState(next),true);
  });
}

test('Cut rotates remaining stock without a new shuffle (stock bottom to top)', () => {
  const stock = [...deck];
  const taken = [stock[1]];
  const remaining = stock.filter(id => !taken.includes(id));
  const rotated = [...remaining.slice(7),...remaining.slice(0,7)];
  const next = dealRound(create(stock),{takeBottomIds:taken,cutIndex:7});
  assert.deepEqual(next.stock, rotated.slice(0,next.stock.length));
  assert.equal(assertState(next),true);
});

test('GR-005: red three in initial hand, red three replacement, then 8', () => {
  const r1 = card(1,'H','3'), r2 = card(2,'D','3'), eight = card(1,'H','8');
  const naturals = withoutReds.filter(id => id !== eight).slice(0,51);
  const stock = orderedStock([r1,...naturals,r2,eight]);
  const next = dealRound(create(stock));
  assert.deepEqual(next.players[0].redThrees,[r1,r2]);
  assert.equal(next.players[0].hand.length,13);
  assert.equal(next.players[0].hand.at(-1),eight);
  assert.equal(next.stock.length,55);
  assert.equal(assertState(next),true);
});

test('Selected bottom red three is replaced; replacement starts in turn order', () => {
  const red = card(1,'D','3');
  const bottom = [red,card(1,'C','2'),card(1,'S','2')];
  const draws = withoutReds.filter(id => !bottom.includes(id)).slice(0,53);
  const next = dealRound(create(orderedStock(draws,bottom)), {takeBottomIds:[red]});
  assert.deepEqual(next.players[0].redThrees,[red]);
  assert.equal(next.players[0].hand.at(-1),draws[51]);
  assert.deepEqual(next.discardPile,[draws[52]]);
});

test('GR-006 setup portion: initial red three stays top and does not set a block', () => {
  const red = card(2,'H','3');
  const next = dealRound(create(orderedStock([...withoutReds.slice(0,52),red])));
  assert.deepEqual(next.discardPile,[red]);
  assert.equal(next.redThreeBlockRemaining,0);
  assert.equal(next.stock.length,57);
  assert.equal(assertState(next),true);
  // TAKE rejection itself is tested in CAN-03-02; no action API yet.
});

test('GR-007 seat-rotation portion: dealer advances and newly dealt round starts to the left', () => {
  for (const dealer of [0,1,2,3]) {
    const rotated = rotateDealer(dealer);
    const next = dealRound(create(shuffleDeck(deck,10),rotated));
    assert.equal(rotated,(dealer+1)%4);
    assert.equal(next.currentSeat,(dealer+2)%4);
  }
  // Automatic round-end transition is deferred.
});

test('Setup rejects illegal choices and repeat deal, without changing input', () => {
  const state = create();
  const snapshot = clone(state);
  for (const options of [
    {takeBottomIds:[deck[3]]},{takeBottomIds:[deck[0],deck[0]]},
    {takeBottomIds:[...deck.slice(0,4)]},{takeBottomIds:Array(1)},
    {takeBottomIds:'bad'}, {cutIndex:-1}, {cutIndex:110}, {cutIndex:1.5},
  ]) assert.throws(() => dealRound(state,options));
  assert.deepEqual(state,snapshot);
  const dealt = dealRound(state);
  const dealtSnapshot = clone(dealt);
  assert.throws(() => dealRound(dealt),/not in SETUP/);
  assert.deepEqual(dealt,dealtSnapshot);
});

test('Snapshots are JSON serializable and do not alias their inputs', () => {
  const stock = [...deck];
  const scores = [-110,90];
  const state = createRoundState({deck:stock,dealerSeat:3,matchScores:scores});
  stock[0] = 'broken';
  scores[0] = 999;
  assert.equal(state.stock[0],deck[0]);
  assert.equal(state.teams[0].matchScore,-110);
  const next = dealRound(state);
  assert.notStrictEqual(next.players[0].hand,state.players[0].hand);
  assert.notStrictEqual(next.teams[0].playerSeats,state.teams[0].playerSeats);
  assert.equal(assertState(JSON.parse(JSON.stringify(next))),true);
});

test('All five zone kinds accounted for, including different physical copies of one face', () => {
  const state = dealRound(create(orderedStock([...withoutReds.slice(0,52),card(1,'H','3')])));
  // Build a structural fixture: relocate existing cards, never create new IDs.
  const movable = [card(1,'C','5'),card(2,'C','5'),card(1,'S','5')];
  const shown = card(1,'D','3');
  for (const id of [...movable,shown]) {
    const zones = [state.stock, state.discardPile, ...state.players.flatMap(p => [p.hand,p.redThrees])];
    const source = zones.find(zone => zone.includes(id));
    source.splice(source.indexOf(id),1);
  }
  state.teams[0].melds.push({id:'m1',kind:'SET',cards:movable});
  state.players[0].redThrees.push(shown);
  const places = indexCardZones(state);
  assert.equal(places.size,110);
  assert.equal(places.get(movable[0]),'teams.0.melds.m1');
  assert.equal(places.get(movable[1]),'teams.0.melds.m1');
  assert.equal(places.get(shown),'players.0.redThrees');
  assert.equal(places.get(state.discardPile.at(-1)),'discardPile');
  assert.equal(places.get(state.players[0].hand[0]),'players.0.hand');
  assert.equal(places.get(state.stock[0]),'stock');
});

test('Conservation rejects duplicate in one zone, duplicate across zones, missing and unknown IDs', () => {
  const state = dealRound(create());
  const bad = [
    s => s.stock.push(s.stock[0]),
    s => s.players[1].hand.push(s.players[0].hand[0]),
    s => s.discardPile.pop(),
    s => {s.stock[0]='D9:H:A';},
  ];
  for (const mutate of bad) {
    const copy=clone(state); mutate(copy); assert.throws(() => assertState(copy));
  }
});

test('Zone types reject non-red cards in red zone, red cards in hand, and threes in melds', () => {
  const state = dealRound(create(orderedStock([
    ...withoutReds.slice(0,52), card(2,'D','3'),
  ])));
  let s=clone(state);
  s.players[0].redThrees.push(s.players[0].hand.pop());
  assert.throws(() => assertState(s), /not allowed/);
  s=clone(state);
  s.players[0].hand.push(s.discardPile.pop());
  assert.throws(() => assertState(s), /not allowed/);
  s=clone(state);
  s.teams[0].melds.push({id:'m1',kind:'SET',cards:[s.discardPile.pop()]});
  assert.throws(() => assertState(s), /not allowed/);
});

test('Invalid phase, seat, team, metadata and malformed arrays are rejected', () => {
  const state = dealRound(create());
  const mutations = [
    s=>{s.phase='BOGUS';}, s=>{s.currentSeat=4;}, s=>{s.roundNumber=0;},
    s=>{s.players[0].teamId=1;}, s=>{s.players.pop();},
    s=>{s.teams[1].playerSeats=[0,3];}, s=>{s.teams[0].matchScore=NaN;},
    s=>{s.redThreeBlockRemaining=4;}, s=>{s.stock=null;},
    s=>{s.teams[0].opened='true';},
    s=>{s.phase=PHASE.SETUP;},
  ];
  for (const mutate of mutations) {
    const copy=clone(state); mutate(copy); assert.throws(() => assertState(copy));
  }
  for (const invalid of [[-1,undefined], [1.25,2], Array(2), [1,2,3]]) {
    assert.throws(() => createRoundState({deck,dealerSeat:0,matchScores:invalid}));
  }
});

test('Seed sweep: 2048 complete setups preserve all cards, hand sizes, and first-player/stock invariants', () => {
  let total=0;
  for (let seed=0;seed<128;seed++) for (const dealer of [0,1,2,3]) for (const k of [0,1,2,3]) {
    const shuffled=shuffleDeck(deck,seed);
    const next=dealRound(create(shuffled,dealer),{
      takeBottomIds:shuffled.slice(0,k),cutIndex:(seed*13)%(110-k),
    });
    assert.equal(assertState(next),true);
    assert.equal(next.currentSeat,nextSeat(dealer));
    assert.equal(next.discardPile.length,1);
    assert.equal(next.redThreeBlockRemaining,0);
    const visibleRed=next.players.reduce((sum,p)=>sum+p.redThrees.length,0);
    assert.equal(next.stock.length,57-visibleRed);
    for (const p of next.players) {
      assert.equal(p.hand.length,13);
      assert.equal(p.hand.some(isRedThree),false);
      assert.equal(p.redThrees.every(isRedThree),true);
    }
    total++;
  }
  assert.equal(total,2048);
});
