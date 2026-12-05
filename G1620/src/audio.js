const MASTER_VOLUME = 0.22;
const AMBIENT_VOLUME = 0.035;

const EFFECTS = Object.freeze({
  start: Object.freeze([
    Object.freeze({ frequency: 440, duration: 0.14, volume: 0.12 }),
  ]),
  menuHover: Object.freeze([
    Object.freeze({ frequency: 660, duration: 0.06, volume: 0.045 }),
  ]),
  toggle: Object.freeze([
    Object.freeze({ frequency: 740, duration: 0.09, volume: 0.07 }),
  ]),
  trace: Object.freeze([
    Object.freeze({ frequency: 620, duration: 0.09, volume: 0.12 }),
  ]),
  node: Object.freeze([
    Object.freeze({ frequency: 523, duration: 0.16, volume: 0.15 }),
    Object.freeze({ frequency: 784, offset: 0.09, duration: 0.2, volume: 0.12 }),
  ]),
  complete: Object.freeze([
    Object.freeze({ frequency: 392, duration: 0.23, volume: 0.16 }),
    Object.freeze({ frequency: 523, offset: 0.13, duration: 0.23, volume: 0.16 }),
    Object.freeze({ frequency: 784, offset: 0.26, duration: 0.34, volume: 0.14 }),
  ]),
  gameComplete: Object.freeze([
    Object.freeze({ frequency: 523, duration: 0.28, volume: 0.14 }),
    Object.freeze({ frequency: 659, offset: 0.12, duration: 0.3, volume: 0.14 }),
    Object.freeze({ frequency: 784, offset: 0.24, duration: 0.34, volume: 0.15 }),
    Object.freeze({ frequency: 1046, offset: 0.42, duration: 0.52, volume: 0.15 }),
  ]),
  fail: Object.freeze([
    Object.freeze({ frequency: 220, duration: 0.25, volume: 0.16 }),
    Object.freeze({ frequency: 146, offset: 0.18, duration: 0.4, volume: 0.14 }),
  ]),
  restart: Object.freeze([
    Object.freeze({ frequency: 440, duration: 0.12, volume: 0.12 }),
  ]),
  pause: Object.freeze([
    Object.freeze({ frequency: 330, duration: 0.12, volume: 0.1 }),
  ]),
  resume: Object.freeze([
    Object.freeze({ frequency: 494, duration: 0.14, volume: 0.11 }),
  ]),
});

export function createAudioManager(initiallyEnabled = true) {
  let context = null;
  let masterGain = null;
  let ambientGain = null;
  let enabled = Boolean(initiallyEnabled);
  let paused = false;
  let availabilityWarningShown = false;

  function getContextConstructor() {
    return window.AudioContext || window.webkitAudioContext || null;
  }

  function updateMix() {
    if (!context || !masterGain || !ambientGain) {
      return;
    }

    const now = context.currentTime;
    masterGain.gain.setTargetAtTime(
      enabled ? MASTER_VOLUME : 0,
      now,
      0.06,
    );
    ambientGain.gain.setTargetAtTime(
      enabled && !paused ? AMBIENT_VOLUME : 0,
      now,
      0.2,
    );
  }

  function initialize() {
    if (context) {
      return true;
    }

    const AudioContextConstructor = getContextConstructor();
    if (!AudioContextConstructor) {
      if (!availabilityWarningShown) {
        console.warn("Web Audio is unavailable; G1620 will remain silent.");
        availabilityWarningShown = true;
      }
      return false;
    }

    try {
      context = new AudioContextConstructor();
      masterGain = context.createGain();
      ambientGain = context.createGain();
      masterGain.gain.value = enabled ? MASTER_VOLUME : 0;
      ambientGain.gain.value = enabled && !paused ? AMBIENT_VOLUME : 0;
      masterGain.connect(context.destination);
      ambientGain.connect(masterGain);

      const sampleCount = Math.floor(context.sampleRate * 1.5);
      const noiseBuffer = context.createBuffer(
        1,
        sampleCount,
        context.sampleRate,
      );
      const samples = noiseBuffer.getChannelData(0);
      for (let index = 0; index < samples.length; index += 1) {
        samples[index] = Math.random() * 2 - 1;
      }

      const noise = context.createBufferSource();
      const lowPass = context.createBiquadFilter();
      noise.buffer = noiseBuffer;
      noise.loop = true;
      lowPass.type = "lowpass";
      lowPass.frequency.value = 230;
      lowPass.Q.value = 0.7;
      noise.connect(lowPass);
      lowPass.connect(ambientGain);
      noise.start();
      return true;
    } catch (error) {
      context = null;
      masterGain = null;
      ambientGain = null;
      console.error("G1620 audio could not be initialized.", error);
      return false;
    }
  }

  async function unlock() {
    if (!initialize()) {
      return false;
    }

    if (context.state === "suspended") {
      try {
        await context.resume();
      } catch (error) {
        console.error("G1620 audio could not be resumed.", error);
        return false;
      }
    }

    updateMix();
    return true;
  }

  function setEnabled(value) {
    enabled = Boolean(value);
    updateMix();
    if (enabled && context && context.state === "suspended") {
      void unlock();
    }
    return enabled;
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  function setPaused(value) {
    paused = Boolean(value);
    updateMix();
  }

  function playEffect(name) {
    const notes = EFFECTS[name];
    if (
      !notes ||
      !enabled ||
      !context ||
      context.state !== "running" ||
      !masterGain
    ) {
      return;
    }

    const baseTime = context.currentTime;
    for (const note of notes) {
      const startTime = baseTime + (note.offset || 0);
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = "triangle";
      oscillator.frequency.setValueAtTime(note.frequency, startTime);
      envelope.gain.setValueAtTime(0.0001, startTime);
      envelope.gain.exponentialRampToValueAtTime(
        note.volume,
        startTime + 0.015,
      );
      envelope.gain.exponentialRampToValueAtTime(
        0.0001,
        startTime + note.duration,
      );
      oscillator.connect(envelope);
      envelope.connect(masterGain);
      oscillator.start(startTime);
      oscillator.stop(startTime + note.duration + 0.02);
    }
  }

  return Object.freeze({
    unlock,
    setEnabled,
    toggle,
    setPaused,
    playEffect,
    isEnabled: () => enabled,
  });
}
