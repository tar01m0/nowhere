import * as THREE from 'three';
import { magazineInspection } from './magazine-inspection.js';
import { scene, camera, renderer } from './core.js';
import { renderFrame, resizePostprocessing } from './postprocessing.js';
import './lighting.js';
import { playerStart, zoneAt } from './world.js';
import { gun, magazine, setRounds, supportHand, flash, flashMesh, slide, casePort, art } from './viewmodel.js';
import { mechanismSound, shotSound } from './combat-audio.js';
import { actionProgress, createWeaponState, trigger, beginAction, updateWeapon } from './weapon-state.js';
import { impact, initAudio, setRoomTone, sound } from './audio.js';
import { createMuzzleSmoke } from './muzzle-smoke.js';
import { createFallingCases } from './cartridge-props.js';
import { createPlayerMotion } from './player-motion.js';
import { coneRadius, createRecoil, shotOffset } from './combat-motion.js';
import { createPocketView } from './pocket-view.js';
import { run, beginExpedition, hitEntity, alertEntities, updateSurvival, healPlayer, tryPayphone, updateTransfer } from './survival.js';

camera.position.copy(playerStart);
camera.position.y = 1.65;
const motion = createPlayerMotion(camera);
const pocket = createPocketView(camera);
const smoke = createMuzzleSmoke(scene, flash);
const cases = createFallingCases(scene, casePort);
const keys = new Set();
const menu = document.querySelector('#menu');
const start = document.querySelector('#start');
const error = document.querySelector('#error');
const smoothLook = document.querySelector('#smooth-look');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const ray = new THREE.Raycaster();
const shotAim = new THREE.Vector2();

const flashlight = new THREE.SpotLight(0xffecd1, 32, 17, .43, .53, 1.5);
flashlight.name = 'player-flashlight';
flashlight.position.set(.15, -.12, -.12);
flashlight.target.position.set(.035, -.02, -12);
flashlight.castShadow = true;
flashlight.shadow.mapSize.set(512, 512);
flashlight.shadow.camera.near = .12;
flashlight.shadow.normalBias = .026;
flashlight.visible = false;
camera.add(flashlight, flashlight.target);

let active = false, aim = false, inventoryOpen = false;
const recoil = createRecoil();
let yaw = 0, lookYaw = 0, pitch = 0, lookPitch = 0, lookRoll = 0, moveSpeed = 0;
let aimWeight = 0, lastShot = -Infinity, swayTime = 0;
const aimSway = new THREE.Vector2();
let heat = 0, kick = 0, flashTime = 0;
const weapon = createWeaponState(run.reserve);
let elapsed = 0, healingAction = null;

smoothLook.checked = new URL(location.href).searchParams.get('look') !== 'direct';
smoothLook.addEventListener('change', () => {
  const url = new URL(location.href);
  if (smoothLook.checked) url.searchParams.delete('look');
  else url.searchParams.set('look', 'direct');
  history.replaceState(null, '', url);
});

function setInventory(open) {
  inventoryOpen = open;
  aim = false;
  gun.visible = !open;
  if (open) {
    pocket.show(run.reserve, run.medical, run.phoneCard);
    mechanismSound('inspect');
  } else {
    pocket.hide();
  }
}

function startWeaponAction(kind) {
  if (healingAction || !beginAction(weapon, kind, elapsed)) return;
  mechanismSound(kind === 'cycle' ? 'recover' : kind);
}

function startHealing() {
  if (weapon.action || healingAction || run.health >= 100 || !run.medical) return;
  healingAction = { kind: 'heal', started: elapsed, duration: 850 };
  sound(.16, .21, 1150);
}

function fire() {
  if (!active || inventoryOpen || healingAction || run.ended || run.returning) return;
  const now = performance.now();
  if (now - lastShot < 125) return;
  const result = trigger(weapon, Math.random() < Math.pow(heat, 3) * .22);
  if (result === 'busy') return;
  if (result !== 'shot') {
    mechanismSound(result);
    return;
  }
  lastShot = now;
  const ads = aimWeight > .85;
  const crouch = crouchHeld();
  const shotRecoil = recoil.offset.pitch;
  heat = Math.min(1, heat + .13);
  kick = Math.min(.25, kick + .15);
  flashTime = performance.now() + 45;
  const area = zoneAt(camera.position.x, camera.position.z);
  shotSound({ tail: area === 'hall' ? 1.54 : area === 'service' ? .68 : 1 });
  smoke.emit(heat);
  cases.eject();

  const radius = coneRadius({ aim: ads, crouch, speed: moveSpeed,
    recoil: shotRecoil, stabilized: run.loadout?.rig });
  const offset = shotOffset(radius);
  shotAim.set(aimSway.x + offset[0], aimSway.y + offset[1]);
  camera.updateMatrixWorld();
  ray.setFromCamera(shotAim, camera);
  recoil.fire({ aim: ads, crouch });
  const hit = ray.intersectObjects(scene.children, false)
    .find(result => result.distance > .05 && result.object.isMesh && !result.object.material?.transparent);
  alertEntities();
  if (hitEntity(ray, hit?.distance ?? Infinity) || !hit) return;
  const dot = new THREE.Mesh(new THREE.CircleGeometry(.035, 9),
    new THREE.MeshBasicMaterial({ color: 0x252019, polygonOffset: true, polygonOffsetFactor: -2 }));
  dot.position.copy(hit.point).addScaledVector(hit.face.normal, .009);
  dot.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), hit.face.normal);
  scene.add(dot);
  setTimeout(() => {
    scene.remove(dot);
    dot.geometry.dispose();
    dot.material.dispose();
  }, 45000);
}

function pointerLockError() {
  error.textContent = 'ポインターロックを許可してください。';
}

start.onclick = async () => {
  initAudio();
  try {
    await renderer.domElement.requestPointerLock();
  } catch {
    pointerLockError();
  }
};
document.addEventListener('pointerlockerror', pointerLockError);
document.addEventListener('pointerlockchange', () => {
  active = document.pointerLockElement === renderer.domElement && !run.ended;
  menu.style.display = (active || run.returning) && !run.ended ? 'none' : 'grid';
  if (active) {
    beginExpedition();
    error.textContent = '';
    start.textContent = 'RESUME';
  }
  keys.clear();
  motion.reset();
  moveSpeed = 0;
  setInventory(false);
});
document.addEventListener('mousemove', event => {
  if (!active || inventoryOpen) return;
  yaw -= event.movementX * .002;
  pitch = THREE.MathUtils.clamp(pitch - event.movementY * .002, -1.4, 1.4);
});
const sprintHeld = () => keys.has('ShiftLeft') || keys.has('ShiftRight');
const crouchHeld = () => keys.has('ControlLeft') || keys.has('ControlRight') || keys.has('KeyC');
document.addEventListener('keydown', event => {
  if (!active || run.ended || run.returning) return;
  if (['Tab', 'ControlLeft', 'ControlRight', 'KeyW'].includes(event.code)) event.preventDefault();
  keys.add(event.code);
  if (event.repeat) return;
  switch (event.code) {
    case 'Tab':
      setInventory(!inventoryOpen);
      break;
    case 'KeyX':
      flashlight.visible = !flashlight.visible;
      sound(.14, .048, 2900);
      break;
    case 'KeyG':
      if (!inventoryOpen) startWeaponAction('cycle');
      break;
    case 'KeyH':
      startHealing();
      break;
    case 'KeyV':
      if (!inventoryOpen) startWeaponAction('inspect');
      break;
    case 'KeyR':
      if (!inventoryOpen) startWeaponAction('reload');
      break;
    case 'KeyF':
      if (!inventoryOpen) tryPayphone();
      break;
    case 'ControlLeft':
    case 'ControlRight':
    case 'KeyC':
      if (!inventoryOpen && !aim && keys.has('KeyW') && !keys.has('KeyS') && sprintHeld() && motion.startSlide()) sound(.31, .35, 850);
      break;
  }
});
document.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', () => {
  keys.clear();
  aim = false;
});
document.addEventListener('mousedown', event => {
  if (!active || run.ended || run.returning) return;
  if (event.button === 0) fire();
  if (event.button === 2 && !inventoryOpen) aim = true;
  if (event.button === 1) {
    event.preventDefault();
    if (!inventoryOpen) startWeaponAction('cycle');
  }
});
document.addEventListener('mouseup', event => { if (event.button === 2) aim = false; });
document.addEventListener('auxclick', event => {
  if (active && event.button === 1) event.preventDefault();
});
document.addEventListener('contextmenu', event => { if (active) event.preventDefault(); });

function updatePlayer(dt) {
  elapsed += dt * 1000;
  const smoothing = smoothLook.checked;
  lookYaw = smoothing ? THREE.MathUtils.damp(lookYaw, yaw, 26, dt) : yaw;
  recoil.update(dt);
  const targetPitch = inventoryOpen ? -.48 : pitch;
  const response = inventoryOpen ? 13 : 29;
  lookPitch = smoothing || inventoryOpen ? THREE.MathUtils.damp(lookPitch, targetPitch, response, dt) : targetPitch;
  const reduceMotion = reducedMotion.matches;
  const movement = motion.update(dt, {
    x: Number(keys.has('KeyD')) - Number(keys.has('KeyA')),
    z: Number(keys.has('KeyS')) - Number(keys.has('KeyW')),
    crouch: crouchHeld(),
    sprint: !inventoryOpen && !aim && sprintHeld(),
    aim,
    lean: inventoryOpen ? 0 : Number(keys.has('KeyE')) - Number(keys.has('KeyQ')),
    yaw: lookYaw,
    reduceMotion,
  });
  moveSpeed = movement.speed;
  const area = zoneAt(camera.position.x, camera.position.z);
  setRoomTone(area);
  if (movement.footstep) {
    const floorTone = area === 'service' ? 870 : area === 'hall' ? 690 : 460;
    impact({ volume: .12, duration: .12, filter: 'lowpass', frequency: floorTone, tone: 95 });
    if (area === 'service') impact({ delay: .045, volume: .047, duration: .13, frequency: 1120 });
  }
  const wantedRoll = smoothing && !reduceMotion ? THREE.MathUtils.clamp((yaw - lookYaw) * .061, -.013, .013) : 0;
  lookRoll = THREE.MathUtils.damp(lookRoll, wantedRoll, 15, dt);
  const walkingRoll = moveSpeed && !reduceMotion && !movement.sliding ? Math.sin(movement.step * .5) * .004 : 0;
  const recoilPitch = inventoryOpen ? 0 : recoil.offset.pitch;
  const recoilYaw = inventoryOpen ? 0 : recoil.offset.yaw;
  camera.rotation.set(THREE.MathUtils.clamp(lookPitch + recoilPitch, -1.48, 1.48),
    lookYaw + recoilYaw, walkingRoll + lookRoll + movement.leanRoll, 'YXZ');
  camera.fov = THREE.MathUtils.damp(camera.fov, aim ? 57 : 72, 10, dt);
  camera.updateProjectionMatrix();

  heat = Math.max(0, heat - dt * .045);
  const finished = updateWeapon(weapon, elapsed);
  if (finished?.ejected) cases.eject(false);
  if (finished?.kind === 'cycle' || finished?.kind === 'reload') mechanismSound('ready');
  if (healingAction && elapsed - healingAction.started >= healingAction.duration) {
    healingAction = null;
    healPlayer();
  }
  const action = weapon.action ?? healingAction;
  kick *= Math.exp(-dt * 13);
  const phase = actionProgress(action, elapsed);
  const pose = Math.sin(Math.PI * phase);
  const { present: check, pull, expose } = magazineInspection(action?.kind === 'inspect' ? phase : 0);
  const reload = action?.kind === 'reload' ? pose : 0;
  const recover = action?.kind === 'cycle' ? pose : 0;
  const healing = action?.kind === 'heal' ? pose : 0;
  swayTime += dt;
  aimWeight = THREE.MathUtils.damp(aimWeight, aim ? 1 : 0, 17, dt);
  const movementWobble = Math.min(1, moveSpeed / 3);
  const posture = crouchHeld() ? .55 : 1;
  const wander = (aim ? .005 : .009) * posture + movementWobble * .035;
  aimSway.set(Math.sin(swayTime * 2.1 + movement.step * .74) * wander,
    Math.sin(swayTime * 2.9 + movement.step * 1.24) * wander * .74);
  const bodySway = reduceMotion ? 0 : Math.sin(movement.step) * Math.min(.015, moveSpeed * .004);
  const targetX = THREE.MathUtils.lerp(.25, 0, aimWeight) - .21 * check + bodySway * (1 - aimWeight) + aimSway.x * .28;
  const targetY = THREE.MathUtils.lerp(-.24, art.ready ? -.049 : -.09, aimWeight) + aimSway.y * .27 + .21 * check - .16 * reload - .24 * healing - (movement.sliding ? .045 : 0);
  gun.position.set(THREE.MathUtils.damp(gun.position.x, targetX, 15, dt),
    THREE.MathUtils.damp(gun.position.y, targetY, 15, dt), -.59 + kick * .52);
  gun.rotation.set(kick * .95 - .29 * reload + .16 * recover + aimSway.y * .18, -.52 * check - .06 * expose - aimSway.x * .18, -.40 * check - .06 * expose + .26 * reload);
  magazine.position.set(-.16 * expose, -.118 - .18 * reload - .20 * pull, -.118 + .05 * pull + .06 * expose);
  magazine.rotation.y = 0;
  supportHand.visible = check > .2;
  setRounds(weapon.magazine);
  slide.position.z = kick * .24 + recover * .059 + (!weapon.chambered ? .036 : 0);
  art.animate(action?.kind, phase, check, (performance.now() - lastShot) / 1000, !weapon.chambered);
  smoke.update(dt);
  cases.update(dt);
  updateSurvival(dt, moveSpeed);
  if (inventoryOpen) pocket.show(run.reserve, run.medical, run.phoneCard);
}

const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), .05);
  const now = performance.now();
  if (active && !run.ended && !run.returning) updatePlayer(dt);
  flash.intensity = now < flashTime ? 7 : 0;
  flashMesh.visible = now < flashTime;
  renderFrame(now, updateTransfer(now));
}
loop();
window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  resizePostprocessing();
});
