// All sound is synthesised with WebAudio: no audio files, no network. A tiny square-wave
// synth with a per-note envelope; the gobble is three quick descending blips, the way a
// turkey answers when it is startled.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const AC = window.AudioContext ?? window.webkitAudioContext;
        context = new AC();
      } catch {
        context = null;
      }
    }
    if (context !== null && context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, start, length, type, gain) {
    const ac = ensure();
    if (ac === null || muted) return;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(0, ac.currentTime + start);
    amp.gain.linearRampToValueAtTime(gain, ac.currentTime + start + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + start + length);
    osc.connect(amp).connect(ac.destination);
    osc.start(ac.currentTime + start);
    osc.stop(ac.currentTime + start + length + 0.05);
  }

  return {
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      tone(320, 0, 0.12, 'square', 0.05);
      tone(480, 0.05, 0.1, 'square', 0.04);
    },
    corn() {
      tone(660, 0, 0.08, 'sine', 0.06);
      tone(990, 0.07, 0.1, 'sine', 0.05);
    },
    feather() {
      tone(523, 0, 0.09, 'sine', 0.06);
      tone(659, 0.08, 0.09, 'sine', 0.06);
      tone(784, 0.16, 0.14, 'sine', 0.06);
    },
    hit() {
      tone(160, 0, 0.18, 'sawtooth', 0.09);
      tone(90, 0.05, 0.2, 'sawtooth', 0.08);
    },
    gobble() {
      // Three startled gobbles: the farmer is close.
      for (let i = 0; i < 3; i += 1) {
        tone(420 - i * 60, i * 0.11, 0.09, 'square', 0.06);
        tone(300 - i * 40, i * 0.11 + 0.05, 0.06, 'square', 0.05);
      }
    },
    caught() {
      tone(392, 0, 0.16, 'sawtooth', 0.08);
      tone(311, 0.16, 0.16, 'sawtooth', 0.08);
      tone(233, 0.32, 0.34, 'sawtooth', 0.08);
    },
    escaped() {
      const notes = [523, 659, 784, 1047];
      for (let i = 0; i < notes.length; i += 1) tone(notes[i], i * 0.12, 0.16, 'sine', 0.07);
    },
  };
}
