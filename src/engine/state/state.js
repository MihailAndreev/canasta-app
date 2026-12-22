import {assertDeck, createDeck, getCard, isRedThree, DECK_SIZE} from '../model/cards.js';

export const SEATS = Object.freeze([0, 1, 2, 3]);
export const PHASE = Object.freeze({
  SETUP: 'SETUP', DRAW: 'DRAW', PLAY: 'PLAY', DISCARD: 'DISCARD', ROUND_END: 'ROUND_END',
});
export const ACQUISITION = Object.freeze({STOCK: 'STOCK', PILE: 'PILE'});
export const ROUND_END_REASON = Object.freeze({CLOSED: 'CLOSED', STOCK_EXHAUSTED: 'STOCK_EXHAUSTED'});
export const MELD_KIND = Object.freeze(['SET', 'RUN', 'WILD_ONLY']);

/**
 * @typedef {{id:string, seat:number, teamId:number, hand:string[], redThrees:string[]}} Player
 * @typedef {{id:string, kind:'SET'|'RUN'|'WILD_ONLY', cards:string[]}} Meld
 * @typedef {{id:number, playerSeats:number[], matchScore:number, opened:boolean, melds:Meld[]}} Team
 * @typedef {{roundNumber:number, dealerSeat:number, currentSeat:number, phase:string,
 * stock:string[], discardPile:string[], players:Player[], teams:Team[], redThreeBlockRemaining:number, turn:{acquisition:null|'STOCK'|'PILE'}, roundEnd:null|{reason:string,closingSeat:number|null,specialBlackThrees:boolean}}} RoundState
 */

export function assertSeat(seat) {
  if (!SEATS.includes(seat)) throw new RangeError(`Invalid seat: ${String(seat)}`);
  return seat;
}
export function nextSeat(seat) {
  return (assertSeat(seat) + 1) % 4;
}
export function teamForSeat(seat) {
  return assertSeat(seat) % 2;
}

export function rotateDealer(dealerSeat) {
  return nextSeat(dealerSeat);
}

/** State before dealing. Both ordered piles use the final element as the top. */
export function createRoundState({deck, dealerSeat, roundNumber = 1, matchScores = [0, 0]}) {
  assertDeck(deck);
  assertSeat(dealerSeat);
  if (!Array.isArray(matchScores) || matchScores.length !== 2 ||
      [...matchScores].some(score => !Number.isSafeInteger(score))) {
    throw new TypeError('Expected two integer match scores');
  }
  const state = {
    roundNumber, dealerSeat, currentSeat: nextSeat(dealerSeat), phase: PHASE.SETUP,
    stock: [...deck], discardPile: [],
    players: SEATS.map(seat => ({id: `P${seat + 1}`, seat, teamId: teamForSeat(seat), hand: [], redThrees: []})),
    teams: [0, 1].map(id => ({
      id, playerSeats: [id, id + 2], matchScore: matchScores[id], opened: false, melds: [],
    })),
    redThreeBlockRemaining: 0,
    turn: {acquisition: null}, roundEnd: null,
  };
  assertState(state);
  return state;
}

function invariant(ok, message) {
  if (!ok) throw new Error(`State invariant: ${message}`);
}
function array(value, label) {
  invariant(Array.isArray(value), `${label} is not an array`);
}

/**
 * Structural invariants only. Game command legality (FSM, meld shapes,
 * scoring, block transitions, undo) belongs to upcoming tasks.
 * Returns a fresh physical-ID → zone map (not part of persisted state).
 */
export function indexCardZones(state) {
  invariant(state && typeof state === 'object', 'missing state');
  invariant(Number.isSafeInteger(state.roundNumber) && state.roundNumber >= 1, 'invalid round number');
  assertSeat(state.dealerSeat);
  assertSeat(state.currentSeat);
  invariant(Object.values(PHASE).includes(state.phase), 'unknown phase');
  invariant(Number.isInteger(state.redThreeBlockRemaining) &&
    state.redThreeBlockRemaining >= 0 && state.redThreeBlockRemaining <= 3, 'invalid red-three block counter');
  invariant(state.turn && [null, ...Object.values(ACQUISITION)].includes(state.turn.acquisition),
    'invalid turn acquisition');
  invariant((state.phase === PHASE.PLAY || state.phase === PHASE.DISCARD)
    ? state.turn.acquisition !== null : state.turn.acquisition === null, 'acquisition inconsistent with phase');
  if (state.phase === PHASE.ROUND_END) {
    invariant(state.roundEnd && Object.values(ROUND_END_REASON).includes(state.roundEnd.reason) &&
      typeof state.roundEnd.specialBlackThrees === 'boolean', 'invalid round end');
    if (state.roundEnd.reason === ROUND_END_REASON.CLOSED) {
      invariant(state.roundEnd.closingSeat === state.currentSeat, 'invalid closing seat');
    } else {
      invariant(state.roundEnd.closingSeat === null && !state.roundEnd.specialBlackThrees, 'invalid automatic ending');
    }
  } else invariant(state.roundEnd === null, 'round-end metadata before round end');
  array(state.players, 'players');
  array(state.teams, 'teams');
  invariant(state.players.length === 4 && state.teams.length === 2, 'expected four players and two teams');
  const locations = new Map();
  const addZone = (ids, zone, accept = () => true) => {
    array(ids, zone);
    for (const id of ids) {
      const card = getCard(id);
      invariant(!locations.has(id), `duplicate ${id} in ${locations.get(id)} and ${zone}`);
      invariant(accept(card), `card ${id} not allowed in ${zone}`);
      locations.set(id, zone);
    }
  };
  addZone(state.stock, 'stock');
  addZone(state.discardPile, 'discardPile');
  for (const seat of SEATS) {
    const p = state.players[seat];
    invariant(p && p.id === `P${seat + 1}` && p.seat === seat &&
      p.teamId === teamForSeat(seat), `invalid player at seat ${seat}`);
    addZone(p.hand, `players.${seat}.hand`, card => !isRedThree(card.id));
    addZone(p.redThrees, `players.${seat}.redThrees`, card => isRedThree(card.id));
  }
  const meldIds = new Set();
  for (const teamId of [0, 1]) {
    const team = state.teams[teamId];
    invariant(team && team.id === teamId && Array.isArray(team.playerSeats) &&
      team.playerSeats.length === 2 && team.playerSeats[0] === teamId &&
      team.playerSeats[1] === teamId + 2, `invalid team ${teamId}`);
    invariant(Number.isSafeInteger(team.matchScore) && typeof team.opened === 'boolean', 'invalid team metadata');
    array(team.melds, 'melds');
    for (const meld of team.melds) {
      invariant(meld && typeof meld.id === 'string' && meld.id.length > 0 &&
        !meldIds.has(meld.id) && MELD_KIND.includes(meld.kind), 'invalid or duplicate meld ID/kind');
      meldIds.add(meld.id);
      addZone(meld.cards, `teams.${teamId}.melds.${meld.id}`, card => card.rank !== '3');
    }
  }
  invariant(locations.size === DECK_SIZE, `expected ${DECK_SIZE} physical cards, found ${locations.size}`);
  for (const id of createDeck()) invariant(locations.has(id), `missing ${id}`);
  if (state.phase === PHASE.SETUP) {
    invariant(state.stock.length === DECK_SIZE && state.currentSeat === nextSeat(state.dealerSeat) &&
      state.redThreeBlockRemaining === 0 && state.teams.every(team => !team.opened && team.melds.length === 0),
    'setup must contain full stock and no in-play state');
  }
  return locations;
}

export function assertState(state) {
  indexCardZones(state);
  return true;
}
