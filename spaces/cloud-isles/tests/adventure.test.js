import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {blocks,heights,generateTerrain,put} from '../src/terrain.js';
import {buildProps} from '../src/props.js';
import {createExplorer} from '../src/explorer.js';
import {createProgressStore,sanitizeProgress} from '../src/progress.js';
import {reachedLandmarks,nearestLandmark} from '../src/discovery.js';

function world(){
  blocks.clear();heights.clear();generateTerrain();
  const scene=new THREE.Scene();buildProps(scene);return createExplorer(scene);
}
test('one-block walls require a jump; collision cannot lift a walking explorer onto the porch',()=>{
  const player=world();
  player.restore([-10,3.5,16]);
  for(let i=0;i<100;i++)player.update(1/60,new Set(['KeyW']));
  assert.ok(player.position.z>12.7,'one-block stair blocks walking');
  assert.ok(player.position.y<=3.6,'floor resolution does not hoist feet onto the stair');
  for(let jump=0;jump<6;jump++){
    player.update(1/60,new Set(['KeyW','Space']));
    for(let i=0;i<70;i++)player.update(1/60,new Set(['KeyW']));
  }
  assert.ok(player.position.z<11,'jumping gets past the stairs');
  assert.ok(player.position.y>=6.5,'jumped up to the porch');
  player.restore([-14,7.5,5]);
  for(let i=0;i<60;i++)player.update(1/60,new Set(['KeyD']));
  assert.ok(player.position.x<-13.5,'solid cottage wall blocks the body');
});
test('jump is grounded, gravity lands, and falling off the island returns to safety',()=>{
  const player=world(),start=player.position.clone();
  for(let i=0;i<12;i++)player.update(1/60,new Set(['Space']));
  assert.ok(player.position.y>start.y+.5);
  for(let i=0;i<100;i++)player.update(1/60,new Set());
  assert.ok(player.grounded);assert.ok(Math.abs(player.position.y-start.y)<.02);
  player.position.set(90,-17.9,90);
  let rescued=false;for(let i=0;i<40;i++)rescued=player.update(1/60,new Set()).rescued||rescued;
  assert.ok(rescued);assert.equal(player.position.x,-8);assert.ok(player.position.y>0);
});
test('third-person camera stops before a voxel rather than passing through it',()=>{
  const player=world(),camera=new THREE.PerspectiveCamera();
  player.position.set(20,25,15);
  for(let y=26;y<=30;y++)put(20,y,18,'stone');
  player.updateCamera(camera,.016,true);
  assert.ok(camera.position.z<18,'camera is brought in front of the obstacle');
  player.setView('first');player.updateCamera(camera,.016,true);
  assert.equal(player.avatar.visible,false);assert.equal(camera.position.z,15);
});
test('discovery requires reaching ground landmarks, with no duplicate stamps or low-altitude summit credit',()=>{
  const found=new Set();
  assert.equal(reachedLandmarks({x:-10,z:10,y:6.5},found)[0].id,'cabin');
  found.add('cabin');assert.equal(reachedLandmarks({x:-10,z:10,y:6.5},found).length,0);
  assert.equal(reachedLandmarks({x:-16,z:-15,y:3},found).length,0);
  assert.equal(reachedLandmarks({x:-16,z:-15,y:21},found)[0].id,'summit');
  assert.equal(nearestLandmark({x:-10,z:10},found,'mill').id,'mill');
});
test('save writes are serialized: later exploration survives a slow earlier response',async()=>{
  let release,first=true;const commits=[];
  const store=createProgressStore({read:async()=>({unrelated:'keep me'}),write:async value=>{
    if(first){first=false;await new Promise(r=>release=r);}commits.push(value);
  },delay:60000});
  await store.load();store.queue({found:['cabin']});const flushing=store.flush();
  store.queue({found:['cabin','bridge']});release();await flushing;
  assert.deepEqual(commits.map(v=>v.found),[['cabin'],['cabin','bridge']]);
  assert.equal(commits[1].unrelated,'keep me');assert.equal(store.dirty,false);
  await store.flush();
});
test('failed loads never create an empty replacement save; failed writes keep the newest pending save',async()=>{
  let count=0,fail=true;const commits=[];
  const store=createProgressStore({read:async()=>{if(fail)throw Error('offline');return{};},write:async value=>{count++;if(fail)throw Error('offline');commits.push(value);},delay:60000});
  await assert.rejects(store.load());store.queue({edits:[]});await store.flush();assert.equal(count,0);
  fail=false;await store.load();fail=true;store.queue({found:['cabin']});assert.equal(await store.flush(),false);assert.equal(store.dirty,true);
  store.queue({found:['cabin','mill']});fail=false;await store.retry();
  assert.deepEqual(commits[0].found,['cabin','mill']);assert.equal(store.dirty,false);
});
test('invalid world edits cannot escape build bounds or introduce unsupported block types',()=>{
  const saved=sanitizeProgress({edits:[['1,2,3','wood'],['999,0,1','glow'],['1.2,0,1','grass'],['1,2,4','script'],['1,2,5',null]],found:['cabin','cabin'],time:'invalid'});
  assert.deepEqual(saved.edits,[['1,2,3','wood'],['1,2,5',null]]);
  assert.deepEqual(saved.found,['cabin']);assert.equal(saved.time,'day');
});
