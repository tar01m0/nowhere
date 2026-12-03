import { MathUtils } from 'three';

export function magazineInspection(phase) {
  const travel = Math.min(phase, 1 - phase);
  return {
    present: MathUtils.smoothstep(travel, 0, .15),
    pull: MathUtils.smoothstep(travel, .09, .31),
    expose: MathUtils.smoothstep(travel, .31, .45),
  };
}
