import {getCard, isNatural, isWild, isRedThree, RANKS} from '../model/cards.js';
import {requireAction} from './action-error.js';

const NATURAL_ORDER = RANKS.slice(2); // 4…A; no wrap

function newMeld(state, team, kind, cards, metadata = {}) {
  const used = new Set(state.teams.flatMap(t => t.melds.map(m => m.id)));
  let n = 1;
  while (used.has(`r${state.roundNumber}-t${team.id}-m${n}`)) n++;
  const meld = {id:`r${state.roundNumber}-t${team.id}-m${n}`,kind,cards:[...cards],...metadata};
  team.melds.push(meld);
  return meld;
}

function uniqueCards(ids) {
  return Array.isArray(ids) && [...ids].every(id => typeof id === 'string') &&
    new Set(ids).size === ids.length;
}

function keyRun(top, ids, direction) {
  const topCard = getCard(top);
  requireAction(isNatural(top) && ids.every(id => isNatural(id) && getCard(id).suit === topCard.suit),
    'INVALID_KEY','Run key requires natural cards of the top suit');
  const indices = [top,...ids].map(id=>NATURAL_ORDER.indexOf(getCard(id).rank));
  const sorted = [...indices].sort((a,b)=>a-b);
  requireAction(sorted[1] === sorted[0]+1 && sorted[2] === sorted[1]+1 &&
    (indices[0] === sorted[0] || indices[0] === sorted[2]),
    'INVALID_KEY','The top must be at one end of three consecutive natural ranks');
  const asc = [top,...ids].sort((a,b)=>NATURAL_ORDER.indexOf(getCard(a).rank)-NATURAL_ORDER.indexOf(getCard(b).rank));
  const desc = [...asc].reverse();
  const valid = [];
  if (['4','5','6','7','8'].includes(getCard(asc[0]).rank)) valid.push({direction:'UP',cards:asc});
  if (['10','J','Q','K','A'].includes(getCard(desc[0]).rank)) valid.push({direction:'DOWN',cards:desc});
  requireAction(valid.length > 0,'INVALID_KEY','Run has no legal starting rank/direction');
  requireAction(direction !== undefined || valid.length === 1,
    'RUN_DIRECTION_REQUIRED','Both run directions are legal; choose UP or DOWN');
  const selected = direction === undefined ? valid[0] : valid.find(v=>v.direction===direction);
  requireAction(selected,'INVALID_KEY','Selected run direction is illegal');
  return {...selected,suit:topCard.suit};
}

function wildPlan(team, mandatory, extra, playerHand, pile) {
  const wildMelds = team.melds.filter(m=>m.kind==='WILD_ONLY');
  requireAction(wildMelds.every(m=>m.cards.length>=3 && m.cards.length<=7 && m.cards.every(isWild)),
    'INVALID_MELD_STATE','Malformed existing wild meld');
  const partial = wildMelds.filter(m=>m.cards.length<7);
  requireAction(partial.length<=1,'INVALID_MELD_STATE','Multiple unfinished wild melds');
  if (partial.length===0) {
    requireAction(extra.length===0,'INVALID_KEY','No additional wild cards are needed');
    requireAction(wildMelds.length<2,'INVALID_KEY','No third wild meld');
    return {existing:null,fill:[],next:mandatory};
  }
  const existing = partial[0];
  const count = 7-existing.cards.length;
  const fill = mandatory.slice(0,count);
  const leftover = mandatory.slice(count);
  const needed = leftover.length>0 && leftover.length<3 ? 3-leftover.length : 0;
  requireAction(extra.length===needed,'INVALID_KEY','Exactly the necessary extra wild cards are required');
  requireAction(extra.every(id=>(playerHand.includes(id)||pile.includes(id)) && isWild(id)),
    'INVALID_KEY','Additional cards must be available wild cards');
  const next = [...leftover,...extra];
  requireAction(next.length===0 || wildMelds.length<2,'INVALID_KEY','No third wild meld');
  return {existing,fill,next};
}

/**
 * Called only on a private candidate snapshot. Validates a complete TAKE key,
 * moves the top and key to the meld, remaining pile to hand/red-three zone.
 * Closed-team opening packages and optional subsequent melds are handled in CAN-03-03.
 */
export function takePile(next, action) {
  const player = next.players[action.actorSeat], team = next.teams[player.teamId];
  const pile = next.discardPile;
  requireAction(pile.length>=2,'PILE_TOO_SMALL','One card is not a pile');
  requireAction(next.redThreeBlockRemaining===0,'RED_THREE_BLOCK','Discard pile is blocked');
  const top = pile.at(-1);
  requireAction(getCard(top).rank!=='3','THREE_ON_TOP','A three cannot be used as a key');
  const key = action.keyCardIds;
  const extra = action.additionalWildIds === undefined ? [] : action.additionalWildIds;
  requireAction(uniqueCards(key) && uniqueCards(extra) && new Set([...key,...extra,top]).size===key.length+extra.length+1,
    'DUPLICATE_OR_INVALID_IDS','Key and extra cards must be physically distinct IDs');
  requireAction(key.every(id=>player.hand.includes(id)),'NOT_OWNED','Key cards must be in the current hand before acquisition');
  requireAction(['SET','RUN','WILD_ONLY'].includes(action.keyKind),'INVALID_KEY','Unknown key type');
  requireAction(action.keyKind==='WILD_ONLY' || extra.length===0,'INVALID_KEY','Extra wild cards are only for wild keys');
  requireAction(action.keyKind==='RUN' || action.runDirection===undefined,'INVALID_KEY','Direction is only for a run key');
  requireAction(action.openingPackage===undefined || !team.opened,'INVALID_KEY','Opening package is for a closed team only');
  if (!team.opened) {
    requireAction(action.openingPackage!==undefined,'TEAM_CLOSED','Opening package is required for a closed team');
    requireAction(false,'RULES_PENDING','Atomic opening plus TAKE requires CAN-03-03 opening validation');
  }
  const mandatory = [...key,top];
  let plan;
  if (action.keyKind==='SET') {
    requireAction(key.length===2 && isNatural(top) && key.every(id=>isNatural(id)&&getCard(id).rank===getCard(top).rank),
      'INVALID_KEY','Set key requires two natural cards of the top rank');
    const matches=team.melds.filter(m=>m.kind==='SET' && m.cards.some(id=>isNatural(id)&&getCard(id).rank===getCard(top).rank));
    requireAction(matches.length<=1,'INVALID_MELD_STATE','Multiple sets of the same rank');
    plan=()=>{ if (matches[0]) matches[0].cards.push(...mandatory); else newMeld(next,team,'SET',mandatory); };
  } else if (action.keyKind==='RUN') {
    requireAction(key.length===2,'INVALID_KEY','Run key requires two cards');
    const run=keyRun(top,key,action.runDirection);
    plan=()=>newMeld(next,team,'RUN',run.cards,{direction:run.direction,suit:run.suit});
  } else {
    requireAction(key.length===5 && mandatory.every(isWild),'INVALID_KEY','Wild key requires five wild cards and a wild top');
    const wild=wildPlan(team,mandatory,extra,player.hand,pile);
    plan=()=>{
      if (wild.existing) wild.existing.cards.push(...wild.fill);
      if (wild.next.length) newMeld(next,team,'WILD_ONLY',wild.next);
    };
  }
  const used = new Set([...mandatory,...extra]);
  player.hand=player.hand.filter(id=>!used.has(id));
  for (const id of pile) {
    if (used.has(id)) continue;
    if (isRedThree(id)) player.redThrees.push(id);
    else player.hand.push(id);
  }
  next.discardPile=[];
  plan();
  requireAction(player.hand.length>0 || player.redThrees.length>0, 'NO_DISCARD',
    'Mandatory key meld must leave a legal card for the required discard');
}
