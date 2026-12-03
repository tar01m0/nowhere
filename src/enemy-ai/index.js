import { profiles } from './profiles.js';
import { createHoldAndFire } from './hold-and-fire.js';
import { createCoverAndPeek } from './cover-and-peek.js';

const behaviors = new Map([
  ['hold-and-fire', createHoldAndFire],
  ['cover-and-peek', createCoverAndPeek],
]);

export function createCombatBrain(profileId, random = Math.random) {
  if (!Object.hasOwn(profiles, profileId)) throw new RangeError('Unknown enemy AI profile: ' + profileId);
  const profile = profiles[profileId];
  return behaviors.get(profile.behavior)(profile, random);
}
