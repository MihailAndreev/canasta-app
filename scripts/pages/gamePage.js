import {fixture,scenarios,face} from '../../src/ui/fixtures.js';
import {shell,screenContent,dialogContent} from '../../src/ui/screens.js';
import {card,esc} from '../../src/ui/components.js';
const root=document.querySelector('#game-app');
let screen,view,selection=[],dialogSelection=[],dialogAction=null,packageMelds=[],trigger=null;
function currentScreen(){const id=location.hash.slice(1);return scenarios.some(([key])=>key===id)?id:'play';}
function render(){
 screen=currentScreen();view=fixture(screen);selection=[];dialogSelection=[];dialogAction=null;packageMelds=[];
 root.innerHTML=shell(screen,screenContent(screen,view,selection));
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
function preview(command){
 // Only emits a typed intent. CAN-04-02 will dispatch to authoritative engine.
 root.dispatchEvent(new CustomEvent('canastify:preview-intent',{detail:structuredClone(command)}));
 message('Демо: '+command.type+' · командата е подготвена, не е изпълнена.');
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
 if(action==='setup'){
  const cut=document.querySelector('#cut-position');
  if(!cut.checkValidity()){cut.reportValidity();return;}
  message('Демо: избрани '+selection.length+' карти, позиция '+cut.value+'. Не се раздават реални карти.');return;
 }
 if(action==='draw'||action==='undo'){preview({type:action.toUpperCase(),actorSeat:view.seat});return;}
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
 closeDialog();preview(command);
});
root.addEventListener('change',e=>{if(e.target.id==='scenario')location.hash=e.target.value;});
window.addEventListener('hashchange',()=>{render();document.querySelector('#main').focus();});
render();
