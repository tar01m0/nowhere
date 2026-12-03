const patrol = Object.freeze({
  behavior: 'hold-and-fire',
  sightRange: 16,
  detectRange: 11,
  hearRange: 12,
  attackRange: 14,
  preferredRange: 7,
  patrolSpeed: .64,
  pursueSpeed: 1.45,
  windup: .63,
  shotInterval: 1.35,
  intervalVariation: .6,
  accuracy: .78,
});

export const profiles = Object.freeze({
  patrol,
  hold: Object.freeze({ ...patrol, patrolSpeed: .42, preferredRange: 10, windup: .81 }),
  cover: Object.freeze({ ...patrol, behavior: 'cover-and-peek', patrolSpeed: .18, preferredRange: 7, windup: .52, shotInterval: 1.05 }),
  rush: Object.freeze({ ...patrol, detectRange: 13, preferredRange: 2.1, pursueSpeed: 2.87, attackRange: 5.8, windup: .39, accuracy: .66 }),
  relayGuard: Object.freeze({
    ...patrol,
    detectRange: 12,
    preferredRange: 8,
    patrolSpeed: 0,
    pursueSpeed: .79,
    windup: .95,
    shotInterval: 1.75,
  }),
  lookout: Object.freeze({
    ...patrol,
    detectRange: 13,
    preferredRange: 10,
    patrolSpeed: .36,
    pursueSpeed: .80,
    windup: .83,
    shotInterval: 1.55,
  }),
});
