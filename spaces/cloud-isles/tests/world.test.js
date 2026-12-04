import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {blocks,heights,put,generateTerrain,meshTerrain,heightAt} from '../src/terrain.js';
import {buildProps} from '../src/props.js';
import {supportAt,blocked} from '../src/navigation.js';

test('exposed-face meshing culls shared faces and preserves outward winding',()=>{
  blocks.clear();put(0,0,0,'grass');put(1,0,0,'stone');
  const mesh=meshTerrain(new THREE.MeshBasicMaterial());
  assert.equal(mesh.geometry.index.count,60);
  const p=mesh.geometry.attributes.position,n=mesh.geometry.attributes.normal,indices=mesh.geometry.index;
  for(let i=0;i<indices.count;i+=3){
    const a=new THREE.Vector3().fromBufferAttribute(p,indices.getX(i));
    const b=new THREE.Vector3().fromBufferAttribute(p,indices.getX(i+1));
    const c=new THREE.Vector3().fromBufferAttribute(p,indices.getX(i+2));
    const expected=new THREE.Vector3().fromBufferAttribute(n,indices.getX(i));
    assert.ok(b.sub(a).cross(c.sub(a)).dot(expected)>0);
  }
  assert.ok([...mesh.geometry.attributes.uv.array].every(v=>Number.isFinite(v)&&v>=0&&v<=1));
  mesh.geometry.dispose();mesh.material.dispose();blocks.clear();
});

test('generated island has finite terrain, a navigable porch stair, and solid walls',()=>{
  blocks.clear();heights.clear();generateTerrain();buildProps(new THREE.Scene());
  assert.ok(blocks.size>40000&&blocks.size<60000);
  assert.ok([...heights.values()].every(Number.isInteger));
  assert.equal(heightAt(90,90),-20);
  // The player's leading foot reaches the next step before their center does.
  assert.ok(blocked(-10,12.7,3.3));
  assert.equal(supportAt(-10,12.7,4.55),4.5);
  assert.equal(blocked(-10,12.7,4.5),false);
  for(let z=12;z>=9;z--)assert.equal(supportAt(-10,z,16.6-z),16.5-z);
  assert.ok(blocked(-13,7,8.5));
  assert.equal(supportAt(90,90,0),-20);
  const mesh=meshTerrain(new THREE.MeshBasicMaterial());
  assert.ok([...mesh.geometry.attributes.position.array].every(Number.isFinite));
  assert.ok(mesh.geometry.index.count<blocks.size*36,'internal faces should not be rendered');
  mesh.geometry.dispose();mesh.material.dispose();
});

test('the floating base narrows in voxel layers and finishes in a broad, blunt face',()=>{
  blocks.clear();heights.clear();generateTerrain();
  const counts=new Map();let lowest=Infinity;
  for(const k of blocks.keys()){const y=Number(k.split(',')[1]);lowest=Math.min(lowest,y);counts.set(y,(counts.get(y)||0)+1);}
  assert.equal(lowest,-15);
  assert.ok(counts.get(-15)>400,'a broad flat lower shelf replaces any pointed tip');
  assert.ok(counts.get(-2)>counts.get(-8));assert.ok(counts.get(-8)>counts.get(-14));assert.ok(counts.get(-14)>counts.get(-15));
  assert.equal(heightAt(-10,5),6,'the cabin plateau stays intact');
  assert.equal(heightAt(16,-8),9,'the windmill plateau stays intact');
});
