import * as THREE from 'three';
import { magazineInspection } from '../magazine-inspection.js';
import { createLabScene } from '../lighting-lab/scene.js';
import { createWeaponModel, createMagazineProp } from '../weapon-model.js';
import { createCartridgeProp, createFallingCases } from '../cartridge-props.js';
import { actionProgress, beginAction, createWeaponState, forceJam, trigger, updateWeapon } from '../weapon-state.js';
import { initAudio, playCue } from './audio.js';

const viewport = document.querySelector('#viewport');
const damage = document.querySelector('#damage');
const status = document.querySelector('#status');
const policy = document.querySelector('#magazine-policy');
const enter = document.querySelector('#enter-range');
const displayMode = document.querySelector('#display-mode');
const angle = document.querySelector('#display-angle');
const reviewRounds = document.querySelector('#display-rounds');
const reviewRoundLabel = document.querySelector('#rounds-label');
const angleLabel = document.querySelector('#angle-label');
const rangeTools = document.querySelector('#range-tools');
let drag;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
viewport.prepend(renderer.domElement);
const camera = new THREE.PerspectiveCamera(66, 1, .04, 28);
camera.rotation.order = 'YXZ';
camera.position.set(0, 1.55, 3.55);
const { scene, fill, lights, diffuser } = createLabScene(renderer);
scene.add(camera);
fill.intensity = .53;
diffuser.emissive.setHex(0xffedce);
diffuser.emissiveIntensity = 2.6;
for (const light of lights) light.intensity = 44;
const handLight = new THREE.DirectionalLight(0xffecd1, 1.25);
handLight.position.set(-.35, .4, .45);
handLight.target.position.set(0, 0, -.7);
camera.add(handLight, handLight.target);
const weapon = createWeaponModel(camera);
const cases = createFallingCases(scene, weapon.casePort);
const presentation = new THREE.Scene();
presentation.background = new THREE.Color(0x232d34);
const presentationCamera = new THREE.PerspectiveCamera(55, 1, .04, 12);
presentation.add(new THREE.HemisphereLight(0xe4eff8, 0x6c5543, 1.35));
function studioLight(color, intensity, x, y, z) {
  const light = new THREE.DirectionalLight(color, intensity);
  light.position.set(x, y, z);
  presentation.add(light);
}
studioLight(0xe2edf8, 2.4, -.9, .7, .8);
studioLight(0xffcf9b, 2.7, 1, .25, -.8);
studioLight(0xacc6db, 1.0, .8, -.6, .55);
const showcase = new THREE.Group();
showcase.name = 'weapon-showcase';
presentation.add(showcase);
showcase.position.set(0, .014, -.76);
const studioMagazine = createMagazineProp();
const models = {
  weapon: createWeaponModel(showcase, false).root,
  magazine: studioMagazine.magazine,
  cartridge: new THREE.Group(),
};
showcase.add(models.magazine, models.cartridge);
const fresh = createCartridgeProp(false), spent = createCartridgeProp();
fresh.position.set(-.032, -.084, 0);
spent.position.set(.041, -.065, 0);
fresh.scale.setScalar(3.4);
spent.scale.setScalar(3.4);
models.cartridge.add(fresh, spent);
models.weapon.position.set(0, .055, .095);
models.magazine.position.y = .088;
models.magazine.scale.setScalar(1.5);

function updateShowcase() {
  const mode = displayMode.value;
  const viewing = mode !== 'range';
  showcase.visible = viewing;
  weapon.root.visible = !viewing;
  angleLabel.hidden = !viewing;
  reviewRoundLabel.hidden = mode !== 'magazine';
  studioMagazine.setRounds(Number(reviewRounds.value));
  document.querySelector('#rounds-output').value = reviewRounds.value;
  rangeTools.hidden = viewing;
  for (const [kind, model] of Object.entries(models)) model.visible = kind === mode;
  const rotation = THREE.MathUtils.degToRad(Number(angle.value));
  showcase.rotation.set(.18, rotation, mode === 'weapon' ? -.14 : -.12);
  if (viewing) {
    if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
    renderer.render(presentation, presentationCamera);
  }
}
displayMode.addEventListener('input', updateShowcase);
angle.addEventListener('input', updateShowcase);
reviewRounds.addEventListener('input', updateShowcase);
updateShowcase();

const target = new THREE.Group();
const targetMat = new THREE.MeshStandardMaterial({ color: 0x8f5737, roughness: .61 });
const torso = new THREE.Mesh(new THREE.BoxGeometry(.57, .76, .15), targetMat);
torso.position.y = 1.26;
const head = new THREE.Mesh(new THREE.BoxGeometry(.28, .26, .16), targetMat);
head.position.y = 1.78;
const pedestal = new THREE.Mesh(new THREE.BoxGeometry(.12, .87, .15), new THREE.MeshStandardMaterial({ color: 0x4c5253 }));
pedestal.position.y = .435;
target.add(torso, head, pedestal);
target.position.set(0, 0, -2.34);
scene.add(target);
const walls = scene.children.filter(object => object.isMesh);
const ray = new THREE.Raycaster();
const aim = new THREE.Vector2();
const keys = new Set();
let state = createWeaponState();
let targetHits = 0;
let injury = 0;
let hurtAt = -Infinity;
let nextHeartbeat = 0;
let shotAt = -Infinity;
let previous = performance.now();

function reset() {
  state = createWeaponState();
  targetHits = 0;
  target.rotation.x = 0;
  targetMat.color.setHex(0x8f5737);
  injury = 0;
  hurtAt = shotAt = -Infinity;
  cases.clear();
  updateShowcase();
  nextHeartbeat = 0;
  camera.position.x = 0;
  camera.rotation.set(0, 0, 0);
  status.textContent = '';
}

function shoot(now) {
  const result = trigger(state);
  if (result === 'busy') return;
  playCue(result);
  if (result !== 'shot') return;
  shotAt = now;
  cases.eject();
  if (targetHits >= 2) return;
  const spread = keys.has('KeyA') || keys.has('KeyD') ? .045 : .012;
  aim.set((Math.random() - .5) * spread, (Math.random() - .5) * spread);
  ray.setFromCamera(aim, camera);
  const hit = ray.intersectObjects([torso, head])[0];
  const obstruction = ray.intersectObjects(walls, false)[0];
  if (hit && (!obstruction || hit.distance < obstruction.distance)) {
    targetHits += 1;
    targetMat.color.setHex(0x653e2c);
  }
}

function action(kind) {
  initAudio();
  const now = performance.now();
  if (kind === 'reset') return reset();
  if (displayMode.value !== 'range') return;
  if (injury === 3) return;
  if (kind === 'fire') return shoot(now);
  if (kind === 'jam' && forceJam(state)) {
    playCue('jam');
  } else if (kind === 'hurt' || kind === 'heavy-hit') {
    injury = kind === 'heavy-hit' ? 3 : injury + 1;
    if (injury === 3) {
      state.action = null;
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
    }
    hurtAt = now;
    nextHeartbeat = now + 320;
    playCue('hurt');
  } else if (['reload', 'inspect', 'cycle'].includes(kind)
      && beginAction(state, kind, now, policy.value === 'keep')) {
    playCue(kind === 'cycle' ? 'recover' : kind);
  }
}

const commands = {
  Space: 'fire', KeyR: 'reload', KeyV: 'inspect', KeyJ: 'jam', KeyG: 'cycle', KeyH: 'hurt',
};
for (const button of document.querySelectorAll('[data-action]')) {
  button.addEventListener('click', event => {
    action(button.dataset.action);
    if (event.detail > 0) renderer.domElement.focus();
  });
}
enter.addEventListener('click', async () => {
  initAudio();
  try {
    await renderer.domElement.requestPointerLock();
  } catch {
    status.textContent = '視点操作を許可できませんでした。画面左のボタンで試せます。';
  }
});
document.addEventListener('pointerlockerror', () => {
  status.textContent = '視点操作を許可できませんでした。画面左のボタンで試せます。';
});
document.addEventListener('pointerlockchange', () => {
  keys.clear();
  if (document.pointerLockElement === renderer.domElement) status.textContent = '';
});
renderer.domElement.tabIndex = 0;
renderer.domElement.addEventListener('mousedown', event => {
  if (event.button === 1) {
    event.preventDefault();
    action('cycle');
  }
  if (event.button === 0 && document.pointerLockElement === renderer.domElement) action('fire');
});
function look(dx, dy) {
  camera.rotation.y = THREE.MathUtils.clamp(camera.rotation.y - dx * .002, -.55, .55);
  camera.rotation.x = THREE.MathUtils.clamp(camera.rotation.x - dy * .002, -.33, .37);
}

document.addEventListener('mousemove', event => {
  if (document.pointerLockElement === renderer.domElement) look(event.movementX, event.movementY);
});
renderer.domElement.addEventListener('pointerdown', event => {
  if (document.pointerLockElement || event.button !== 0) return;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
  renderer.domElement.setPointerCapture(event.pointerId);
});
renderer.domElement.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < 4) return;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: true };
  look(dx, dy);
});
renderer.domElement.addEventListener('pointerup', event => {
  if (drag?.id !== event.pointerId) return;
  if (!drag.moved) action('fire');
  drag = undefined;
});
renderer.domElement.addEventListener('lostpointercapture', () => { drag = undefined; });
document.addEventListener('keydown', event => {
  if (event.target.closest?.('select') && !document.pointerLockElement) return;
  if (event.code === 'Space' && event.target.closest?.('button, a') && !document.pointerLockElement) return;
  keys.add(event.code);
  if (!commands[event.code]) return;
  event.preventDefault();
  if (!event.repeat) action(commands[event.code]);
});
document.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', () => keys.clear());

function poseWeapon(now) {
  const active = state.action;
  const progress = actionProgress(active, now);
  const pose = Math.min(1, progress * 5, (1 - progress) * 5);
  const { present: inspect, pull, expose } = magazineInspection(active?.kind === 'inspect' ? progress : 0);
  const reload = active?.kind === 'reload' ? pose : 0;
  const recover = active?.kind === 'cycle' ? pose : 0;
  const kick = Math.max(0, 1 - (now - shotAt) / 145);
  weapon.root.position.set(.25 - .23 * inspect, -.24 + .29 * inspect - .12 * reload - (injury === 3 ? .32 : 0), -.61 - .19 * inspect + .06 * kick);
  weapon.root.rotation.set(.1 * kick - .22 * reload + .12 * recover, -.52 * inspect - .06 * expose, -.40 * inspect - .06 * expose + .19 * reload);
  weapon.magazine.position.set(-.16 * expose, -.118 - .18 * reload - .20 * pull, -.118 + .05 * pull + .06 * expose);
  weapon.magazine.rotation.y = 0;
  weapon.supportHand.visible = inspect > .2;
  weapon.slide.position.z = kick * .035 + recover * .059 + (!state.chambered ? .036 : 0);
  weapon.setRounds(state.magazine);
  weapon.art.animate(active?.kind, progress, inspect, (now - shotAt) / 1000, !state.chambered);
  weapon.flash.intensity = kick > .8 ? 2.1 : 0;
}

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - previous) / 1000, .05);
  previous = now;
  const movement = injury === 3 ? 0 : Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
  camera.position.x = THREE.MathUtils.clamp(camera.position.x + dt * movement * 1.7, -1.45, 1.45);
  const completed = updateWeapon(state, now);
  if (completed?.ejected) cases.eject(false);
  if (completed?.kind === 'cycle' || completed?.kind === 'reload') playCue('ready');
  poseWeapon(now);
  cases.update(dt);
  if (targetHits >= 2) target.rotation.x = Math.min(1.2, target.rotation.x + dt * 4);
  const pulse = reducedMotion.matches ? 0 : Math.max(0, 1 - (now - hurtAt) / 570) * .48;
  damage.style.opacity = String(Math.min(.92, injury * .13 + pulse));
  if (injury && now >= nextHeartbeat) {
    playCue('heart', 1 + injury * .12);
    nextHeartbeat = now + 1150 - injury * 210;
  }
  if (displayMode.value === 'range') renderer.render(scene, camera);
}

function resize() {
  const { clientWidth: width, clientHeight: height } = viewport;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  presentationCamera.aspect = camera.aspect;
  presentationCamera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.4));
  renderer.setSize(width, height, false);
  updateShowcase();
}
new ResizeObserver(resize).observe(viewport);
resize();
status.textContent = '';
requestAnimationFrame(loop);
