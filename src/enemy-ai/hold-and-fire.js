const REACTION_TIME = .22;

export function createHoldAndFire(profile, random) {
  let alerted = false;
  let bearing = random() * Math.PI * 2;
  let turnIn = 0;
  let cooldown = .36;
  let windup = 0;
  let reaction = 0;
  const decision = { bearing, speed: 0, aiming: false, charging: false, flinch: 0, fired: false, hit: false };

  function hear(distance) {
    if (distance < profile.hearRange) alerted = true;
  }

  function reactToHit() {
    alerted = true;
    reaction = REACTION_TIME;
    windup = 0;
    cooldown = Math.max(cooldown, .32);
  }

  function update(dt, senses) {
    const visible = senses.distance < profile.sightRange && senses.lineOfSight;
    if (visible && senses.distance < profile.detectRange) alerted = true;
    const aiming = alerted && visible;
    turnIn -= dt;
    cooldown -= dt;
    reaction = Math.max(0, reaction - dt);
    if (aiming) {
      bearing = senses.bearing;
    } else if (turnIn <= 0 || senses.blocked) {
      bearing += random() * 3 - 1.5;
      turnIn = 1 + random() * 2;
    }

    decision.fired = false;
    decision.hit = false;
    if (aiming && senses.distance < profile.attackRange && reaction === 0) {
      if (windup > 0) {
        windup -= dt;
        if (windup <= 0) {
          cooldown = profile.shotInterval + random() * profile.intervalVariation;
          const chance = Math.min(.72, Math.max(.14, profile.accuracy - senses.distance * .038 - senses.playerSpeed * .085));
          decision.fired = true;
          decision.hit = random() < chance;
        }
      } else if (cooldown <= 0) {
        windup = profile.windup;
      }
    } else {
      if (windup > 0) cooldown = .35;
      windup = 0;
    }

    let speed = profile.patrolSpeed;
    if (windup > 0 || reaction > 0) speed = 0;
    else if (aiming) speed = senses.distance > profile.preferredRange ? profile.pursueSpeed : 0;

    decision.bearing = bearing;
    decision.speed = speed;
    decision.aiming = aiming;
    decision.charging = windup > 0;
    decision.flinch = reaction / REACTION_TIME;
    return decision;
  }

  return { sightRange: profile.sightRange, hear, reactToHit, update };
}
