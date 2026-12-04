import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageBufferAttribute } from 'three/src/Three.WebGPU.js';
import { $o as nodes } from '../src/engine/three-tsl.js';

test('native WebGPU shadows can construct storage and atomic nodes from the combined namespace', () => {
  const attribute = new StorageBufferAttribute(new Uint32Array(32), 1);
  const buffer = nodes.storage(attribute, 'uint', 32);
  assert.equal(buffer.isStorageBufferNode, true);
  assert.equal(buffer.toAtomic().isAtomic, true);
  assert.equal(typeof nodes.Fn, 'function');
  assert.equal(typeof nodes.workgroupId, 'object');
  assert.equal(typeof nodes.StorageBufferNode, 'function');
});
