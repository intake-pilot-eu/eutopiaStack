/**
 * Sound of the guided tour. Plays the recorded voice when there is one. Without it, or when it fails to
 * load, soft synthesized tones carry the tour and the captions carry the words.
 */

const BARS = 14;
const VOLUME = 0.9;
/** Low chord under the captions, in hertz. */
const PAD = [110, 164.81, 220.6, 277.18];
/** One rising note for each stage. */
const NOTES = [440, 554.37, 659.25, 880];

export type BriefingAudio = ReturnType<typeof createBriefingAudio>;

/** Call this inside a click, because browsers only allow sound after one. */
export function createBriefingAudio(file: string | null, muted: boolean) {
  const context = typeof AudioContext === "undefined" ? null : new AudioContext();
  const output = context?.createGain();
  const analyser = context?.createAnalyser();
  if (context && output && analyser) {
    output.gain.value = muted ? 0 : VOLUME;
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.75;
    output.connect(analyser).connect(context.destination);
    void context.resume();
  }
  const spectrum = new Uint8Array(analyser?.frequencyBinCount ?? 0);
  let voice: HTMLAudioElement | null = null;
  let pad: GainNode | null = null;
  let closed = false;

  function tone(frequency: number, delay: number, length: number, volume: number) {
    if (!context || !output) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(gain).connect(output);
    oscillator.start(start);
    oscillator.stop(start + length);
  }

  function startPad() {
    if (!context || !output || pad || closed) return;
    const filter = context.createBiquadFilter();
    filter.frequency.value = 480;
    const sweep = context.createOscillator();
    const depth = context.createGain();
    sweep.frequency.value = 0.12;
    depth.gain.value = 260;
    sweep.connect(depth).connect(filter.frequency);
    sweep.start();
    pad = context.createGain();
    pad.gain.setValueAtTime(0, context.currentTime);
    pad.gain.linearRampToValueAtTime(0.16, context.currentTime + 2.5);
    filter.connect(pad).connect(output);
    PAD.forEach((frequency, i) => {
      const oscillator = context.createOscillator();
      const level = context.createGain();
      oscillator.type = i % 2 ? "sine" : "triangle";
      oscillator.frequency.value = frequency;
      level.gain.value = 0.3;
      oscillator.connect(level).connect(filter);
      oscillator.start();
    });
  }

  const giveUpVoice = () => {
    voice = null;
    startPad();
  };

  if (file && context && output) {
    voice = new Audio(file);
    voice.addEventListener("error", giveUpVoice);
    context.createMediaElementSource(voice).connect(output);
    voice.play().catch(giveUpVoice);
  } else startPad();

  return {
    /** Position and length of the recording in seconds. Null while the tour has to keep its own time. */
    voiceTime() {
      if (!voice) return null;
      return { seconds: voice.currentTime, length: Number.isFinite(voice.duration) ? voice.duration : 0, ended: voice.ended };
    },
    setMuted(value: boolean) {
      if (context && output) output.gain.setTargetAtTime(value ? 0 : VOLUME, context.currentTime, 0.05);
    },
    /** A soft signal when a stage begins. The recording needs none. */
    cue(stage: number) {
      if (voice) return;
      tone(NOTES[stage], 0, 1.4, 0.1);
      tone(NOTES[stage] * 1.5, 0.09, 1.1, 0.05);
    },
    chime() {
      [659.25, 880, 1318.5].forEach((frequency, i) => tone(frequency, i * 0.12, 1.6, 0.12));
    },
    /** Loudness per bar of the waveform, from 0 to 1. */
    levels() {
      if (!analyser) return Array<number>(BARS).fill(0);
      analyser.getByteFrequencyData(spectrum);
      return Array.from({ length: BARS }, (_, i) => spectrum[Math.floor(2 + (i / BARS) ** 1.5 * 44)] / 255);
    },
    /** Holds the sound while the page is in the background. */
    hold(value: boolean) {
      if (value) voice?.pause();
      else void voice?.play().catch(giveUpVoice);
      void (value ? context?.suspend() : context?.resume());
    },
    /** Fades out. The chime still gets time to ring. */
    close(delay = 0) {
      if (closed) return;
      closed = true;
      voice?.pause();
      if (context && pad) pad.gain.setTargetAtTime(0, context.currentTime, 0.25);
      if (context && output && !delay) output.gain.setTargetAtTime(0, context.currentTime, 0.08);
      setTimeout(() => void context?.close(), delay || 500);
    },
  };
}
