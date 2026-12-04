import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createArrival} from '../src/cinematic.js';
import {get,generateTerrain} from '../src/terrain.js';
import {buildProps} from '../src/props.js';
const start=new THREE.Vector3(70,45,80),target=new THREE.Vector3(0,1,0),end=new THREE.Vector3(-8,7.41,23.84),endTarget=new THREE.Vector3(-8,4.8,18);
test('arrival holds the whole island and hands over at precisely the playable camera pose',()=>{
 const shot=createArrival(start,target,end,endTarget,39,60);
 assert.ok(shot.sample(.5).position.distanceTo(start)<1e-8);
 const final=shot.sample(shot.duration);assert.ok(final.position.distanceTo(end)<1e-8);assert.ok(final.target.distanceTo(endTarget)<1e-8);assert.equal(final.fov,60);assert.equal(final.lensShift,0);
 assert.ok(shot.sample(shot.duration-.01).position.distanceTo(end)<.0001,'final movement decelerates to rest');
 assert.equal(shot.sample(shot.duration,72).fov,72,'rotation during the shot can adapt the landing FOV');
});
test('the arrival is continuous and its authored default route avoids solid island geometry',()=>{
 generateTerrain();buildProps(new THREE.Scene());
 const shot=createArrival(start,target,end,endTarget,39,60);let last=shot.sample(0);
 for(let seconds=1/120;seconds<shot.duration;seconds+=1/120){
  const frame=shot.sample(seconds);assert.ok([...frame.position,...frame.target,frame.fov].every(Number.isFinite));assert.ok(frame.position.distanceTo(last.position)<.6,'no positional cut');
  assert.equal(get(Math.round(frame.position.x),Math.round(frame.position.y),Math.round(frame.position.z)),undefined,'camera stays outside solid voxels');last=frame;
 }
});
