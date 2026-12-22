import {play,openingStatus} from './play.js';
import {settleRound} from '../rules/score.js';
import {isRedThree, isBlackThree} from '../model/cards.js';
import {ACQUISITION, PHASE, ROUND_END_REASON, assertState, nextSeat} from '../state/state.js';
import {ActionError, requireAction} from './action-error.js';
import {takePile} from './take-pile.js';

export const ACTION = Object.freeze({
  DRAW:'DRAW', TAKE:'TAKE', DISCARD:'DISCARD',
  MELD:'MELD', ADD_TO_MELD:'ADD_TO_MELD', UNDO:'UNDO',
});
const FIELDS = Object.freeze({
  DRAW:['type','actorSeat'],
  TAKE:['type','actorSeat','keyKind','keyCardIds','runDirection','additionalWildIds','openingPackage'],
  DISCARD:['type','actorSeat','cardId'],
  MELD:['type','actorSeat','meld'],
  ADD_TO_MELD:['type','actorSeat','meldId','cardIds','side'],
  UNDO:['type','actorSeat'],
});

function endRound(next, reason, closingSeat=null, specialBlackThrees=false) {
  next.phase=PHASE.ROUND_END;
  next.turn={acquisition:null};
  next.roundEnd={reason,closingSeat,specialBlackThrees};
}

// Stock and discard are bottom→top. Keeping the last discard, reverse the
// rest so the oldest discarded card is now the next stock top (RUL-09/E-10).
function refillStock(next) {
  if (next.stock.length) return true;
  if (next.discardPile.length<=1) return false;
  next.stock=next.discardPile.slice(0,-1).reverse();
  next.discardPile=[next.discardPile.at(-1)];
  return true;
}

function drawStock(next) {
  const p=next.players[next.currentSeat];
  for (;;) {
    if (!refillStock(next)) {
      endRound(next,ROUND_END_REASON.STOCK_EXHAUSTED);
      return;
    }
    const cardId=next.stock.pop();
    if (isRedThree(cardId)) p.redThrees.push(cardId);
    else {p.hand.push(cardId); break;}
  }
  next.phase=PHASE.PLAY;
  next.turn={acquisition:ACQUISITION.STOCK};
}

function discard(next, action) {
  const p=next.players[next.currentSeat];
  const handIndex=p.hand.indexOf(action.cardId);
  const redIndex=p.redThrees.indexOf(action.cardId);
  requireAction(typeof action.cardId==='string' && (handIndex!==-1 || redIndex!==-1),
    'NOT_OWNED','Discard must be one card from your hand or your own visible red threes');
  const opening=openingStatus(next);
  requireAction(!opening.pending || opening.ready,'OPENING_THRESHOLD','Opening is incomplete');
  if (opening.ready) next.teams[p.teamId].opened=true;
  next.phase=PHASE.DISCARD; // transient within the atomic DISCARD operation
  if (handIndex!==-1) p.hand.splice(handIndex,1);
  else p.redThrees.splice(redIndex,1);
  next.discardPile.push(action.cardId);
  next.redThreeBlockRemaining=isRedThree(action.cardId)?3:Math.max(0,next.redThreeBlockRemaining-1);
  const special=p.hand.length===4 && p.hand.every(isBlackThree);
  if (p.hand.length===0 || special) {
    endRound(next,ROUND_END_REASON.CLOSED,p.seat,special);
    return;
  }
  next.currentSeat=nextSeat(p.seat);
  next.turn={acquisition:null};
  if (!next.stock.length && next.discardPile.length<=1) {
    endRound(next,ROUND_END_REASON.STOCK_EXHAUSTED);
    return;
  }
  next.phase=PHASE.DRAW;
}

/**
 * Authoritative pure transition. Input state comes from the game engine, not
 * the client's payload. Expected player rejection returns the unchanged input.
 * Engine corruption/invariant failures throw rather than masquerade as legal actions.
 */
export function applyAction(state, action) {
  assertState(state);
  try {
    requireAction(action && typeof action==='object' && !Array.isArray(action) &&
      typeof action.type==='string' && Object.hasOwn(FIELDS,action.type), 'INVALID_ACTION','Unknown/malformed action');
    requireAction(Object.keys(action).every(key=>FIELDS[action.type].includes(key)),
      'INVALID_ACTION','Unknown action field');
    requireAction(action.actorSeat===state.currentSeat,'WRONG_PLAYER','Only the current player can act');
    requireAction(state.phase!==PHASE.SETUP && state.phase!==PHASE.ROUND_END,
      'WRONG_PHASE','No actions before setup or after round end');
    const acquire=action.type===ACTION.DRAW || action.type===ACTION.TAKE;
    requireAction(acquire ? state.phase===PHASE.DRAW && state.turn.acquisition===null : state.phase===PHASE.PLAY,
      'WRONG_PHASE','An acquisition is allowed once; play/discard follows acquisition');
    const next=structuredClone(state);
    if (action.type===ACTION.DRAW) drawStock(next);
    else if (action.type===ACTION.TAKE) {
      takePile(next,action);
      next.phase=PHASE.PLAY;

    } else if (action.type===ACTION.DISCARD) discard(next,action);
    else play(next,action);
    assertState(next);
    return {ok:true,state:next.phase===PHASE.ROUND_END?settleRound(next):next};
  } catch (error) {
    if (error instanceof ActionError) return {ok:false,code:error.code,message:error.message,state};
    throw error;
  }
}
