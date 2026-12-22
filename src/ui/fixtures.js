// CAN-04-01: presentation-only data, no engine state or hidden cards transmitted.
// Engine card catalog and score helpers are reused solely to construct demo data.
import { CARD_CATALOG, getCard } from '../engine/model/cards.js';
import { points, bonus, threshold } from '../engine/rules/score.js';
const ids = (...items) => items.map(item => 'D1:'+item);
const hand = [...ids('C:3','S:4','H:5','C:7','D:7','S:8','H:10','C:Q','H:2','C:K','S:K','D:A','S:A'), 'D2:C:7'];
const red = ids('H:3');
const meld = (id, kind, cards, direction) => ({id,kind,cards,direction,cardPoints:points(cards),canastaBonus:bonus({kind,cards})});
const aces = CARD_CATALOG.filter(c=>c.rank==='A' && !hand.includes(c.id)).map(c=>c.id);
const own = [meld('m-a','SET',aces.slice(0,3)),meld('m-b','RUN',ids('D:4','D:5','D:6'),'UP')];
const other = [meld('m-c','SET',ids('H:9','S:9','D:9'))];
const top = 'D1:H:K';
const player = (seat,teamId,name,count,redThrees=[]) => ({seat,teamId,name,count,redThrees});
const team = (id,name,matchScore,melds,openingStatus) => ({
  id,name,matchScore,openingThreshold:threshold(matchScore),openingStatus,melds,
  cardPoints:points(melds.flatMap(m=>m.cards)),canastaBonus:melds.reduce((sum,m)=>sum+m.canastaBonus,0)
});
const scores = [
 {M:140,H:0,B:1000,R:100,K:0,C:100,delta:1340,before:2450,after:3790,hasCanasta:true},
 {M:15,H:35,B:0,R:-100,K:-100,C:0,delta:-250,before:3120,after:2870,hasCanasta:false}
];
export const scenarios = [
  ['home','Начало'],['setup','Подготовка'],['draw','Теглене / куп'],['closed','Отваряне + куп'],
  ['play','Игрови действия'],['blocked','Блокиран куп'],['long','Голяма ръка'],
  ['waiting','Чужд ход'],['round','Край на раздаване'],['match','Край на партия'],['rules','Правила']
];
export function fixture(scenario='play') {
  const local = {
    hand:[...hand],redThrees:[...red],seat:0,teamId:0,
    players:[player(0,0,'Ти',hand.length,red),player(1,1,'Противник 1',11,ids('D:3')),player(2,0,'Партньор',9,[]),player(3,1,'Противник 2',10,[])],
    teams:[team(0,'Нашият отбор',2450,own,'OPEN'),team(1,'Противници',3120,other,'OPEN')],
    currentSeat:0,round:3,phase:'PLAY',stockCount:49,pileCount:12,top,blockRemaining:0,
    canUndo:true,canPrepend:false,feedback:'',scoreBreakdown:null
  };
  if (['draw','closed','blocked'].includes(scenario)) {
    local.phase='DRAW';local.canUndo=false;local.hand.pop();
    if(scenario==='closed') local.teams[0]=team(0,'Нашият отбор',2450,[],'CLOSED');
    if(scenario==='blocked') local.blockRemaining=2;
  }
  if(scenario==='waiting'){local.currentSeat=1;local.phase='DRAW';local.canUndo=false;}
  if(scenario==='long'){
    // 72 distinct visible cards; never truncates the hand at two rows.
    const unavailable=new Set([...red,top,...local.players.flatMap(p=>p.redThrees),...own.flatMap(m=>m.cards),...other.flatMap(m=>m.cards)]);
    local.hand=CARD_CATALOG.filter(c=>c.rank!=='3'&&!unavailable.has(c.id)).slice(0,72).map(c=>c.id);
    local.stockCount=5;local.pileCount=1; local.players[1].count=6;local.players[2].count=5;local.players[3].count=7;
    local.canPrepend=true;
  }
  if(['round','match'].includes(scenario)){
    local.phase='ROUND_END';local.hand=[];local.canUndo=false;
    const final=structuredClone(scores);
    if(scenario==='match'){final[0].before=9000;final[0].after=10340;}
    local.scoreBreakdown=final;
    local.teams[0]=team(0,'Нашият отбор',final[0].after,[meld('m-final','SET',CARD_CATALOG.filter(c=>c.rank==='A').slice(0,7).map(c=>c.id))],'OPEN');
    local.teams[1].matchScore=final[1].after;
    local.winner=scenario==='match'?0:null;
  }
  local.players[0].count=local.hand.length;
  // Counts are synthetic, but still conserve the 110-card deck.
  const exposed=local.players.reduce((n,p)=>n+p.count+p.redThrees.length,0)+local.teams.flatMap(t=>t.melds).reduce((n,m)=>n+m.cards.length,0)+local.pileCount;
  local.stockCount=110-exposed;
  return structuredClone(local);
}
export function face(id){return getCard(id);}
