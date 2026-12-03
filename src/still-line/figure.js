import * as THREE from 'three';
import { figureStart, phone } from './environment.js';

const destination = new THREE.Vector3();
const turn = new THREE.Vector3();
const phoneFloor = new THREE.Vector3(phone.x, 0, phone.z);
const plan = [
  { x: figureStart.x, z: figureStart.z, until: 5.8, speed: 0 },
  { x: 2.12, z: -12.12, until: 15.2, speed: .84 },
  { x: -.15, z: -14.38, until: 26.4, speed: .84 },
  { x: 2.0, z: -12.08, until: 35.8, speed: .78 },
];

function contactShadow() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  gradient.addColorStop(0, '#171411d9');
  gradient.addColorStop(.45, '#17141160');
  gradient.addColorStop(1, '#17141100');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export async function makeFigure(scene, image) {
  const texture = await new THREE.TextureLoader().loadAsync(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  const silhouette = new THREE.MeshBasicMaterial({
    map: texture, color: 0xc1b59a, transparent: true, alphaTest: .07, depthWrite: false, toneMapped: false,
  });
  const body = new THREE.Group();
  const card = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.88), silhouette);
  card.name = 'still-line-figure-art';
  card.position.y = .945;
  body.add(card);
  body.position.copy(figureStart);
  scene.add(body);

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(.64, .39), new THREE.MeshBasicMaterial({
    map: contactShadow(), transparent: true, depthWrite: false,
  }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = .004;
  scene.add(shadow);

  const actor = { body, card, silhouette, shadow, phase: 'still', hits: 0, attention: 0, recoil: 0, fall: 0, gait: 0 };
  return actor;
}

function takeStep(position, target, speed, dt, canStand) {
  turn.copy(target).sub(position);
  turn.y = 0;
  const distance = turn.length();
  if (distance < .07) return 0;
  const step = Math.min(distance, speed * dt);
  turn.multiplyScalar(step / distance);
  if (canStand(position.x + turn.x, position.z, .24)) position.x += turn.x;
  if (canStand(position.x, position.z + turn.z, .24)) position.z += turn.z;
  return step;
}

export function updateFigure(actor, dt, clock, camera, world) {
  const p = actor.body.position;
  const distance = Math.hypot(camera.position.x - p.x, camera.position.z - p.z);
  actor.recoil = Math.max(0, actor.recoil - dt);
  const visible = actor.hits < 2 && distance < 6.1 && world.canSee(camera.position, p);
  actor.attention = THREE.MathUtils.clamp(actor.attention + dt * (visible ? (distance < 3 ? 1.63 : .93) : -1.95), 0, 1.35);
  const previous = actor.phase;
  let moved = 0;

  if (actor.hits >= 2) {
    actor.phase = 'fallen';
    actor.fall = Math.min(1, actor.fall + dt * 1.72);
    actor.card.rotation.z = -1.13 * Math.sin(actor.fall * Math.PI / 2);
    actor.card.position.y = .945 - actor.fall * .43;
    actor.silhouette.opacity = THREE.MathUtils.lerp(1, .56, actor.fall);
  } else if (actor.recoil > .21) {
    actor.phase = 'stagger';
    actor.card.rotation.z = Math.sin(actor.recoil * 19) * .074;
  } else {
    const step = plan.find(entry => clock < entry.until) ?? plan[2];
    const closing = visible && actor.attention >= .82;
    actor.phase = closing ? 'approach' : clock < 5.8 ? 'still' : 'search';
    if (closing) destination.copy(camera.position);
    else destination.set(step.x, 0, step.z);
    moved = takeStep(p, destination, closing ? 1.22 : step.speed, dt, world.canStand);
    actor.gait += moved * 12;
    const moving = moved > .0005;
    actor.card.position.y = .945 + (moving ? Math.abs(Math.sin(actor.gait)) * .018 : Math.sin(clock * 1.22) * .004);
    actor.card.rotation.z = moving ? Math.sin(actor.gait * .5) * .018 : Math.sin(clock * .89) * .008;
  }

  const targetAngle = Math.atan2(camera.position.x - p.x, camera.position.z - p.z);
  const difference = targetAngle - actor.body.rotation.y;
  actor.body.rotation.y += Math.atan2(Math.sin(difference), Math.cos(difference)) * Math.min(1, dt * 7.5);
  actor.shadow.position.set(p.x, .004, p.z + .025);
  const inPhoneLight = Math.max(0, 1 - p.distanceTo(phoneFloor) / 5);
  const light = .42 + inPhoneLight * .25;
  actor.silhouette.color.setRGB(light, light * .92, light * .78);

  return {
    mood: actor.phase,
    footsteps: moved > .001 && Math.floor((actor.gait - moved * 12) / Math.PI) !== Math.floor(actor.gait / Math.PI),
    startled: previous !== 'approach' && actor.phase === 'approach',
    hitPlayer: visible && actor.hits < 2 && actor.recoil <= .21 && distance < .91 && actor.attention > 1.17,
  };
}
