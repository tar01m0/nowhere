import { impact } from './audio.js';

export function ringPhone({ level = 1, pan = 0 } = {}) {
  for (const delay of [0, .21]) {
    impact({ delay, volume: .28 * level, pan, duration: .135, frequency: 1500, resonance: 1.8, tone: 810 });
    impact({ delay: delay + .028, volume: .16 * level, pan, duration: .105, frequency: 2050, tone: 1330 });
  }
}

export function connectCall() {
  impact({ volume: .27, duration: .095, frequency: 1240, tone: 330 });
  impact({ delay: .22, volume: .22, duration: .34, frequency: 530, tone: 570 });
  impact({ delay: .59, volume: .28, duration: .65, frequency: 1620, resonance: 1.7, tone: 239 });
}
