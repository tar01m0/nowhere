export function movementSpeed({ z, crouch, sprint, aim }) {
  if (crouch) return aim ? 1.02 : 1.50;
  if (aim) return z > 0 ? .98 : 1.32;
  if (z > 0) return 1.72;
  return sprint && z < 0 ? 4.65 : 2.72;
}

export function coneRadius({ aim, crouch, speed, recoil, stabilized }) {
  const posture = crouch ? .68 : 1;
  const movement = Math.min(speed / 4.65, 1);
  const staticSpread = aim ? .004 : .017;
  const movingSpread = movement * (aim ? .052 : .064);
  return (staticSpread * posture + movingSpread + recoil * .058) * (stabilized ? .75 : 1);
}

export function shotOffset(radius, random = Math.random) {
  const angle = random() * Math.PI * 2;
  const r = Math.sqrt(random()) * radius;
  return [Math.cos(angle) * r, Math.sin(angle) * r];
}

export function damageFor(zone, helmet, enemyShot = false) {
  if (zone === 'head') return helmet ? (enemyShot ? 39 : 53) : 105;
  return enemyShot ? 33 : 51;
}

export function createRecoil() {
  let sinceShot = Infinity;
  const offset = { pitch: 0, yaw: 0 };
  return {
    offset,
    fire({ aim, crouch, random = Math.random }) {
      const stance = crouch ? .83 : 1;
      offset.pitch = Math.min(.34, offset.pitch + (aim ? .061 : .078) * stance);
      offset.yaw = Math.max(-.11, Math.min(.11, offset.yaw + (random() - .5) * .058 * stance));
      sinceShot = 0;
    },
    update(dt) {
      const previousRecovery = Math.max(0, sinceShot - .10);
      sinceShot += dt;
      if (!Number.isFinite(sinceShot)) return;
      const recovery = Math.max(0, sinceShot - .10) - previousRecovery;
      const remaining = Math.exp(-recovery * 5.1);
      offset.pitch *= remaining;
      offset.yaw *= remaining;
    },
  };
}
