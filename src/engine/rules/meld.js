import {getCard, isNatural, isWild, RANKS} from '../model/cards.js';
import {requireAction as check} from '../actions/action-error.js';

export function validPattern(pattern, first=false) {
  if (typeof pattern !== 'string' || pattern.length<3 || /[^NW]/.test(pattern) ||
      !pattern.startsWith(first?'NNN':'NN') || pattern.slice(7).includes('W')) return false;
  let previous=0, total=0;
  for (const block of pattern.match(/N+|W+/g)) {
    if (block[0]==='N') previous=block.length;
    else {
      total+=block.length;
      if (block.length>=previous || total>3) return false;
    }
  }
  return true;
}

// The input order is significant even in sets because wild positions matter.
export function validateMeld({kind,cards,direction}, first=false) {
  check(Array.isArray(cards) && cards.length>=3 && new Set(cards).size===cards.length,
    'INVALID_MELD','Expected at least three distinct cards');
  if (kind==='WILD_ONLY') {
    check(cards.length<=7 && cards.every(isWild),'INVALID_MELD','Invalid wild-only combination');
    return {kind};
  }
  const pattern=cards.map(id=>isNatural(id)?'N':isWild(id)?'W':'X').join('');
  check(validPattern(pattern,first),'INVALID_MELD','Illegal natural/wild placement');
  const {rank,suit}=getCard(cards[0]);
  if (kind==='SET') {
    check(cards.every(id=>isWild(id)||getCard(id).rank===rank),'INVALID_MELD','Mixed ranks in set');
    return {kind};
  }
  const start=RANKS.indexOf(rank);
  const step=start<RANKS.indexOf('9')?1:-1;
  const dir=step===1?'UP':'DOWN';
  check(kind==='RUN' && rank!=='9' && (direction===undefined || direction===dir),
    'INVALID_MELD','Illegal run start or direction');
  cards.forEach((id,i)=>{
    const pos=start+step*i;
    check(pos>=2 && pos<RANKS.length && !(i===6 && RANKS[pos]==='9') &&
      (isWild(id)||(getCard(id).suit===suit && getCard(id).rank===RANKS[pos])),
      'INVALID_MELD','Illegal run position');
  });
  return {kind,direction:dir,suit};
}
