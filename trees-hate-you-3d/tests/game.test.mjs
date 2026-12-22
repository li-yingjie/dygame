import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';

globalThis.window = { addEventListener() {} };
const element = () => ({ style: {}, classList: {add(){},remove(){}}, textContent:'' });
globalThis.document = {getElementById:element};
const {TreesHateYouGame:Game} = await import('../js/game.js');
const {FallingTree, ChaserTree, FakeBridgePlank} = await import('../js/traps.js?v=5');
const {sfx} = await import('../js/audio.js');
sfx.muted = true;

test('checkpoint respawn excludes traps behind the camp and clears stale input', () => {
  const game = Object.create(Game.prototype);
  Object.assign(game, {
    state:'dead', keys:{KeyW:true},joyInput:{x:1,z:-1},jumpBuffer:.1,
    player:{pos:new THREE.Vector3(),vel:new THREE.Vector3(1,2,3),deathSpin:new THREE.Vector3(4,5,6)},
    playerMesh:new THREE.Group(),respawnPos:new THREE.Vector3(0,0,-68),camera:new THREE.PerspectiveCamera(),
    ui:{deathOverlay:element(),toast:element(),cpBanner:element()},updateHUD(){},
    level:{traps:[-16,-47,-76,-110].map(z=>({cfg:{z},reset(){this.wasReset=true;}}))}
  });
  game.respawn();
  assert.deepEqual(game.activeTraps.map(t=>t.cfg.z),[-76,-110]);
  assert.equal(game.player.pos.z,-68);assert.equal(game.state,'playing');
  assert.deepEqual(game.keys,{});assert.equal(game.jumpBuffer,0);
  assert.equal(game.player.deathSpin.length(),0);assert.equal(game.camera.position.z,-56);
});

test('death camera stays at impact site while player is launched', () => {
  const game=Object.create(Game.prototype);
  Object.assign(game,{state:'dead',deathCameraPos:new THREE.Vector3(0,0,-30),player:{pos:new THREE.Vector3(25,90,10)},camera:new THREE.PerspectiveCamera(),sunLight:new THREE.DirectionalLight(),shakeTime:0});
  game.updateCamera(1);
  assert.equal(game.camera.position.y,12);assert.equal(game.camera.position.z,-18);
});

test('idle trees cannot trigger while the player is dead',()=>{
  const scene=new THREE.Scene(); const player={pos:new THREE.Vector3(0,0,-40)};
  const game={state:'dead',showToast(){throw Error('stale hint');}};
  const tree=new FallingTree(scene,{z:-16,triggerZ:-10});tree.update(.02,player,game);assert.equal(tree.state,'idle');
  const chaser=new ChaserTree(scene,{z:-25,triggerZ:-20});chaser.update(.02,player,game);assert.equal(chaser.active,false);
});

test('bridge gives a warning, loses support, and restores support on retry',()=>{
  const plank=new FakeBridgePlank(new THREE.Scene(),{z:-90,fallDelay:.28});
  const player={pos:new THREE.Vector3(0,0,-90)};const game={state:'playing'};
  assert.equal(plank.isSupporting(0,-90),true);assert.equal(plank.isSupporting(4,-90),false);
  plank.update(.01,player,{state:'dead'});assert.equal(plank.state,'solid');
  plank.update(.01,player,game);assert.equal(plank.state,'shaking');
  plank.update(.3,player,game);assert.equal(plank.isSupporting(0,-90),false);
  plank.reset();assert.equal(plank.isSupporting(0,-90),true);
});

test('detailed avatars have joint pivots and stay inside the gameplay height envelope',async()=>{
  const {createCharacter,disposeCharacter}=await import('../js/characters.js?v=5');
  for(const config of [{},{build:'slim',hairStyle:'long',skirt:true},{hairStyle:'curly',glasses:true,beard:true,bag:0x444444,scarf:0xaa6644}]) {
    const avatar=createCharacter(config);
    const bounds=new THREE.Box3().setFromObject(avatar);
    assert.ok(bounds.max.y < 2.1);
    assert.ok(bounds.min.y >= -.05);
    for(const key of ['armL','armR','legL','legR','hatMount']) assert.ok(avatar.userData[key] instanceof THREE.Group);
    assert.ok(avatar.userData.armL.position.y>1);
    disposeCharacter(avatar);
  }
});

test('eight demo avatars have valid normalized skin weights and stable animated bounds',async()=>{
  const {readFile}=await import('node:fs/promises');
  const {setDemoLibrary,createDemoAvatar}=await import('../js/demo-avatar.js');
  const {CHARACTERS}=await import('../js/roster.js');
  const {disposeCharacter}=await import('../js/characters.js');
  const data=JSON.parse(await readFile(new URL('../assets/demo/parts.json',import.meta.url),'utf8'));
  setDemoLibrary(data);
  assert.equal(CHARACTERS.length,8);assert.equal(new Set(CHARACTERS.map(c=>c.id)).size,8);
  for(const part of Object.values(data.parts))if(part.skinWeight){
    for(let i=0;i<part.skinWeight.length;i+=4){
      const weights=part.skinWeight.slice(i,i+4);
      assert.ok(weights.every(w=>Number.isFinite(w)&&w>=0&&w<=1));
      assert.ok(Math.abs(weights.reduce((s,w)=>s+w,0)-1)<.00001);
    }
  }
  for(const person of CHARACTERS){
    const model=createDemoAvatar(person);assert.ok(model.userData.demoAsset);
    assert.equal(model.userData.skeleton.bones.length,25);
    for(const swing of [0,.5,-.5]){
      model.userData.legL.rotation.x=swing;model.userData.legR.rotation.x=-swing;
      model.userData.armL.rotation.x=-swing;model.userData.armR.rotation.x=swing;
      model.updateMatrixWorld(true);model.userData.skeleton.update();
      const bounds=new THREE.Box3().setFromObject(model);
      assert.ok(bounds.min.y>-.15,person.name+' has malformed vertices below ground');
      assert.ok(bounds.max.y<2.3,person.name+' exceeded avatar height');
      assert.ok(bounds.max.x-bounds.min.x<1.5);
    }
    disposeCharacter(model);
  }
});
