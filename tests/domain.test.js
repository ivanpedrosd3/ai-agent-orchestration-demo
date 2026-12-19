import test from 'node:test';import assert from 'node:assert/strict';import {evaluate,mockProvider,routeFor,allowedTool,ticketArgs} from '../src/domain.ts';
const input={prompt:'What are your prices?',history:0,scenario:'normal',attempt:1};
test('routing and specialist result',async()=>{assert.equal(routeFor('price'),'sales');assert.equal(routeFor('broken'),'support');const r=await evaluate(mockProvider,input,100);assert.equal(r.ok,true);assert.equal(r.value.route,'sales');});
test('transient retry',async()=>{const a=await evaluate(mockProvider,{...input,scenario:'retry'},100);assert.equal(a.retry,true);assert.equal((await evaluate(mockProvider,{...input,scenario:'retry',attempt:2},100)).ok,true);});
test('budget and tool allowlist',async()=>{assert.equal((await evaluate(mockProvider,input,1)).error,'budget exceeded');assert.equal((await evaluate(mockProvider,{...input,scenario:'unauthorized'},100)).error,'tool denied');assert.equal(allowedTool('delete_all'),false);assert.notEqual(ticketArgs('a'),ticketArgs('b'));});
test('timeout',async()=>{const keep=setInterval(()=>{},100);try{assert.equal((await evaluate(mockProvider,{...input,scenario:'timeout'},100,15)).error,'timeout');}finally{clearInterval(keep);}});

test('follow-up keeps the prior specialist',async()=>{const r=await evaluate(mockProvider,{...input,prompt:'And what about that?',history:1,previousRoute:'sales'},100);assert.equal(r.value.route,'sales');assert.match(r.value.answer,/Prior session/);});
