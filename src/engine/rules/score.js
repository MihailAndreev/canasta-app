import {getCard,isWild,isBlackThree} from '../model/cards.js';
import {assertState,createRoundState,rotateDealer,PHASE} from '../state/state.js';

export function cardPoints(id) {
  const {rank}=getCard(id);
  if (rank==='3') return 0; // handled separately by zone
  if (rank==='JOKER') return 50;
  if (rank==='A'||rank==='2') return 20;
  return ['10','J','Q','K'].includes(rank)?10:5;
}
export const points=ids=>ids.reduce((sum,id)=>sum+cardPoints(id),0);
export const threshold=score=>score<2500?60:score<5000?90:score<7500?120:150;

export function bonus({kind,cards}) {
  if (cards.length<7) return 0;
  if (kind==='WILD_ONLY') return cards.filter(id=>getCard(id).rank==='JOKER').length>=4?1500:1000;
  const aces=kind==='SET' && getCard(cards[0]).rank==='A';
  return cards.some(isWild)?(aces?500:300):(aces?1000:500);
}

export function matchResult(scores) {
  const [a,b]=scores;
  const target=Math.max(a,b)>=10000;
  return {winner:target && a!==b?(a>b?0:1):null, tieBreak:target && a===b};
}

function breakdown(state,team) {
  const hasCanasta=team.melds.some(m=>m.cards.length>=7);
  const sign=hasCanasta?1:-1;
  const M=points(team.melds.flatMap(m=>m.cards));
  const B=team.melds.reduce((sum,m)=>sum+bonus(m),0);
  let H=0,R=0,K=0,C=0;
  for (const seat of team.playerSeats) {
    const {hand,redThrees}=state.players[seat];
    const closing=state.roundEnd.closingSeat===seat;
    H+=points(hand);
    R+=sign*100*redThrees.length;
    const blacks=hand.filter(isBlackThree).length;
    K+=blacks===4?(closing && state.roundEnd.specialBlackThrees?sign*2000:-2000):-100*blacks;
    if (closing) C=100;
  }
  const delta=sign*M-H+B+R+K+C;
  return {hasCanasta,M,H,B,R,K,C,delta,before:team.matchScore,after:team.matchScore+delta};
}

// Pure, idempotent settlement. Only the transition into ROUND_END calls this.
export function settleRound(state) {
  assertState(state);
  if (state.phase!==PHASE.ROUND_END) throw new Error('Round still active');
  if (state.roundEnd.scores) return structuredClone(state);
  const next=structuredClone(state);
  const scores=state.teams.map(t=>breakdown(state,t));
  next.teams.forEach(t=>{t.matchScore=scores[t.id].after;});
  Object.assign(next.roundEnd,{scores,...matchResult(scores.map(s=>s.after))});
  assertState(next);
  return next;
}

export function nextRound(state,deck) {
  const settled=settleRound(state);
  if (settled.roundEnd.winner!==null) throw new Error('Match finished');
  return createRoundState({deck,dealerSeat:rotateDealer(settled.dealerSeat),
    roundNumber:settled.roundNumber+1,matchScores:settled.teams.map(t=>t.matchScore)});
}
