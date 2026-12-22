import {getCard as face} from '../engine/model/cards.js';
export const suits={C:'♣',D:'♦',H:'♥',S:'♠'};
const suitNames={C:'спатия',D:'каро',H:'купа',S:'пика'};
export const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fmt = n => new Intl.NumberFormat('bg-BG').format(n);
export const phaseLabel = {DRAW:'Теглене',PLAY:'Игрови действия',ROUND_END:'Край на раздаване'};
const openLabel={CLOSED:'Неотворен',OPEN:'Отворен',READY_TO_OPEN:'Готов за отваряне'};
export function card(id,{selectable=false,selected=false,mini=false,scope='hand',order=0}={}){
  const c=face(id),symbol=suits[c.suit]??'★',rank=c.rank==='JOKER'?'JOKER':c.rank;
  const label=c.rank==='JOKER'?'Жокер '+id.split(':')[1]:rank+' '+suitNames[c.suit]+', тесте '+id[1];
  const inner='<span class="rank">'+rank+'</span><span class="suit" aria-hidden="true">'+symbol+'</span><span class="card-foot" aria-hidden="true">'+(rank==='JOKER'?'W':symbol)+'</span>'+(selected?'<span class="selected-order" aria-hidden="true">'+order+'</span>':'');
  const cls='playing-card'+(mini?' mini':'')+(['D','H'].includes(c.suit)?' red':'')+(selected?' selected':'')+(rank==='JOKER'?' joker':'');
  return selectable?'<button type="button" class="'+cls+'" data-card="'+esc(id)+'" data-scope="'+esc(scope)+'" aria-label="'+esc(label)+'" aria-pressed="'+selected+'">'+inner+'</button>':
    '<span class="'+cls+'" role="img" aria-label="'+esc(label)+'">'+inner+'</span>';
}
export function playerTile(p,active,ownTeam){
  return '<article class="player-tile '+(active?'active-player':'')+'"><div class="avatar '+(p.teamId===ownTeam?'ally':'rival')+'" aria-hidden="true">'+(p.seat+1)+'</div><div class="player-details"><strong>'+esc(p.name)+'</strong><span>'+fmt(p.count)+' карти · '+p.redThrees.length+' червени 3</span></div><div class="red-display">'+p.redThrees.map(id=>card(id,{mini:true})).join('')+'</div>'+(active?'<span class="turn-badge">На ход</span>':'')+'</article>';
}
export function scoreBoard(teams){
  return '<section class="scoreboard" aria-label="Резултат">'+teams.map(t=>'<article class="score-tile"><div><strong>'+esc(t.name)+'</strong><p>'+esc(openLabel[t.openingStatus])+' · Праг '+fmt(t.openingThreshold)+'</p></div><span class="score-value">'+fmt(t.matchScore)+'</span></article>').join('')+'</section>';
}
export function meldGroup(m,own,enabled){
  const kind={SET:'Еднакви',RUN:'Поредица',WILD_ONLY:'Двойки и жокери'}[m.kind];
  return '<article class="meld-group '+(m.canastaBonus?'complete':'')+'"><div class="meld-title"><strong>'+esc(kind)+(m.direction?' · '+(m.direction==='UP'?'↑':'↓'):'')+'</strong><span>'+m.cards.length+' карти</span></div><div class="meld-cards">'+m.cards.map(id=>card(id,{mini:true})).join('')+'</div><div class="meld-meta"><span>Карти '+fmt(m.cardPoints)+' т.</span>'+(m.canastaBonus?'<span class="bonus">Канаста +'+fmt(m.canastaBonus)+'</span>':'')+'</div>'+(own?'<button type="button" class="meld-target" data-action="target" data-meld="'+esc(m.id)+'" '+(enabled?'':'disabled')+'>Добави към тази комбинация</button>':'')+'</article>';
}
export function meldPanel(t,own,enabled=false){
  return '<section class="meld-panel"><h2>'+esc(t.name)+'</h2><p class="panel-summary">Картови точки: '+fmt(t.cardPoints)+' · Бонус: '+fmt(t.canastaBonus)+'</p><div class="meld-grid">'+(t.melds.length?t.melds.map(m=>meldGroup(m,own,enabled)).join(''):'<p class="empty">Няма свалени комбинации</p>')+'</div></section>';
}
export function piles(v){
  return '<section class="piles" aria-label="Тесте и куп"><div class="pile"><div class="card-back" aria-hidden="true">♠</div><strong>Тесте · '+v.stockCount+'</strong></div><div class="pile">'+(v.top?card(v.top):'<div class="empty-card">Празен</div>')+'<strong>Куп · '+v.pileCount+'</strong>'+(v.blockRemaining?'<span class="blocked">Блокиран: '+v.blockRemaining+' хода</span>':'')+'</div><div class="turn-pill">'+esc(v.players[v.currentSeat].name)+' '+(v.currentSeat===v.seat?'си на ход':'е на ход')+'<small>'+phaseLabel[v.phase]+'</small></div></section>';
}
export function playerHand(v,selection){
  const render = (id,scope) => card(id,{selectable:true,selected:selection.includes(id),order:selection.indexOf(id)+1,scope});
  return '<section class="hand-area" aria-label="Твоята ръка"><div class="hand-header"><div><h2>Твоята ръка</h2><span>'+v.hand.length+' карти · <span id="selection-count">'+selection.length+'</span> избрани</span></div><div class="sort-controls"><button data-action="sort" type="button">Подреди</button><button data-action="clear" type="button">Изчисти избор</button></div></div><div class="hand-layout"><div class="red-zone"><strong>Червени 3 · '+v.redThrees.length+'</strong><div class="red-cards">'+(v.redThrees.map(id=>render(id,'red')).join('')||'<span>Няма</span>')+'</div></div><div class="hand-scroll" aria-label="Карти в ръката" tabindex="0"><div class="hand-cards">'+(v.hand.map(id=>render(id,'hand')).join('')||'<p class="empty">Няма карти</p>')+'</div></div></div></section>';
}
export function actionBar(v){
  const own=v.currentSeat===v.seat,draw=own&&v.phase==='DRAW',play=own&&v.phase==='PLAY';
  const btn=(id,label,enabled,cls='')=>'<button type="button" class="'+cls+'" data-action="'+id+'" '+(enabled?'':'disabled')+'>'+label+'</button>';
  return '<section class="action-area" aria-label="Игрови действия"><div class="action-bar">'+btn('draw','Тегли',draw,'primary')+btn('take','Вземи купа',draw&&!v.blockRemaining&&v.pileCount>1&&face(v.top).rank!=='3','primary')+btn('meld','Свали комбинация',play)+btn('add','Добави',play&&v.teams[0].melds.length>0)+btn('undo','Отмени',play&&v.canUndo)+btn('discard','Хвърли',play&&(!v.opening?.pending||v.opening.ready),'discard-btn')+'</div><p class="feedback" id="feedback" role="status" aria-live="polite">'+(own?'Избери действие.':'Изчакай своя ход.')+'</p></section>';
}
export function scoreBreakdown(v){
  const rows=[['M','Свалени картови точки'],['B','Бонус канасти'],['H','Карти в ръцете'],['R','Червени тройки'],['K','Черни тройки'],['C','Бонус затваряне'],['delta','Резултат от раздаването'],['before','Предишен резултат'],['after','Общ резултат']];
  return '<table class="score-table"><thead><tr><th scope="col">Компонент</th>'+v.teams.map(t=>'<th scope="col">'+esc(t.name)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(([key,label])=>'<tr class="'+(['delta','after'].includes(key)?'total-row':'')+'"><th scope="row">'+label+'</th>'+v.scoreBreakdown.map(s=>'<td>'+fmt(key==='M'?(s.hasCanasta?s.M:-s.M):key==='H'?-s.H:s[key])+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
