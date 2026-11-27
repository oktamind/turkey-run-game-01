// All sound is synthesised with WebAudio — no audio files, no network.
// A gobble is three quick descending blips; a jump is a rising sweep;
// a hit is a low thud; a pickup is a bright chirp; escaping is a fanfare.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function tone(freqStart, freqEnd, seconds, type, gainValue, delay = 0) {
    const audio = ensure();
    if (!audio || muted) return;
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + seconds);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain).connect(audio.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    jump() { tone(280, 620, 0.16, 'sine', 0.16); },
    hide() { tone(320, 140, 0.18, 'triangle', 0.07); tone(240, 110, 0.2, 'triangle', 0.06, 0.09); },
    slide() { tone(420, 180, 0.14, 'triangle', 0.1); },
    dash() { tone(500, 980, 0.18, 'sawtooth', 0.08); },
    corn() { tone(880, 1320, 0.09, 'sine', 0.14); },
    golden() { tone(660, 990, 0.1, 'sine', 0.14); tone(990, 1480, 0.12, 'sine', 0.12, 0.08); },
    hit() { tone(160, 55, 0.28, 'square', 0.2); tone(90, 40, 0.3, 'sine', 0.22); },
    spotted() { tone(220, 440, 0.12, 'square', 0.12); tone(220, 440, 0.12, 'square', 0.12, 0.14); },
    gobble() {
      tone(320, 180, 0.09, 'sawtooth', 0.1);
      tone(280, 150, 0.09, 'sawtooth', 0.1, 0.1);
      tone(240, 120, 0.12, 'sawtooth', 0.1, 0.2);
    },
    escape() {
      [523, 659, 784, 1047].forEach((freq, index) => tone(freq, freq, 0.22, 'triangle', 0.16, index * 0.13));
    },
    caught() {
      [392, 330, 262, 196].forEach((freq, index) => tone(freq, freq * 0.9, 0.24, 'triangle', 0.14, index * 0.15));
    },
  };
}
