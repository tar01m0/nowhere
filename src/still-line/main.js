import * as THREE from 'three';
import { createScene, phone, start } from './environment.js';
import { makeFigure, updateFigure } from './figure.js';
import { createReturnScene } from '../transfer-visuals.js';
import { createWeaponState, trigger } from '../weapon-state.js';
import { impact, initAudio, setRoomTone } from '../audio.js';
import { mechanismSound, shotSound } from '../combat-audio.js';
import { connectCall, ringPhone } from '../payphone-audio.js';

async function startStillLine() {
  const stage = document.querySelector('#stage');
  const startButton = document.querySelector('#start');
  const panel = document.querySelector('#panel');
  const description = document.querySelector('#description');
  const controls = document.querySelector('#controls');
  const hand = document.querySelector('#view-hand');
  const handLayer = document.querySelector('#weapon-layer');
  const glint = document.querySelector('#flash-image');
  const prompt = document.querySelector('#prompt');
  const curtain = document.querySelector('#phone-cut');
  const wash = document.querySelector('#wash');
  const fallback = import.meta.env?.BASE_URL ?? './public/';
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28;
  renderer.domElement.tabIndex = 0;
  stage.append(renderer.domElement);
  const camera = new THREE.PerspectiveCamera(57, 1, .055, 38);
  camera.rotation.order = 'YXZ';
  camera.position.copy(start);

  hand.src = fallback + 'still-line/hand-v1.png';
  const [world] = await Promise.all([createScene(renderer), hand.decode()]);
  const { scene } = world;
  const actor = await makeFigure(scene, fallback + 'still-line/figure-v1.png');
  const keys = new Set();
  const travel = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const shotRay = new THREE.Raycaster();
  const center = new THREE.Vector2();
  const UP = new THREE.Vector3(0, 1, 0);
  const phoneAccess = phone.clone().add(new THREE.Vector3(0, 0, .27));
  const kit = createWeaponState([]);
  const feel = new THREE.Vector2();
  const clock = new THREE.Clock();

  let mode = 'ready', active = false, wasLocked = false;
  let yaw = -.047, pitch = -.035, time = 0, nextRing = 2.7, bellLight = 0;
  let aimKick = 0, flashAt = -Infinity, steps = 0, strafe = 0;
  let goingHome, returnAt = 0, drag;
  let wounds = 0, lastHit = -Infinity, moment = 0;
  camera.rotation.set(pitch, yaw, 0, 'YXZ');

  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    if (goingHome) {
      goingHome.camera.aspect = camera.aspect;
      goingHome.camera.updateProjectionMatrix();
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setSize(innerWidth, innerHeight);
  }
  resize();
  window.addEventListener('resize', resize);

  function reset() {
    location.reload();
  }
  function pause() {
    if (mode !== 'play') return;
    active = false;
    mode = 'paused';
    keys.clear();
    travel.set(0, 0, 0);
    prompt.hidden = true;
    description.textContent = '休止中';
    startButton.textContent = '続ける';
    panel.hidden = false;
  }

  function finish(win) {
    if (mode === 'end') return;
    mode = 'end';
    active = false;
    prompt.hidden = true;
    keys.clear();
    handLayer.hidden = true;
    if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
    panel.querySelector('h1').textContent = win ? '帰還' : '途切れた回線';
    description.textContent = win ? '受話器の向こうで、街の音がした。' : '呼び出し音が途切れた。';
    controls.hidden = true;
    startButton.textContent = 'もう一度';
    startButton.onclick = reset;
    panel.hidden = false;
  }

  function nearPhone() {
    return Math.hypot(camera.position.x - phone.x, camera.position.z - phone.z) < 1.48 &&
      world.canSee(camera.position, phoneAccess);
  }
  function answer() {
    if (!active || mode !== 'play' || !nearPhone()) return;
    active = false;
    mode = 'transfer';
    prompt.hidden = true;
    keys.clear();
    connectCall();
    returnAt = performance.now();
    if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
  }

  function aimAt(dx, dy) {
    if (!active || mode !== 'play') return;
    yaw -= dx * .00215;
    pitch = THREE.MathUtils.clamp(pitch - dy * .00195, -.82, .68);
  }

  function shoot() {
    if (!active || mode !== 'play') return;
    const result = trigger(kit);
    if (result !== 'shot') {
      mechanismSound('empty');
      return;
    }
    aimKick = .19;
    flashAt = performance.now();
    shotSound({ tail: .84 });
    camera.updateMatrixWorld();
    shotRay.setFromCamera(center, camera);
    const intersection = shotRay.intersectObject(actor.card, false)[0];
    if (intersection && actor.hits < 2 && world.canSee(camera.position, actor.body.position)) {
      actor.hits++;
      actor.recoil = .47;
      impact({ volume: .24, duration: .22, frequency: 440, tone: 113 });
    }
  }

  startButton.disabled = false;
  startButton.textContent = '入る';
  startButton.onclick = async () => {
    if (mode === 'end') return reset();
    initAudio();
    setRoomTone('hall');
    mode = 'play';
    active = true;
    panel.hidden = true;
    renderer.domElement.focus();
    try {
      await renderer.domElement.requestPointerLock();
    } catch {
      controls.textContent = 'WASD 移動 ／ ドラッグで視点 ／ クリックで射撃 ／ X 受話器 ／ Esc 休止';
    }
  };
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === renderer.domElement) {
      wasLocked = true;
    } else if (wasLocked) {
      wasLocked = false;
      pause();
    }
  });
  document.addEventListener('mousemove', event => {
    if (document.pointerLockElement === renderer.domElement) aimAt(event.movementX, event.movementY);
  });
  renderer.domElement.addEventListener('pointerdown', event => {
    if (!active || event.button !== 0) return;
    if (document.pointerLockElement === renderer.domElement) {
      shoot();
      return;
    }
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    renderer.domElement.setPointerCapture(event.pointerId);
  });
  renderer.domElement.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (drag.moved || Math.hypot(dx, dy) > 4) {
      aimAt(dx, dy);
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: true };
    }
  });
  renderer.domElement.addEventListener('pointerup', event => {
    if (drag?.id === event.pointerId && !drag.moved) shoot();
    drag = undefined;
  });
  renderer.domElement.addEventListener('lostpointercapture', () => { drag = undefined; });
  document.addEventListener('keydown', event => {
    if (!active) return;
    keys.add(event.code);
    if (event.repeat) return;
    if (event.code === 'KeyX') answer();
    if (event.code === 'Escape' && !document.pointerLockElement) pause();
  });
  document.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  function updateMovement(dt) {
    const reducedMotion = motionPreference.matches;
    const x = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
    const z = Number(keys.has('KeyS')) - Number(keys.has('KeyW'));
    const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
    forward.set(x, 0, z).normalize().applyAxisAngle(UP, camera.rotation.y).multiplyScalar(sprint ? 2.55 : 1.82);
    travel.lerp(forward, 1 - Math.exp(-dt * 10));
    const oldX = camera.position.x, oldZ = camera.position.z;
    const dx = travel.x * dt, dz = travel.z * dt;
    if (world.canStand(oldX + dx, oldZ)) camera.position.x += dx;
    if (world.canStand(camera.position.x, oldZ + dz)) camera.position.z += dz;
    const walked = Math.hypot(camera.position.x - oldX, camera.position.z - oldZ);
    if (Math.floor(steps * 1.72) !== Math.floor((steps + walked) * 1.72)) {
      impact({ volume: .071, duration: .15, filter: 'lowpass', frequency: 510, tone: 97 });
    }
    steps += walked;

    if (walked > .0004) {
      camera.position.y = start.y + (reducedMotion ? 0 : Math.sin(steps * 6.3) * .012);
    } else camera.position.y = THREE.MathUtils.damp(camera.position.y, start.y, 7, dt);
    strafe = THREE.MathUtils.damp(strafe, x, 5, dt);
    const yawGap = yaw - camera.rotation.y;
    feel.set(THREE.MathUtils.damp(feel.x, yawGap * 62, 10, dt), reducedMotion ? 0 : Math.sin(steps * 7.1) * Math.min(2.7, walked * 140));
    aimKick = THREE.MathUtils.damp(aimKick, 0, 12, dt);
    camera.rotation.set(THREE.MathUtils.damp(camera.rotation.x, pitch + aimKick * .21, 26, dt),
      THREE.MathUtils.damp(camera.rotation.y, yaw, 27, dt),
      reducedMotion ? 0 : (strafe * -.007 + THREE.MathUtils.clamp(yawGap * .043, -.012, .012)), 'YXZ');
  }

  function updatePlaying(dt, now) {
    time += dt;
    updateMovement(dt);
    const figure = updateFigure(actor, dt, time, camera, world);
    if (figure.startled) impact({ volume: .23, duration: .56, frequency: 125, tone: 45 });
    if (figure.footsteps) {
      const distance = actor.body.position.distanceTo(camera.position);
      if (distance < 9) impact({ volume: .14 * (1 - distance / 11), duration: .17, filter: 'lowpass', frequency: 430 });
    }
    if (time >= nextRing) {
      const dx = phone.x - camera.position.x, dz = phone.z - camera.position.z;
      const side = dx * Math.cos(camera.rotation.y) - dz * Math.sin(camera.rotation.y);
      const distance = Math.hypot(dx, dz);
      const clearer = world.canSee(camera.position, phoneAccess);
      ringPhone({ level: Math.min(1.06, .25 + 4 / (distance + 1)) * (clearer ? 1 : .82), pan: THREE.MathUtils.clamp(side / 6, -.82, .82) });
      bellLight = .46;
      nextRing += 6.2;
    }
    bellLight = Math.max(0, bellLight - dt);
    world.signal.color.setHex(bellLight > .25 || bellLight > .05 && bellLight < .15 ? 0xb4bc71 : 0x55573e);
    prompt.hidden = !nearPhone();

    if (figure.hitPlayer && now - lastHit > 1450) {
      lastHit = now;
      wounds++;
      impact({ volume: .43, duration: .32, filter: 'lowpass', frequency: 180, tone: 53 });
      if (wounds === 2) {
        wash.style.opacity = '.8';
        finish(false);
      }
    }
    if (mode === 'play') {
      const pulse = motionPreference.matches ? 0 : Math.max(0, 1 - (now - lastHit) / 560) * .77;
      wash.style.opacity = String(Math.min(.82, wounds * .13 + pulse));
    }
    hand.style.setProperty('--drift-x', (feel.x - strafe * 4.5 + aimKick * 17).toFixed(2) + 'px');
    hand.style.setProperty('--drift-y', (feel.y - aimKick * 64).toFixed(2) + 'px');
    hand.style.setProperty('--roll', (strafe * .8 - aimKick * 8.5).toFixed(2) + 'deg');
    glint.style.opacity = motionPreference.matches ? '0' : String(Math.max(0, 1 - (now - flashAt) / 48));
    if (time - moment > 3.1 && figure.mood === 'approach') {
      impact({ volume: .12, duration: .25, filter: 'lowpass', frequency: 98, tone: 62 });
      moment = time;
    }
  }

  function loop() {
    const dt = Math.min(clock.getDelta(), .055);
    const now = performance.now();
    if (mode === 'play' && active) updatePlaying(dt, now);
    if (mode === 'transfer') {
      const elapsed = now - returnAt;
      if (elapsed <= 1150) {
        world.liftReceiver(elapsed / 540);
        curtain.style.opacity = String(THREE.MathUtils.smoothstep(elapsed, 50, 1110));
        handLayer.style.opacity = String(1 - THREE.MathUtils.smoothstep(elapsed, 0, 690));
      } else {
        goingHome ??= createReturnScene(camera.aspect);
        handLayer.hidden = true;
        curtain.style.opacity = String(1 - THREE.MathUtils.smoothstep(elapsed, 1150, 1980));
        if (elapsed > 2770) finish(true);
      }
    }
    if (goingHome) renderer.render(goingHome.scene, goingHome.camera);
    else renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(loop);
  return { actor, camera, renderer, scene, world, state: () => ({ mode, time, wounds, hits: actor.hits, phase: actor.phase }) };
}

export const trial = startStillLine();
