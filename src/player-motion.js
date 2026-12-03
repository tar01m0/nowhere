import { MathUtils, Vector3 } from 'three';
import { walkable } from './world.js';
import { movementSpeed } from './combat-motion.js';

const UP = new Vector3(0, 1, 0);
const SLIDE_DURATION = .66;
const LEAN_DISTANCE = .32;

export function createPlayerMotion(camera) {
  const velocity = new Vector3();
  const desired = new Vector3();
  const slideDirection = new Vector3();
  const body = camera.position.clone();
  let slideTime = 0;
  let leanOffset = 0;
  let step = 0;

  function startSlide() {
    if (slideTime > 0 || velocity.length() < 3.8) return false;
    slideDirection.copy(velocity).normalize();
    slideTime = SLIDE_DURATION;
    return true;
  }

  function reset() {
    velocity.set(0, 0, 0);
    slideTime = 0;
    leanOffset = 0;
    camera.position.x = body.x;
    camera.position.z = body.z;
  }

  function update(dt, input) {
    const { x, z, crouch, sprint, aim, lean, yaw, reduceMotion } = input;
    const sliding = slideTime > 0;
    const moving = !!(x || z);
    const speed = movementSpeed({ z, crouch, sprint, aim });
    if (sliding) {
      const progress = 1 - slideTime / SLIDE_DURATION;
      velocity.copy(slideDirection).multiplyScalar(MathUtils.lerp(6.0, 2.25, progress));
      slideTime = Math.max(0, slideTime - dt);
    } else {
      desired.set(x, 0, z).normalize().applyAxisAngle(UP, yaw).multiplyScalar(speed);
      velocity.lerp(desired, 1 - Math.exp(-dt * (moving ? 11 : 15)));
    }

    const oldX = body.x, oldZ = body.z;
    const dx = velocity.x * dt, dz = velocity.z * dt;
    if (walkable(body.x + dx, body.z)) body.x += dx;
    if (walkable(body.x, body.z + dz)) body.z += dz;
    const distance = Math.hypot(body.x - oldX, body.z - oldZ);
    if (sliding && distance < Math.hypot(dx, dz) * .4) slideTime = 0;

    const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);
    const leanDistance = MathUtils.damp(leanOffset, sliding ? 0 : lean * LEAN_DISTANCE, 14, dt);
    leanOffset = 0;
    for (let i = 1; i <= 5; i++) {
      const offset = leanDistance * i / 5;
      if (!walkable(body.x + rightX * offset, body.z + rightZ * offset, .16)) break;
      leanOffset = offset;
    }
    camera.position.x = body.x + rightX * leanOffset;
    camera.position.z = body.z + rightZ * leanOffset;

    const previousStep = step;
    step += distance * 3;
    const bob = reduceMotion || sliding ? 0 : Math.sin(step) * Math.min(.017, velocity.length() * .006);
    const height = (sliding ? .83 : crouch ? 1.05 : 1.65) + bob - Math.abs(leanOffset) * .12;
    camera.position.y = MathUtils.damp(camera.position.y, height, sliding ? 16 : 12, dt);

    return {
      step,
      speed: dt > 0 ? distance / dt : 0,
      sliding,
      leanRoll: -leanOffset * (reduceMotion ? .18 : .43),
      footstep: !sliding && Math.floor(previousStep / Math.PI) !== Math.floor(step / Math.PI),
    };
  }

  return { startSlide, reset, update };
}
