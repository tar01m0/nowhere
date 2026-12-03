import { impact } from './audio.js';

export function shotSound({ distant = false, pan = 0, tail = 1 } = {}) {
  const level = distant ? .38 : 1;
  impact({ volume: .9 * level, duration: .105, frequency: distant ? 1150 : 2620, resonance: .65, pan });
  impact({ volume: .81 * level, duration: .18, filter: 'lowpass', frequency: 460, tone: 93, pan });
  impact({ delay: .058 * tail, volume: .23 * level, duration: .28, frequency: 670, pan: pan * .7 });
  impact({ delay: .123 * tail, volume: .13 * level, duration: .21, frequency: 460, pan: -.24 });
}

const touch = (delay, volume, duration, frequency, tone) =>
  impact({ delay, volume, duration, frequency, tone, resonance: 1.15 });

export function mechanismSound(kind) {
  switch (kind) {
    case 'empty':
      touch(0, .3, .036, 3650, 1550);
      break;
    case 'jam':
      touch(0, .52, .046, 1640, 420);
      touch(.036, .39, .062, 2830, 780);
      touch(.085, .18, .042, 900, 235);
      break;
    case 'recover':
      touch(0, .15, .12, 930);
      touch(.2, .34, .16, 2300);
      break;
    case 'ready':
      touch(0, .54, .063, 3240, 1060);
      touch(.027, .22, .082, 620, 210);
      break;
    case 'reload':
      touch(0, .27, .08, 1900);
      touch(.24, .24, .115, 520, 180);
      touch(.68, .37, .09, 1570, 560);
      break;
    case 'inspect':
      touch(0, .14, .10, 800);
      break;
  }
}
