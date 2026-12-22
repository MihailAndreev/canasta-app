import {applyAction, createDeck, shuffleDeck, createRoundState, resolveDealerDraw,
  dealRound, nextRound, points, bonus, threshold, openingStatus, isWild} from '../engine/index.js';

const fresh=()=>shuffleDeck(createDeck(),crypto.getRandomValues(new Uint32Array(1))[0]);

export function elect(deck=fresh){
  let seats=[0,1,2,3];
  const rounds=[];
  while(true){
    const cards=deck();
    const draws=seats.map((seat,i)=>({seat,cardId:cards[i]}));
    rounds.push(draws);
    const result=resolveDealerDraw(seats,draws);
    if(result.dealerSeat!==null)return {rounds,dealerSeat:result.dealerSeat};
    seats=result.tiedSeats;
  }
}

export function project(s){
  const seat=s.currentSeat, me=s.players[seat], opening=openingStatus(s);
  const players=s.players.map(p=>({seat:p.seat,teamId:p.teamId,count:p.hand.length,
    redThrees:[...p.redThrees],name:p===me?'Ти':'Играч '+(p.seat+1)+(p.teamId===me.teamId?' · партньор':'')}));
  const teams=[s.teams[me.teamId],s.teams[1-me.teamId]].map((t,i)=>{
    const melds=t.melds.map(m=>({...m,cards:[...m.cards],cardPoints:points(m.cards),canastaBonus:bonus(m)}));
    return {id:t.id,name:i?'Противници':'Нашият отбор',matchScore:t.matchScore,
      openingThreshold:threshold(t.matchScore),openingStatus:i?(t.opened?'OPEN':'CLOSED'):opening.status,
      melds,cardPoints:points(melds.flatMap(m=>m.cards)),canastaBonus:melds.reduce((n,m)=>n+m.canastaBonus,0)};
  });
  return {seat,currentSeat:seat,teamId:me.teamId,players,teams,opening,phase:s.phase,round:s.roundNumber,
    hand:[...me.hand],redThrees:[...me.redThrees],stockCount:s.stock.length,pileCount:s.discardPile.length,
    top:s.discardPile.at(-1),blockRemaining:s.redThreeBlockRemaining,canUndo:!!s.turn.undo,
    canPrepend:!!s.turn.runKey?.topAtStart,prependId:s.turn.runKey?.topAtStart?s.turn.runKey.id:null};
}

export function session(initial,deck=fresh){
  let state=initial;
  return {
    status(){
      const {phase,currentSeat,dealerSeat,roundNumber}=state;
      return {phase,currentSeat,dealerSeat,roundNumber};
    },
    bottom(){return state.phase==='SETUP'?state.stock.slice(0,3):[]},
    deal(options){state=dealRound(state,options)},
    next(){state=nextRound(state,deck())},
    view(){
      if(state.phase==='SETUP'||state.phase==='ROUND_END')throw Error('Table unavailable');
      return project(state);
    },
    summary(){return structuredClone(state.roundEnd)},
    act(action,autoExtra=false){
      let out=applyAction(state,action);
      // Ask the engine to try an extra wild from the hidden pile atomically.
      if(!out.ok&&autoExtra&&action.type==='TAKE'&&action.keyKind==='WILD_ONLY'&&out.code==='INVALID_KEY'){
        const extra=state.discardPile.slice(0,-1).filter(isWild);
        for(const id of extra){
          out=applyAction(state,{...action,additionalWildIds:[id]});
          if(out.ok)break;
        }
      }
      if(!out.ok)return {ok:false,code:out.code,message:out.message};
      state=out.state;
      return {ok:true};
    }
  };
}
export function start(){
  const {rounds,dealerSeat}=elect();
  return {rounds,game:session(createRoundState({deck:fresh(),dealerSeat}))};
}
