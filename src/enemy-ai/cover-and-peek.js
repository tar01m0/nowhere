import { createHoldAndFire } from './hold-and-fire.js';

export function createCoverAndPeek(profile, random) {
  const base = createHoldAndFire(profile, random);
  let cover = null;
  let phase = 'seek';
  let timer = 0;
  let searchIn = 0;
  let blockedFor = 0;
  let alerted = false;

  function hear(distance) {
    if (distance < profile.hearRange) alerted = true;
    base.hear(distance);
  }

  function reactToHit() {
    alerted = true;
    base.reactToHit();
    if (cover) {
      timer = 0;
      phase = 'hide';
    }
  }

  function update(dt, senses) {
    searchIn -= dt;
    if (senses.lineOfSight && senses.distance < profile.detectRange) alerted = true;
    if (!alerted) return base.update(dt, senses);

    if (!cover) {
      if (searchIn <= 0) {
        cover = senses.findCover?.();
        searchIn = .82;
      }
      if (!cover) return base.update(dt, senses);
      phase = 'hide';
      timer = 0;
    }

    const { position } = senses;
    if (phase === 'hide' || phase === 'peek') {
      const target = phase === 'hide' ? cover.hide : cover.peek;
      const distance = Math.hypot(target.x - position.x, target.z - position.z);
      blockedFor = senses.blocked ? blockedFor + dt : 0;
      if (blockedFor > .39 || (!senses.routeClear?.(target) && distance > .4)) {
        cover = null;
        blockedFor = 0;
        return base.update(dt, senses);
      }
      if (distance > .23) {
        return { bearing: Math.atan2(target.x - position.x, target.z - position.z), speed: Math.min(1.54, distance * 4),
          aiming: false, charging: false, flinch: 0, fired: false, hit: false, phase };
      }
      phase = phase === 'hide' ? 'wait' : 'shoot';
      timer = phase === 'wait' ? .76 : 1.9;
    }

    timer -= dt;
    if (phase === 'wait') {
      if (timer <= 0) phase = 'peek';
      return { bearing: senses.bearing, speed: 0, aiming: false, charging: false, flinch: 0,
        fired: false, hit: false, phase: 'covered' };
    }

    const decision = base.update(dt, senses);
    if (decision.fired || timer <= 0 || !senses.lineOfSight) phase = 'hide';
    return { ...decision, speed: 0, phase: 'exposed' };
  }

  return { sightRange: base.sightRange, hear, reactToHit, update };
}
