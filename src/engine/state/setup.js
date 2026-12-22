import {getCard, isRedThree, RANKS} from '../model/cards.js';
import {assertSeat, assertState, nextSeat, PHASE, SEATS} from './state.js';

const INITIAL_HAND_SIZE = 13;
const DEALER_RANKS = [...RANKS, 'JOKER'];

/**
 * Resolve exactly one dealer-election draw round. Call again for the
 * returned tied seats only. Card selection/physical deck handling is separate.
 * Suit does not break ties. Each eligible seat must submit one distinct ID.
 */
export function resolveDealerDraw(eligibleSeats, draws) {
  if (!Array.isArray(eligibleSeats) || eligibleSeats.length < 2 ||
      eligibleSeats.length > 4 || new Set(eligibleSeats).size !== eligibleSeats.length) {
    throw new Error('Expected two to four distinct eligible seats');
  }
  for (const seat of eligibleSeats) assertSeat(seat);
  if (!Array.isArray(draws) || draws.length !== eligibleSeats.length) {
    throw new Error('Expected one dealer draw per eligible seat');
  }
  const seenSeats = new Set();
  const seenIds = new Set();
  let best = -1;
  let tiedSeats = [];
  for (const draw of draws) {
    if (!draw || !eligibleSeats.includes(draw.seat) ||
        seenSeats.has(draw.seat) || seenIds.has(draw.cardId)) {
      throw new Error('Invalid dealer draw: ineligible seat or duplicate ID/seat');
    }
    const rank = DEALER_RANKS.indexOf(getCard(draw.cardId).rank);
    seenSeats.add(draw.seat);
    seenIds.add(draw.cardId);
    if (rank > best) { best = rank; tiedSeats = [draw.seat]; }
    else if (rank === best) tiedSeats.push(draw.seat);
  }
  tiedSeats = eligibleSeats.filter(seat => tiedSeats.includes(seat));
  return tiedSeats.length === 1
    ? {dealerSeat: tiedSeats[0], tiedSeats: []}
    : {dealerSeat: null, tiedSeats};
}

/**
 * Complete setup as one pure operation. The caller represents the authorized
 * first player's bottom-card selection and cut explicitly. This is not a
 * gameplay action or a network authorization endpoint.
 * Stock ordering: index 0 = physical bottom; final index = top.
 * cutIndex rotates remaining stock by moving its first cutIndex cards to the
 * end, preserving the order of both segments. Zero means no rotation.
 */
export function dealRound(state, {takeBottomIds = [], cutIndex = 0} = {}) {
  assertState(state);
  if (state.phase !== PHASE.SETUP) throw new Error('Round is not in SETUP');
  if (!Array.isArray(takeBottomIds) || takeBottomIds.length > 3 ||
      new Set(takeBottomIds).size !== takeBottomIds.length ||
      ![...takeBottomIds].every(id => state.stock.slice(0, 3).includes(id))) {
    throw new Error('Selection must contain distinct IDs from the bottom three');
  }
  const selected = new Set(takeBottomIds);
  const remaining = state.stock.filter(id => !selected.has(id));
  if (!Number.isInteger(cutIndex) || cutIndex < 0 || cutIndex >= remaining.length) {
    throw new RangeError('Invalid cut index');
  }
  const stock = [...remaining.slice(cutIndex), ...remaining.slice(0, cutIndex)];
  const players = state.players.map(p => ({...p, hand: [], redThrees: []}));
  const firstSeat = nextSeat(state.dealerSeat);
  const order = SEATS.map(offset => (firstSeat + offset) % 4);
  // Preserve order of the preselected cards within their former stock segment.
  players[firstSeat].hand.push(...state.stock.slice(0, 3).filter(id => selected.has(id)));
  for (let pass = 0; pass < INITIAL_HAND_SIZE; pass++) {
    for (const seat of order) {
      if (seat === firstSeat && pass < selected.size) continue;
      players[seat].hand.push(stock.pop());
    }
  }
  for (const seat of order) {
    const player = players[seat];
    const redThrees = player.hand.filter(isRedThree);
    player.hand = player.hand.filter(id => !isRedThree(id));
    player.redThrees.push(...redThrees);
    while (player.hand.length < INITIAL_HAND_SIZE) {
      const cardId = stock.pop();
      if (isRedThree(cardId)) player.redThrees.push(cardId);
      else player.hand.push(cardId);
    }
  }
  // 110 - 52 - at most 4 red threes means setup can always draw a top.
  const next = {
    ...state,
    phase: PHASE.DRAW, currentSeat: firstSeat, stock,
    discardPile: [stock.pop()],
    players, teams: state.teams.map(team => ({
      ...team, playerSeats: [...team.playerSeats], melds: [],
    })),
    redThreeBlockRemaining: 0,
  };
  assertState(next);
  return next;
}
