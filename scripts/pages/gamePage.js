import {start} from '../../src/ui/session.js';
import {getCard as face} from '../../src/engine/index.js';
import {screenContent,dialogContent} from '../../src/ui/screens.js';
import {card,esc,scoreBreakdown} from '../../src/ui/components.js';
const root=document.querySelector('#game-app');
let game,view,selection=[],dialogSelection=[],dialogAction=null,packageMelds=[],trigger=null;
function page(body){
 selection=[];dialogSelection=[];packageMelds=[];dialogAction=null;trigger=null;view=null;
 root.innerHTML='<header class="app-header"><strong class="brand">♠ Canastify <span>2.0</span></strong><span>Локална партия · 4 играчи</span><button data-action="rules">Правила</button></header><main id="main" tabindex="-1">'+body+'</main><dialog id="action-dialog" aria-labelledby="dialog-title"></dialog>';
 document.querySelector('#main').focus();
}
function home(){
 page('<section class="intro"><h1>Българска канаста</h1><p>Играчите се редуват на едно устройство. При презареждане партията се губи.</p><button class="primary" data-action="start">Нова партия</button></section>');
}
function pass(rounds=[]){
 const s=game.status();
 const election=rounds.map(row=>'<div class="setup-cards">'+row.map(d=>'<span>Играч '+(d.seat+1)+' '+card(d.cardId)+'</span>').join('')+'</div>').join('');
 page('<section class="intro"><h1>Предай на играч '+(s.currentSeat+1)+'</h1>'+election+'<p>Раздаване '+s.roundNumber+' · Раздава играч '+(s.dealerSeat+1)+'</p><button class="primary" data-action="show">'+(s.phase==='SETUP'?'Виж последните три карти':'Покажи ръката')+'</button></section>');
}
function show(){
 if(game.status().phase==='SETUP'){
  page('<section class="detail-screen"><h1>Избери от 0 до 3 карти</h1><div class="setup-cards">'+game.bottom().map(id=>card(id,{selectable:true})).join('')+'</div><label>Цепене <input id="cut-position" required type="number" min="0" max="109" value="0"></label><button data-action="deal">Раздай</button><p id="feedback" role="status"></p></section>');
  return;
 }
 const v=game.view();
 page(screenContent('play',v,[]));view=v;
 const a=v.opening;
 message(v.phase==='DRAW'?'Тегли или вземи купа.':a.pending?'Отваряне '+a.total+' / '+a.minimum+(a.ready?' · Готово за потвърждение при хвърляне':' · Добави точки или отмени'):'Свали, добави или хвърли карта.');
}
function end(){
 const r=game.summary();
 const teams=['1 и 3','2 и 4'].map(name=>({name}));
 page('<section class="detail-screen"><h1>'+(r.winner!==null?'Печелят играчи '+teams[r.winner].name:r.tieBreak?'Равенство · допълнително раздаване':'Край на раздаването')+'</h1><p>'+(r.closingSeat===null?'Изчерпано тесте':'Затвори играч '+(r.closingSeat+1))+'</p>'+scoreBreakdown({teams,scoreBreakdown:r.scores})+(r.winner===null?'<button data-action="next">Следващо раздаване</button>':'<button data-action="start">Нова партия</button>')+'</section>');
}
function dispatch(command,auto=false){
 const result=game.act(command,auto);
 if(!result.ok){
  message('Отказ · '+result.code+' — '+result.message,!!dialogAction);
  return;
 }
 if(dialogAction)closeDialog();
 if(game.status().phase==='ROUND_END')end();
 else if(command.type==='DISCARD')pass();
 else show();
}
function message(text,inside=false){const node=document.getElementById(inside?'dialog-feedback':'feedback');if(node)node.textContent=text;}
function toggle(list,id,single=false){const i=list.indexOf(id);if(i!==-1)list.splice(i,1);else {if(single)list.length=0;list.push(id);}}
function updateSelection(dialog=false){
 const list=dialog?dialogSelection:selection;
 const scope=dialog?document.querySelector('#action-dialog'):document.querySelector('#main');
 scope.querySelectorAll('button[data-card]').forEach(b=>{
  const n=list.indexOf(b.dataset.card);
  b.classList.toggle('selected',n!==-1);b.setAttribute('aria-pressed',String(n!==-1));
  b.querySelector('.selected-order')?.remove();
  if(n!==-1){const badge=document.createElement('span');badge.className='selected-order';badge.setAttribute('aria-hidden','true');badge.textContent=n+1;b.append(badge);}
 });
 const count=document.querySelector('#selection-count');if(count&&!dialog)count.textContent=selection.length;
}
function closeDialog(){
 const d=document.querySelector('#action-dialog');if(d.open)d.close();
 dialogAction=null;packageMelds=[];trigger?.focus();
}
function showDialog(action,button,target){
 if(action==='add'&&!view.teams[0].melds.length){message('Няма комбинация за добавяне.');return;}
 trigger=button;dialogAction=action;dialogSelection=selection.filter(id=>action==='discard'||view.hand.includes(id));packageMelds=[];
 const d=document.querySelector('#action-dialog');d.innerHTML=dialogContent(action,view,dialogSelection,target);
 d.showModal();d.addEventListener('close',()=>{dialogAction=null;packageMelds=[];trigger?.focus();},{once:true});
}
function renderPackage(){
 const node=document.querySelector('#package-list');
 if(node)node.innerHTML=packageMelds.map(m=>'<div class="package-entry"><strong>'+esc(m.kind)+'</strong><div>'+m.cards.map(id=>card(id,{mini:true})).join('')+'</div></div>').join('');
}
root.addEventListener('click',event=>{
 const button=event.target.closest('button');
 if(!button||button.disabled)return;
 if(button.dataset.card){
  const dialog=Boolean(button.closest('dialog'));
  if(dialog&&packageMelds.some(m=>m.cards.includes(button.dataset.card))){message('Тази карта вече е в пакета.',true);return;}
  toggle(dialog?dialogSelection:selection,button.dataset.card,dialogAction==='discard'&&dialog);
  updateSelection(dialog);return;
 }
 const action=button.dataset.action;if(!action)return;
 if(action==='start'){const started=start();game=started.game;pass(started.rounds);return;}
 if(action==='show'){show();return;}
 if(action==='next'){game.next();pass();return;}
 if(action==='deal'){
  const cut=document.querySelector('#cut-position');
  cut.max=109-selection.length;
  if(!cut.reportValidity())return;
  game.deal({takeBottomIds:selection,cutIndex:cut.valueAsNumber});show();return;
 }
 if(action==='rules'){
  const d=document.querySelector('#action-dialog');
  d.innerHTML='<button data-action="cancel">Затвори</button>'+screenContent('rules',{},[]).replace(/<a href=.*?<\/a>/,'').replace('<h1>','<h1 id="dialog-title">');
  d.showModal();return;
 }
 if(action==='sort'){
  const rank=['2','3','4','5','6','7','8','9','10','J','Q','K','A','JOKER'];
  view.hand.sort((a,b)=>rank.indexOf(face(a).rank)-rank.indexOf(face(b).rank)||a.localeCompare(b));
  const row=root.querySelector('.hand-cards');
  for(const id of view.hand){const item=[...row.children].find(el=>el.dataset.card===id);if(item)row.append(item);}
  message('Картите са подредени по ранг.');return;
 }
 if(action==='clear'){selection=[];updateSelection();return;}
 if(action==='cancel'){closeDialog();return;}
 if(action==='package-add'){
  if(!dialogSelection.length){message('Избери карти за пакета.',true);return;}
  const f=new FormData(document.querySelector('#command-form'));
  packageMelds.push({kind:f.get('openingKind'),cards:[...dialogSelection]});
  dialogSelection=[];renderPackage();updateSelection(true);message('Добавено в черновата на пакета.',true);return;
 }
 if(action==='package-clear'){packageMelds=[];renderPackage();return;}
 if(action==='draw'||action==='undo'){dispatch({type:action.toUpperCase(),actorSeat:view.seat});return;}
 if(['meld','take','add','discard','target'].includes(action)){
  if(view.phase!=='PLAY'&&action!=='take'){message('Действието е достъпно след теглене.');return;}
  if(view.currentSeat!==view.seat){message('Не си на ход.');return;}
  showDialog(action==='target'?'add':action,button,button.dataset.meld);
 }
});
root.addEventListener('submit',event=>{
 if(event.target.id!=='command-form')return;
 event.preventDefault();
 const f=new FormData(event.target),ids=[...dialogSelection];
 if(!ids.length){message('Избери карти.',true);return;}
 if(dialogAction==='discard'&&ids.length!==1){message('Избери точно една карта.',true);return;}
 const command={type:({meld:'MELD',add:'ADD_TO_MELD',discard:'DISCARD',take:'TAKE'})[dialogAction],actorSeat:view.seat};
 if(dialogAction==='meld'){command.meld={kind:f.get('kind'),cards:ids};if(f.get('kind')==='RUN'&&f.get('direction'))command.meld.direction=f.get('direction');}
 if(dialogAction==='add'){command.meldId=f.get('meldId');command.cardIds=ids;command.side=f.get('side');}
 if(dialogAction==='discard')command.cardId=ids[0];
 if(dialogAction==='take'){command.keyKind=f.get('keyKind');command.keyCardIds=ids;if(command.keyKind==='RUN'&&f.get('direction'))command.runDirection=f.get('direction');if(packageMelds.length)command.openingPackage=structuredClone(packageMelds);}
 const extra=f.get('extra');
 if(command.type==='TAKE'&&command.keyKind==='WILD_ONLY'&&extra&&extra!=='auto')command.additionalWildIds=[extra];
 dispatch(command,extra==='auto');
});
home();
