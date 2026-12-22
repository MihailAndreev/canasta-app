import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,scenarios} from '../../src/ui/fixtures.js';
import {card,scoreBreakdown,actionBar} from '../../src/ui/components.js';
import {screenContent,dialogContent} from '../../src/ui/screens.js';
test('all preview scenarios render',()=>{
 for(const [screen] of scenarios)assert.ok(screenContent(screen,fixture(screen),[]).length>100);
});
test('distinct physical IDs distinguish identical faces and preserve order',()=>{
 const a=card('D1:C:7',{selectable:true,selected:true,order:1});
 const b=card('D2:C:7',{selectable:true,selected:true,order:2});
 assert.match(a,/data-card="D1:C:7"/);assert.match(b,/data-card="D2:C:7"/);
 assert.match(a,/aria-pressed="true"/);assert.notEqual(a,b);
});
test('large hand renders every card exactly once',()=>{
 const v=fixture('long');assert.equal(v.hand.length,72);assert.equal(new Set(v.hand).size,72);
 const html=screenContent('long',v,[]);
 for(const id of v.hand)assert.equal(html.split('data-card="'+id+'"').length,2);
});
test('phase actions and blocked pile are represented',()=>{
 assert.match(actionBar(fixture('blocked')),/data-action="take" disabled/);
 assert.match(actionBar(fixture('play')),/data-action="draw" disabled/);
 assert.match(actionBar(fixture('waiting')),/data-action="meld" disabled/);
 assert.doesNotMatch(actionBar(fixture('draw')),/data-action="draw" disabled/);
});
test('opening package and key rendered as separate choices',()=>{
 const v=fixture('closed'),html=dialogContent('take',v,[]);
 assert.match(html,/name="keyKind"/);assert.match(html,/name="openingKind"/);assert.match(html,/package-add/);
 assert.doesNotMatch(html,/discardPile|stockOrder|undoSnapshot/);
});
test('score shows cards, bonus and closing separately',()=>{
 const v=fixture('round');assert.match(scoreBreakdown(v),/Свалени картови точки/);
 assert.match(scoreBreakdown(v),/Бонус канасти/);assert.match(scoreBreakdown(v),/Бонус затваряне/);
 assert.equal(v.scoreBreakdown[0].M,140);assert.equal(v.scoreBreakdown[0].B,1000);assert.equal(v.scoreBreakdown[0].C,100);
});
test('display does not contain opponents hands, stock order or private turn snapshot',()=>{
 const v=fixture('play');
 assert.ok(v.players.every(p=>!('hand' in p)));
 assert.ok(!('stock' in v)&&!('discardPile' in v)&&!('turn' in v));
 const html=screenContent('play',v,[]);assert.ok(!html.includes('undoSnapshot'));
});
test('synthetic table counts conserve total number of cards',()=>{
 for(const [screen] of scenarios){
  const v=fixture(screen);
  assert.equal(v.stockCount+v.pileCount+v.players.reduce((n,p)=>n+p.count+p.redThrees.length,0)+v.teams.flatMap(t=>t.melds).reduce((n,m)=>n+m.cards.length,0),110,screen);
  assert.ok(v.stockCount>=0,screen);
 }
});
