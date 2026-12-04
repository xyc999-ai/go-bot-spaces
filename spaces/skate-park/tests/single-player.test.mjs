import test from 'node:test';import assert from 'node:assert/strict';
import{createSinglePlayer}from '../src/single-player.js';
test('separate game instances remain isolated without network or cross-tab transport',async()=>{
 const original={BroadcastChannel:globalThis.BroadcastChannel,WebSocket:globalThis.WebSocket,WebTransport:globalThis.WebTransport};
 class Forbidden{constructor(){throw Error('No multiplayer transport allowed')}}
 Object.assign(globalThis,{BroadcastChannel:Forbidden,WebSocket:Forbidden,WebTransport:Forbidden});
 try{const a=createSinglePlayer(),b=createSinglePlayer();await a.join();await b.join();
 const outfit={head:2};a.setUserState(outfit);outfit.head=9;
 assert.equal(a.user.state.head,2);assert.deepEqual(b.user.state,{});assert.notEqual(a.user.id,b.user.id);
 assert.deepEqual([...a.users.keys()],[a.user.id]);assert.deepEqual([...b.users.keys()],[b.user.id]);
 assert.equal(a.emit('pose',{x:1}),false);assert.equal(a.transport,null);a.leave();b.leave();
 }finally{Object.assign(globalThis,original)}
});
