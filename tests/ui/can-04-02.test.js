import test from 'node:test';
import assert from 'node:assert/strict';
import {session,elect,start} from '../../src/ui/session.js';
import {createDeck,createRoundState} from '../../src/engine/index.js';
import {screenContent,dialogContent} from '../../src/ui/screens.js';
const deck=createDeck(), h=n=>'D1:H:'+n;
function scenario(hand,pile=[],opened=true){
 const s=createRoundState({deck,dealerSeat:3});
 s.players[0].hand=hand;s.discardPile=pile;s.teams[0].opened=opened;
 s.stock=deck.filter(id=>!hand.includes(id)&&!pile.includes(id));
 s.phase=pile.length?'DRAW':'PLAY';s.turn.acquisition=pile.length?null:'STOCK';
 return s;
}
const cmd=(type,fields={})=>({actorSeat:0,type,...fields});
test('dealer election, bottom, cut and four relative views',()=>{
 const {game:g}=start();const bottom=g.bottom();g.deal({takeBottomIds:bottom.slice(0,2),cutIndex:5});
 assert.deepEqual(g.bottom(),[]);
 for(let i=0;i<4;i++){
  const v=g.view(),actorSeat=v.seat;
  assert.equal(v.hand.length,13);
  assert.ok(v.players.every(p=>!p.hand));assert.ok(!v.stock&&!v.turn);
  assert.match(screenContent('play',v,[]),/Праг/);
  assert.ok(g.act({type:'DRAW',actorSeat}).ok);
  const after=g.view();assert.equal(after.hand.length,14);
  assert.equal(g.act({type:'DRAW',actorSeat}).code,'WRONG_PHASE');
  assert.deepEqual(g.view(),after);
  assert.ok(g.act({type:'DISCARD',actorSeat,cardId:after.hand[0]}).ok);
  assert.equal(g.status().currentSeat,(actorSeat+1)%4);
 }
});
test('tie redraw only for tied seats',()=>{
 const rows=[[h('A'),'D1:S:A',h(4),h(5)],[h(4),h(6)]];
 assert.equal(elect(()=>rows.shift()).dealerSeat,1);
});
test('atomic opening and take, rejected key, undo locked baseline',()=>{
 const cards=[h('A'),'D1:S:A','D1:C:A'],keys=[h(8),h(9)];
 const g=session(scenario([...cards,...keys,h(6),h(4)],[h(5),h(7)],false));
 const v=g.view();assert.match(dialogContent('take',v,[]),/openingKind/);
 const take=cmd('TAKE',{keyKind:'RUN',keyCardIds:keys,openingPackage:[{kind:'SET',cards}]});
 assert.equal(g.act({...take,keyCardIds:[h(8),h(4)]}).ok,false);assert.deepEqual(g.view(),v);
 assert.ok(g.act(take).ok);const locked=g.view();assert.equal(locked.opening.ready,true);
 assert.ok(g.act(cmd('ADD_TO_MELD',{meldId:locked.prependId,side:'PREPEND',cardIds:[h(6)]})).ok);
 assert.ok(g.act(cmd('UNDO')).ok);assert.deepEqual(g.view(),locked);
});
test('seven aces, closing and rotated next deal',()=>{
 const cards=deck.filter(id=>id.endsWith(':A')).slice(0,7);
 const g=session(scenario([...cards,h(4)],[],false));
 assert.ok(g.act(cmd('MELD',{meld:{kind:'SET',cards}})).ok);
 assert.ok(g.act(cmd('DISCARD',{cardId:h(4)})).ok);
 assert.partialDeepStrictEqual(g.summary().scores[0],{M:140,B:1000,C:100,delta:1240});
 g.next();assert.equal(g.status().dealerSeat,0);assert.equal(g.status().roundNumber,2);
});
test('hidden extra wild selected only through successful atomic take',()=>{
 const w=deck.filter(id=>id.startsWith('JOKER')||id.endsWith(':2'));
 const s=scenario([...w.slice(3,8),h(4)],[w[9],w[8]]);
 s.teams[0].melds=[{id:'wild',kind:'WILD_ONLY',cards:w.slice(0,3)}];
 s.stock=s.stock.filter(id=>!w.slice(0,3).includes(id));
 const g=session(s),a=cmd('TAKE',{keyKind:'WILD_ONLY',keyCardIds:w.slice(3,8)});
 assert.equal(g.act(a).ok,false);assert.ok(g.act(a,true).ok);
 assert.deepEqual(g.view().teams[0].melds.map(m=>m.cards.length),[7,3]);
});
test('page event handlers start, deal, draw, reject, discard and conceal hand',async t=>{
 const listeners={},root={addEventListener:(key,fn)=>listeners[key]=fn},dialog={showModal(){this.open=true},close(){this.open=false},addEventListener(){}};
 const node={focus(){},reportValidity:()=>true,valueAsNumber:0};
 const doc={querySelector:q=>q==='#game-app'?root:q==='#action-dialog'?dialog:node,getElementById:()=>node};
 t.mock.method(globalThis,'FormData',function(){this.get=()=>null});
 globalThis.document=doc;t.after(()=>delete globalThis.document);
 await import('../../scripts/pages/gamePage.js');
 function click(action,card){
  const button={dataset:{action,card},focus(){},closest:()=>false};
  listeners.click({target:{closest:()=>button}});
 }
 const submit=()=>listeners.submit({preventDefault(){},target:{id:'command-form'}});
 click('start');click('show');click('deal');click('draw');
 assert.match(root.innerHTML,/14 карти/);
 click('draw');assert.match(node.textContent,/WRONG_PHASE/);
 const id=root.innerHTML.match(/data-card="([^"]+)"/)[1];
 node.querySelectorAll=()=>[];
 click(null,id);click('discard');submit();
 assert.match(root.innerHTML,/Предай на играч/);assert.doesNotMatch(root.innerHTML,/data-card/);
});
