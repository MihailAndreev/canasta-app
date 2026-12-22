import {getCard,isNatural} from '../model/cards.js';
import {validateMeld} from '../rules/meld.js';
import {points,threshold} from '../rules/score.js';
import {requireAction as check} from './action-error.js';

function active(s) {
  const player=s.players[s.currentSeat];
  return {player,team:s.teams[player.teamId]};
}

export function openingStatus(s) {
  const {team}=active(s);
  const minimum=threshold(team.matchScore);
  const total=s.turn.openingPoints ?? points(team.melds.flatMap(m=>m.cards));
  const pending=!team.opened && team.melds.length>0;
  const ready=pending && (total>=minimum || s.turn.direct===true || s.turn.lockedOpening===true);
  return {minimum,total,pending,ready,status:team.opened?'OPEN':ready?'READY_TO_OPEN':'CLOSED'};
}

function owned(player,ids) {
  check(Array.isArray(ids) && ids.length>0 && new Set(ids).size===ids.length &&
    [...ids].every(id=>player.hand.includes(id)),'INVALID_CARDS','Select distinct cards from your hand');
}

export function newMeld(s,team,kind,cards,metadata={}) {
  const used=new Set(s.teams.flatMap(t=>t.melds.map(m=>m.id)));
  let n=1;
  while (used.has(`r${s.roundNumber}-t${team.id}-m${n}`)) n++;
  const meld={id:`r${s.roundNumber}-t${team.id}-m${n}`,kind,cards:[...cards],...metadata};
  team.melds.push(meld);
  return meld;
}

function prepend(s,m,ids) {
  const key=s.turn.runKey;
  check(key && key.id===m.id && key.topAtStart && ids.every(isNatural),
    'INVALID_PREPEND','Only the top side of this turn’s acquired run may be extended');
  const fromHand=ids.filter(id=>!key.pile.includes(id));
  check(fromHand.length+key.usedHand<=1,'INVALID_PREPEND','At most one pre-acquisition hand card');
  key.usedHand+=fromHand.length;
  return [...ids,...m.cards];
}

export function place(s,action) {
  const {player,team}=active(s);
  const add=action.type==='ADD_TO_MELD';
  const spec=action.meld;
  const ids=add?action.cardIds:spec?.cards;
  owned(player,ids);
  const first=!team.opened && team.melds.length===0;
  let m;
  if (add) {
    m=team.melds.find(item=>item.id===action.meldId);
    check(m && [undefined,'END','PREPEND'].includes(action.side),'INVALID_MELD','Unknown meld or side');
  } else {
    check(['SET','RUN','WILD_ONLY'].includes(spec.kind),'INVALID_MELD','Unknown meld kind');
    if (spec.kind==='SET') m=team.melds.find(item=>item.kind==='SET' &&
      getCard(item.cards[0]).rank===getCard(ids[0]).rank);
    if (spec.kind==='WILD_ONLY') check(!team.melds.some(item=>item.kind==='WILD_ONLY' && item.cards.length<7),
      'UNFINISHED_WILD','Finish existing wild meld first');
  }
  if (m) {
    const cards=action.side==='PREPEND'?prepend(s,m,ids):[...m.cards,...ids];
    validateMeld({...m,cards});
    m.cards=cards;
  } else {
    const meta=validateMeld(spec,first);
    newMeld(s,team,spec.kind,ids,meta);
    if (!team.opened && ids.length===7) s.turn.direct=true;
  }
  player.hand=player.hand.filter(id=>!ids.includes(id));
}

export function openBeforeTake(s,action) {
  const pkg=action.openingPackage;
  check(Array.isArray(pkg) && pkg.length>0,'INVALID_OPENING','Expected an opening package');
  const reserved=new Set([...action.keyCardIds,...(action.additionalWildIds??[])]);
  for (const meld of pkg) {
    check(Array.isArray(meld?.cards) && !meld.cards.some(id=>reserved.has(id)),
      'INVALID_OPENING','Opening and key must be disjoint');
    place(s,{type:'MELD',meld});
  }
  const opening=openingStatus(s);
  check(opening.ready,'OPENING_THRESHOLD','Opening must qualify before pile acquisition');
  return opening.total;
}

export function play(s,action) {
  const {player,team}=active(s);
  if (action.type==='UNDO') {
    const undo=s.turn.undo;
    check(undo,'NOTHING_TO_UNDO','No optional plays to undo');
    player.hand=undo.hand;
    team.melds=undo.melds;
    s.turn=undo.turn;
    return;
  }
  if (!s.turn.undo) {
    s.turn.undo=structuredClone({hand:player.hand,melds:team.melds,turn:s.turn});
  }
  place(s,action);
}
