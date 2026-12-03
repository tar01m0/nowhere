import { initAudio, sound } from '../audio.js';
import { mechanismSound, shotSound } from '../combat-audio.js';

export { initAudio };

export function playCue(name, frequencyScale = 1) {
  if (name === 'shot') {
    shotSound();
  } else if (name === 'hurt') {
    sound(.39, .19, 190);
  } else if (name === 'heart') {
    sound(.24, .12, 98 * frequencyScale);
    setTimeout(() => sound(.17, .09, 79 * frequencyScale), 125);
  } else {
    mechanismSound(name);
  }
}
