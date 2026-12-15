import test from 'node:test';
import assert from 'node:assert/strict';
import { scenes,sceneIndex } from '../src/features/demo/scenes.js';
test('unique scene ids',()=>assert.equal(new Set(scenes.map(s=>s.id)).size,scenes.length));
test('scroll boundaries',()=>{assert.equal(sceneIndex(0),0);assert.equal(sceneIndex(1),scenes.length-1);assert.equal(sceneIndex(-1),0);assert.equal(sceneIndex(2),scenes.length-1);assert.equal(sceneIndex(NaN),0)});
test('each scene has a deterministic interval',()=>scenes.forEach((_,i)=>assert.equal(sceneIndex((i+.5)/scenes.length),i)));
