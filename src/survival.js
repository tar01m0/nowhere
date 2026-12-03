import * as T from 'three';
import { scene, camera } from './core.js';
import { walkable, walls, runMap, seed, worldLocation, coverStations, phonePosition, phoneAccess, liftReceiver } from './world.js';
import { sound } from './audio.js';
import { shotSound } from './combat-audio.js';
import { createCombatBrain } from './enemy-ai/index.js';
import { CAPACITY } from './weapon-state.js';
import { ringPhone, connectCall } from './payphone-audio.js';
import { createTransferState } from './transfer-state.js';
import { damageFor } from './combat-motion.js';
import { createBaseView } from './base-view.js';
import { attachEnemyModel } from './field-enemy.js';
import { LOOT } from './expedition-progress.js';

export const run = { health: 100, reserve: [CAPACITY, CAPACITY], medical: 1, phoneCard: false, returning: false, ended: false, started: false, kills: 0, collected: 0, cargo: { salvage: 0, wire: 0, plate: 0 }, loadout: {} };
const transfer = createTransferState();
const base = createBaseView(seed, document.querySelector('#menu'));
const cards = [];
let ringIn = 0;
const enemies = [];
const supplies = [];
let collectedItems = 0;
const valid = (x, z) => walkable(x, z, .32);

function clear(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  return !walls.some(wall => {
    const x = wall.x - a.x, z = wall.z - a.z;
    const halfX = wall.w * .5, halfZ = wall.d * .5;
    if ((!dx && Math.abs(x) > halfX) || (!dz && Math.abs(z) > halfZ)) return false;
    const x1 = dx ? (x - halfX) / dx : -Infinity;
    const x2 = dx ? (x + halfX) / dx : Infinity;
    const z1 = dz ? (z - halfZ) / dz : -Infinity;
    const z2 = dz ? (z + halfZ) / dz : Infinity;
    const entry = Math.max(Math.min(x1, x2), Math.min(z1, z2), 0);
    const exit = Math.min(Math.max(x1, x2), Math.max(z1, z2), 1);
    return entry <= exit;
  });
}

const coat = new T.MeshStandardMaterial({ color: 0x363c37, roughness: .88 });
const vest = new T.MeshStandardMaterial({ color: 0x4a4b3b, roughness: .87 });
const face = new T.MeshStandardMaterial({ color: 0x393e39, roughness: .81 });
const trim = new T.MeshStandardMaterial({ color: 0x181b1c, roughness: .69 });
const indicator = new T.MeshStandardMaterial({ color: 0x8b6a3e, emissive: 0xff9c46, emissiveIntensity: 0 });
const flashMaterial = new T.MeshBasicMaterial({ color: 0xffb569 });

function piece(root, geometry, material, x, y, z) {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  root.add(mesh);
  return mesh;
}

function createEnemy(position, profileId, armored) {
  const root = new T.Group();
  root.position.copy(position);
  root.name = 'enemy-' + profileId;
  root.rotation.y = .2;
  const torso = piece(root, new T.CapsuleGeometry(.225, .36, 5, 10), coat, 0, 1.28, 0);
  torso.scale.set(1, 1, .67);
  piece(root, new T.CapsuleGeometry(.20, .24, 5, 12), vest, 0, 1.22, .096).scale.set(.88, 1, .27);
  piece(root, new T.CapsuleGeometry(.223, .11, 5, 12), coat, 0, .96, -.014).scale.set(1.04, 1, .62);
  piece(root, new T.CapsuleGeometry(.15, .035, 4, 10), coat, 0, 1.57, -.015).scale.z=.87;
  piece(root, new T.BoxGeometry(.32, .09, .08), trim, 0, 1.02, .11);
  const head = piece(root, new T.SphereGeometry(.145, 14, 10), face, 0, 1.74, 0);
  head.scale.set(.92, 1.18, .96);
  head.userData.hitZone = 'head';
  if (armored) {
    const helmet = piece(root, new T.SphereGeometry(.165, 15, 11), coat, 0, 1.816, -.016);
    helmet.scale.set(1, .76, 1);
    helmet.userData.hitZone = 'helmet';
  }
  const visor = new T.MeshStandardMaterial({ color: 0x152427, roughness: .32, metalness: .39 });
  const faceGuard = piece(root, new T.SphereGeometry(.138, 16, 12), visor, 0, 1.748, .07);
  faceGuard.scale.set(.93, .45, .67);
  faceGuard.userData.hitZone = 'head';
  piece(root, new T.BoxGeometry(.082, .027, .044), trim, 0, 1.664, .136);
  for (let x = -.115; x <= .116; x += .115) {
    piece(root, new T.BoxGeometry(.074, .095, .042), trim, x, 1.24, .208);
  }

  const arms = [], legs = [];
  for (const side of [-1, 1]) {
    const arm = new T.Group();
    arm.position.set(side * .247, 1.48, 0);
    root.add(arm);
    piece(arm, new T.CapsuleGeometry(.07, .22, 4, 8), coat, 0, -.16, 0);
    piece(arm, new T.CapsuleGeometry(.06, .20, 4, 8), coat, -side * .025, -.355, .09).rotation.x = -.64;
    piece(arm, new T.SphereGeometry(.067, 10, 8), trim, -side * .04, -.45, .16);
    arms.push(arm);

    const leg = new T.Group();
    leg.position.set(side * .12, .94, 0);
    root.add(leg);
    piece(leg, new T.CapsuleGeometry(.097, .55, 4, 8), coat, 0, -.36, 0);
    piece(leg, new T.BoxGeometry(.15, .133, .24), trim, 0, -.865, .068);
    legs.push(leg);
  }

  const device = new T.Group();
  device.position.set(.075, 1.26, .38);
  root.add(device);
  piece(device, new T.BoxGeometry(.102, .12, .42), trim, 0, 0, .07);
  const lamp = piece(device, new T.BoxGeometry(.04, .035, .039), indicator.clone(), 0, .051, .239);
  const flash = piece(device, new T.IcosahedronGeometry(.056), flashMaterial, 0, 0, .37);
  flash.visible = false;
  flash.castShadow = false;
  scene.add(root);
  const proxy = [...root.children];
  const invis = new T.MeshBasicMaterial({ visible: false, side: T.DoubleSide });
  const hitBody = piece(root, new T.CapsuleGeometry(.229, .67, 4, 8), invis, 0, 1.06, .04);
  const hitHead = piece(root, new T.SphereGeometry(.149, 12, 9), invis, 0, 1.67, .09);
  hitHead.userData.hitZone = 'head';
  const helmetHit = armored ? piece(root, new T.SphereGeometry(.168, 13, 10, 0, Math.PI * 2, 0, Math.PI * .53),
    invis, 0, 1.70, .077) : null;
  if (helmetHit) helmetHit.userData.hitZone = 'helmet';
  const hitMeshes = helmetHit ? [hitBody, hitHead, helmetHit] : [hitBody, hitHead];
  const art = attachEnemyModel(root, armored, proxy, device, hitHead, helmetHit);
  return { root, arms, legs, device, lamp, flash, hp: 100, phase: Math.random() * 6, armored, hitMeshes, art,
    brain: createCombatBrain(profileId), blocked: false, pulse: 0, fall: 0, hitCue: false };
}

for (const enemy of runMap.enemies) enemies.push(createEnemy(worldLocation(enemy), enemy.type, enemy.helmet));

const crateMat = new T.MeshStandardMaterial({ color: 0x636345, roughness: .64 });
const sealMat = new T.MeshStandardMaterial({ color: 0xceaa63, emissive: 0x553109, emissiveIntensity: .55 });
for (const item of runMap.loot) {
  const crate = new T.Group();
  crate.name = 'supply-case';
  crate.userData.kind = item.kind;
  crate.userData.quantity = item.quantity ?? 1;
  crate.position.copy(worldLocation(item));
  piece(crate, new T.BoxGeometry(.46, .24, .32), crateMat, 0, .12, 0);
  piece(crate, new T.BoxGeometry(.08, .018, .33), sealMat, .08, .246, 0);
  if (item.quantity > 1) {
    piece(crate, new T.BoxGeometry(.08, .018, .33), sealMat, -.08, .246, 0);
    crate.scale.setScalar(1.23);
  }
  scene.add(crate);
  supplies.push(crate);
}

const status = document.createElement('div');
status.id = 'survivalStatus';
status.style.cssText = 'position:fixed;top:18px;left:18px;color:#eee;font:12px monospace;z-index:2;pointer-events:none;text-shadow:0 1px 4px black';
document.body.append(status);
const prompt = document.querySelector('#hint');
const objective = document.createElement('div');
objective.id = 'expedition-objective';
document.body.append(objective);
const hurt = document.createElement('div');
hurt.id = 'survival-damage';
hurt.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2;box-shadow:inset 0 0 120px 35px #8b1616;opacity:0';
document.body.append(hurt);
let notice = 0;
let trauma = 0;
let heart = 0;

function say(message) {
  status.textContent = message;
  notice = 2.4;
}
say('手前の箱から物資を回収できる');

export function beginExpedition() {
  if (run.started) return;
  run.started = true;
  run.loadout = base.deploy() ?? {};
}

function cargoText() {
  return Object.entries(run.cargo).filter(([, amount]) => amount > 0)
    .map(([key, amount]) => LOOT[key].label + '×' + amount).join('、');
}

function finish(win) {
  if (run.ended) return;
  run.ended = true;
  prompt.textContent = status.textContent = objective.textContent = '';
  document.exitPointerLock?.();
  const menu = document.querySelector('#menu');
  menu.style.display = 'grid';
  menu.dataset.result = win ? 'returned' : 'lost';
  menu.querySelector('h1').textContent = win ? 'RETURNED' : 'LOST';
  const loot = cargoText();
  menu.querySelector('article p').textContent = win
    ? (loot ? '持ち帰り ' + loot : '持ち帰った戦利品なし') + ' ／ 撃退 ' + run.kills
    : (loot ? '喪失 ' + loot : '回収品なし') + ' ／ 持ち込んだ装備も喪失';
  base.settle(win, run.cargo, run.loadout);
  const button = document.querySelector('#start');
  button.textContent = '新しい区画へ出撃';
  button.onclick = () => {
    const url = new URL(location.href);
    url.searchParams.delete('seed');
    location.assign(url);
  };
}

export function hitEntity(ray, worldDistance) {
  const live = enemies.filter(enemy => enemy.hp > 0);
  const [hit] = ray.intersectObjects(live.flatMap(enemy => enemy.hitMeshes), false);
  if (!hit || hit.distance >= worldDistance) return false;
  const enemy = live.find(({ root }) => {
    let object = hit.object;
    while (object && object !== root) object = object.parent;
    return object === root;
  });
  if (!enemy) return false;
  enemy.brain.reactToHit();
  enemy.hitCue = true;
  const zone = hit.object.userData.hitZone ?? 'body';
  enemy.hp -= damageFor(zone === 'body' ? 'body' : 'head', zone === 'helmet');
  if (enemy.hp <= 0) {
    run.kills++;
    dropCard(enemy.root.position);
    dropSalvage(enemy.root.position);
    sound(.31, .27, 325);
  }
  return true;
}

export function alertEntities() {
  for (const enemy of enemies) {
    if (enemy.hp > 0) enemy.brain.hear(enemy.root.position.distanceTo(camera.position));
  }
}

const attackRay = new T.Ray();
const attackOrigin = new T.Vector3();
const attackDirection = new T.Vector3();
const attackTarget = new T.Vector3();
const headContact = new T.Vector3();
const bodyContact = new T.Vector3();
const headVolume = new T.Sphere();
const bodyVolume = new T.Box3();

function hitRegion(position, distance) {
  const view = camera.position;
  const aimHigh = Math.random() < (distance < 4 ? .16 : .09);
  attackOrigin.set(position.x, 1.37, position.z);
  attackTarget.set(view.x + (Math.random() - .5) * .19,
    view.y - (aimHigh ? .06 : Math.min(.43, view.y * .44)) + (Math.random() - .5) * .13,
    view.z + (Math.random() - .5) * .19);
  attackDirection.copy(attackTarget).sub(attackOrigin).normalize();
  attackRay.set(attackOrigin, attackDirection);
  headVolume.center.set(view.x, view.y - .05, view.z);
  headVolume.radius = .148;
  bodyVolume.min.set(view.x - .21, .13, view.z - .21);
  bodyVolume.max.set(view.x + .21, view.y - .21, view.z + .21);
  const head = attackRay.intersectSphere(headVolume, headContact);
  const body = attackRay.intersectBox(bodyVolume, bodyContact);
  const hit = head && (!body || head.distanceToSquared(attackOrigin) < body.distanceToSquared(attackOrigin)) ? head : body;
  if (!hit || !clear(attackOrigin, hit)) return null;
  return hit === head ? 'head' : 'body';
}

function discharge(enemy, distance, hit) {
  enemy.pulse = .075;
  const position = enemy.root.position;
  const relative = position.clone().sub(camera.position);
  relative.applyAxisAngle(new T.Vector3(0, 1, 0), -camera.rotation.y);
  shotSound({ distant: true, pan: T.MathUtils.clamp(relative.x / 7, -.85, .85) });
  if (!hit) return;
  const zone = hitRegion(position, distance);
  if (!zone) return;
  run.health = Math.max(0, run.health - damageFor(zone, run.loadout.helmet, true));
  if (zone === 'head' && run.loadout.helmet) say('ヘルメットに着弾');
  trauma = .6;
  sound(.36, .16, 230);
  if (!run.health) finish(false);
}

function findCover(position, player) {
  let best = null;
  let score = 8.5;
  for (const item of coverStations) {
    const offsets = [
      [item.w / 2 + .40, 0], [-item.w / 2 - .40, 0],
      [0, item.d / 2 + .41], [0, -item.d / 2 - .41],
    ];
    const endpoints = offsets.map(([x, z]) => ({ x: item.x + x, z: item.z + z }));
    for (const hide of endpoints) {
      const distance = Math.hypot(position.x - hide.x, position.z - hide.z);
      if (distance >= score || !valid(hide.x, hide.z) || !clear(position, hide) || clear(hide, player)) continue;
      const stepX = Math.sign(hide.x - item.x), stepZ = Math.sign(hide.z - item.z);
      const corners = stepX ? [
        { x: hide.x, z: item.z + item.d / 2 + .53 }, { x: hide.x, z: item.z - item.d / 2 - .53 },
      ] : [
        { x: item.x + item.w / 2 + .53, z: hide.z }, { x: item.x - item.w / 2 - .53, z: hide.z },
      ];
      const peek = corners.find(point => valid(point.x, point.z) && clear(hide, point) && clear(point, player));
      if (peek) { best = { hide, peek }; score = distance; }
    }
  }
  return best;
}

function updateEnemy(enemy, dt, playerSpeed) {
  if (enemy.hp <= 0) {
    if (enemy.art.ready) {
      enemy.art.update(dt, { dead: true });
      return;
    }
    enemy.device.visible = false;
    enemy.fall = Math.min(1, enemy.fall + dt * 2.9);
    enemy.root.rotation.x = -Math.PI / 2 * Math.sin(enemy.fall * Math.PI / 2);
    enemy.root.position.y = .16 * enemy.fall;
    return;
  }
  const p = enemy.root.position;
  const player = camera.position;
  const distance = Math.hypot(player.x - p.x, player.z - p.z);
  const decision = enemy.brain.update(dt, {
    distance,
    lineOfSight: distance < enemy.brain.sightRange && clear(p, player),
    bearing: Math.atan2(player.x - p.x, player.z - p.z),
    playerSpeed,
    blocked: enemy.blocked,
    position: p,
    findCover: () => findCover(p, player),
    routeClear: target => clear(p, target),
  });
  const { bearing, speed, aiming, charging, flinch, fired, hit } = decision;
  enemy.root.userData.behaviorPhase = decision.phase ?? (aiming ? 'aiming' : 'patrol');
  enemy.pulse = Math.max(0, enemy.pulse - dt);
  if (fired) discharge(enemy, distance, hit);

  const dx = Math.sin(bearing) * speed * dt;
  const dz = Math.cos(bearing) * speed * dt;
  const canMoveX = valid(p.x + dx, p.z);
  if (canMoveX) p.x += dx;
  const canMoveZ = valid(p.x, p.z + dz);
  if (canMoveZ) p.z += dz;
  enemy.blocked = speed > 0 && (!canMoveX || !canMoveZ);

  const angle = bearing - enemy.root.rotation.y;
  enemy.root.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, dt * 10);
  enemy.root.rotation.x = -.23 * flinch - (enemy.pulse > 0 ? .065 : 0);
  enemy.phase += dt * speed * 7;
  const stride = Math.sin(enemy.phase) * Math.min(.47, speed * .38);
  enemy.legs[0].rotation.x = stride;
  enemy.legs[1].rotation.x = -stride;
  enemy.arms.forEach((arm, index) => {
    arm.rotation.x = aiming ? -1.02 - (index * .13) : -stride * (index === 0 ? 1 : -1);
  });
  enemy.device.position.y = aiming ? 1.28 : .92;
  enemy.device.rotation.x = aiming ? 0 : .65;
  enemy.lamp.material.emissiveIntensity = charging ? 1.8 : 0;
  enemy.flash.visible = enemy.pulse > 0;
  enemy.art.update(dt, { speed, aim: aiming, shot: fired, hit: enemy.hitCue });
  enemy.hitCue = false;
}

const cardBody = new T.MeshStandardMaterial({ color: 0xa8bb91, emissive: 0x283d24, emissiveIntensity: .75, roughness: .68 });
const cardInk = new T.MeshBasicMaterial({ color: 0x344f40 });
function dropCard(position) {
  const card = new T.Group();
  card.name = 'telephone-card';
  card.position.set(position.x, 0, position.z);
  piece(card, new T.BoxGeometry(.16, .013, .102), cardBody, 0, .032, 0);
  piece(card, new T.BoxGeometry(.132, .004, .022), cardInk, 0, .041, -.016);
  card.rotation.y = -.48;
  cards.push(card);
  scene.add(card);
}
dropCard(worldLocation(runMap.spareCard));

function collectTelephoneCard(player) {
  if (run.phoneCard) return;
  const index = cards.findIndex(card => Math.hypot(card.position.x - player.x, card.position.z - player.z) < .82);
  if (index < 0) return;
  const [card] = cards.splice(index, 1);
  scene.remove(card);
  card.traverse(object => object.geometry?.dispose());
  run.phoneCard = true;
  say('テレホンカードを入手。公衆電話を探す');
  sound(.22, .15, 1550);
}

export function updateSurvival(dt, playerSpeed = 0) {
  if (run.ended) return;
  notice -= dt;
  trauma = Math.max(0, trauma - dt * 1.8);
  hurt.style.opacity = String(Math.min(.86, (1 - run.health / 100) * .51 + trauma));
  if (run.health <= 65) {
    heart -= dt;
    if (heart <= 0) {
      sound(.27, .20, 105);
      setTimeout(() => sound(.17, .12, 77), 130);
      heart = .55 + run.health * .006;
    }
  }

  for (const enemy of enemies) {
    updateEnemy(enemy, dt, playerSpeed);
    if (run.ended) return;
  }

  const player = camera.position;
  collectTelephoneCard(player);
  const phoneDistance = Math.hypot(phonePosition.x - player.x, phonePosition.z - player.z);
  const accessible = phoneDistance < 5 && clear(player, phoneAccess);
  ringIn -= dt;
  if (phoneDistance < 13 && ringIn <= 0) {
    const dx = phonePosition.x - player.x, dz = phonePosition.z - player.z;
    const sided = dx * Math.cos(camera.rotation.y) - dz * Math.sin(camera.rotation.y);
    ringPhone({ level: accessible ? .95 : .32, pan: T.MathUtils.clamp(sided / 9, -.82, .82) });
    ringIn = 3.3;
  }
  if (notice <= 0 && status.textContent) status.textContent = '';
  const goal = run.phoneCard ? 'カードあり · 公衆電話で帰還できる' : 'テレホンカードを探す';
  const cargo = run.collected ? '　｜　物資 ' + run.collected + '点' : '';
  const progress = goal + cargo;
  if (objective.textContent !== progress) objective.textContent = progress;
  const choice = interaction(player, phoneDistance, accessible);
  const label = choice === 'phone'
    ? (run.phoneCard ? 'F　公衆電話で帰還' : '公衆電話 · カードが必要')
    : (choice ? 'F　' + lootLabel(choice) + 'を回収' : '');
  if (prompt.textContent !== label) prompt.textContent = label;
}

export function healPlayer() {
  if (run.ended || run.returning || run.health >= 100 || run.medical <= 0) return false;
  run.medical--;
  run.health = Math.min(100, run.health + 48);
  trauma = 0;
  sound(.2, .18, 760);
  return true;
}

function dropSalvage(position) {
  const bag = new T.Group();
  bag.name = 'enemy-loot';
  bag.userData.kind = 'salvage';
  bag.position.copy(position);
  bag.position.x += .41;
  piece(bag, new T.BoxGeometry(.33, .15, .24), vest, 0, .076, 0);
  piece(bag, new T.BoxGeometry(.054, .012, .25), sealMat, .09, .154, 0);
  scene.add(bag);
  supplies.push(bag);
}

function lootLabel(item) {
  const { kind, quantity = 1 } = item.userData;
  return LOOT[kind].label + (quantity > 1 ? ' ×' + quantity : '');
}

function interaction(player, phoneDistance, accessible) {
  let closest = phoneDistance < 1.8 && accessible ? 'phone' : null;
  let nearestDistance = closest ? phoneDistance : Infinity;
  for (const item of supplies) {
    const distance = Math.hypot(item.position.x - player.x, item.position.z - player.z);
    if (distance > 1.34 || distance >= nearestDistance || !clear(player, item.position)) continue;
    closest = item;
    nearestDistance = distance;
  }
  return closest;
}

function takeLoot(item) {
  supplies.splice(supplies.indexOf(item), 1);
  scene.remove(item);
  item.traverse(object => object.geometry?.dispose());
  const { kind, quantity = 1 } = item.userData;
  run.cargo[kind] += quantity;
  run.collected += quantity;
  collectedItems++;
  if (item.name === 'supply-case' && collectedItems % 2 === 0) run.reserve.push(CAPACITY);
  say(lootLabel(item) + 'を回収');
  sound(.21, .16, 1300);
  setTimeout(() => sound(.12, .12, 1750), 65);
}

export function tryPayphone() {
  if (run.ended || run.returning) return;
  const player = camera.position;
  const distance = Math.hypot(phonePosition.x - player.x, phonePosition.z - player.z);
  const choice = interaction(player, distance, distance < 1.8 && clear(player, phoneAccess));
  if (!choice) return;
  if (choice !== 'phone') {
    takeLoot(choice);
    return;
  }
  if (!run.phoneCard) {
    say('テレホンカードが必要。床や敵の落とし物を探す');
    sound(.12, .13, 460);
    return;
  }
  run.phoneCard = false;
  run.returning = true;
  prompt.textContent = status.textContent = objective.textContent = '';
  hurt.style.opacity = '0';
  liftReceiver();
  connectCall();
  transfer.start(performance.now());
}

export function updateTransfer(now) {
  const progress = transfer.progress(now);
  if (run.returning && transfer.finished(now)) finish(true);
  return progress;
}
