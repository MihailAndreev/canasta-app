/**
 * @typedef {'2'|'3'|'4'|'5'|'6'|'7'|'8'|'9'|'10'|'J'|'Q'|'K'|'A'|'JOKER'} Rank
 * @typedef {'C'|'D'|'H'|'S'} Suit
 * @typedef {Readonly<{id:string,rank:Rank,suit:Suit|null}>} Card
 */
export const RANKS = Object.freeze(['2','3','4','5','6','7','8','9','10','J','Q','K','A']);
export const SUITS = Object.freeze(['C','D','H','S']);
export const DECK_SIZE = 110;

// Registry is the sole source of rank/suit. Identical faces have distinct IDs.
const cards = [];
for (const copy of [1, 2]) {
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      cards.push(Object.freeze({id: `D${copy}:${suit}:${rank}`, rank, suit}));
    }
  }
}
for (let n = 1; n <= 6; n++) {
  cards.push(Object.freeze({id: `JOKER:${n}`, rank: 'JOKER', suit: null}));
}
export const CARD_CATALOG = Object.freeze(cards);
const byId = new Map(CARD_CATALOG.map(card => [card.id, card]));

/** @returns {Card} */
export function getCard(id) {
  const card = byId.get(id);
  if (!card) throw new RangeError(`Unknown physical card ID: ${String(id)}`);
  return card;
}

/** All zones store IDs only, never mutable copies of card faces. */
export function createDeck() {
  return CARD_CATALOG.map(card => card.id);
}

export function isRedThree(id) {
  const {rank, suit} = getCard(id);
  return rank === '3' && (suit === 'D' || suit === 'H');
}

export function isBlackThree(id) {
  const {rank, suit} = getCard(id);
  return rank === '3' && (suit === 'C' || suit === 'S');
}

export function isWild(id) {
  const {rank} = getCard(id);
  return rank === '2' || rank === 'JOKER';
}

export function isNatural(id) {
  const {rank} = getCard(id);
  return rank !== '3' && rank !== '2' && rank !== 'JOKER';
}

export function assertDeck(deck) {
  if (!Array.isArray(deck) || deck.length !== DECK_SIZE) {
    throw new RangeError(`A full deck must contain ${DECK_SIZE} cards`);
  }
  const seen = new Set();
  for (const id of deck) {
    getCard(id);
    if (seen.has(id)) throw new Error(`Duplicate physical card: ${id}`);
    seen.add(id);
  }
  return true;
}

/**
 * Seeded Fisher–Yates for reproducible simulation/test fixtures.
 * Explicit uint32 seed, no global RNG state, no mutation.
 * Not a cryptographic shuffle; live seed generation is outside CAN-03-01.
 */
export function shuffleDeck(deck, seed) {
  assertDeck(deck);
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new RangeError('Shuffle seed must be a uint32');
  }
  let t = seed;
  const random = () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = Math.imul(t ^ (t >>> 15), t | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
