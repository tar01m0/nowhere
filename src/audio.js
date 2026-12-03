let audio,bus,noise;function initAudio(){if(audio){audio.resume();return}audio=new AudioContext();bus=audio.createGain();bus.gain.value=.25;bus.connect(audio.destination);noise=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);let a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;let o=audio.createOscillator(),g=audio.createGain();o.frequency.value=60;g.gain.value=.025;o.connect(g).connect(bus);o.start();let o2=audio.createOscillator();o2.frequency.value=120;o2.connect(g);o2.start()}function sound(vol,decay,freq){if(!audio)return;let s=audio.createBufferSource();s.buffer=noise;let f=audio.createBiquadFilter();f.type='lowpass';f.frequency.value=freq;let g=audio.createGain();g.gain.setValueAtTime(vol,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+decay);s.connect(f).connect(g).connect(bus);s.start();s.stop(audio.currentTime+decay+.02)}
export { initAudio,sound };
function impact({ delay = 0, volume, duration, filter = 'bandpass', frequency, resonance = .7, tone, pan = 0 }) {
  if (!audio) return;
  const at = audio.currentTime + delay;
  const source = audio.createBufferSource();
  source.buffer = noise;
  const color = audio.createBiquadFilter();
  color.type = filter;
  color.frequency.value = frequency;
  color.Q.value = resonance;
  const envelope = audio.createGain();
  envelope.gain.setValueAtTime(.001, at);
  envelope.gain.exponentialRampToValueAtTime(volume, at + .003);
  envelope.gain.exponentialRampToValueAtTime(.001, at + duration);
  const position = audio.createStereoPanner();
  position.pan.value = pan;
  source.connect(color).connect(envelope).connect(position).connect(bus);
  source.start(at, Math.random() * .35);
  source.stop(at + duration + .008);
  if (tone) {
    const ring = audio.createOscillator();
    ring.frequency.setValueAtTime(tone, at);
    ring.frequency.exponentialRampToValueAtTime(tone * .72, at + duration);
    const ringGain = audio.createGain();
    ringGain.gain.setValueAtTime(.001, at);
    ringGain.gain.exponentialRampToValueAtTime(volume * .32, at + .003);
    ringGain.gain.exponentialRampToValueAtTime(.001, at + duration);
    ring.connect(ringGain).connect(position);
    ring.start(at);
    ring.stop(at + duration + .008);
  }
}
export { impact };

let roomAudio;
export function setRoomTone(area) {
  if (!audio) return;
  if (!roomAudio) {
    roomAudio = { previous: '' };
    const controls = [['fan', 53, 'triangle'], ['tube', 118, 'sine']];
    for (const [name, frequency, type] of controls) {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.value = 0;
      oscillator.connect(gain).connect(bus);
      oscillator.start();
      roomAudio[name] = gain;
    }
  }
  if (area === roomAudio.previous) return;
  roomAudio.previous = area;
  const now = audio.currentTime;
  roomAudio.fan.gain.setTargetAtTime(area === 'service' ? .11 : .022, now, .27);
  roomAudio.tube.gain.setTargetAtTime(area === 'exchange' ? .052 : area === 'hall' ? .032 : .019, now, .25);
}
