/** Suono dei dadi creato dal browser: nessun file audio, quindi nessuna licenza da gestire. */
export type Hit = { at: number; strength: number };

let context: AudioContext | null = null;
let noise: AudioBuffer | null = null;

function getContext(): AudioContext | null {
  if (typeof AudioContext === "undefined") return null;
  context ??= new AudioContext();
  return context;
}

/** Breve melodia: sale per un critico, scende per un fallimento automatico. */
export function playOutcome(tone: "critical" | "failure"): () => void {
  const ctx = getContext();
  if (!ctx) return () => {};
  void ctx.resume();
  const master = ctx.createGain();
  master.gain.value = 0.22;
  master.connect(ctx.destination);
  const notes = tone === "critical" ? [523, 659, 784, 1047] : [196, 156, 104];
  const step = tone === "critical" ? 0.09 : 0.2;
  notes.forEach((frequency, i) => {
    const start = ctx.currentTime + i * step;
    const length = i === notes.length - 1 ? 0.9 : 0.35;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(1, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    const wave = ctx.createOscillator();
    wave.type = "triangle";
    wave.frequency.value = frequency;
    wave.connect(gain).connect(master);
    wave.start(start);
    wave.stop(start + length);
  });
  return () => master.disconnect();
}

/** Programma i colpi (secondi da adesso) e restituisce la funzione che li interrompe. */
export function playHits(hits: Hit[]): () => void {
  const ctx = getContext();
  if (!ctx || !hits.length) return () => {};
  void ctx.resume();

  if (!noise) {
    noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.12), ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  const master = ctx.createGain();
  master.gain.value = 0.8;
  // Evita la distorsione quando cadono molti dadi insieme.
  const limiter = ctx.createDynamicsCompressor();
  master.connect(limiter).connect(ctx.destination);

  for (const { at, strength } of hits) {
    const start = ctx.currentTime + at;
    const envelope = (peak: number, length: number) => {
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(peak * strength, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      gain.connect(master);
      return gain;
    };
    // Lo scatto secco del dado...
    const click = ctx.createBufferSource();
    click.buffer = noise;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 1900 + Math.random() * 1600;
    band.Q.value = 2.5;
    click.connect(band).connect(envelope(1.1, 0.06));
    click.start(start);
    click.stop(start + 0.1);
    // ...e il colpo sordo del legno.
    const thud = ctx.createOscillator();
    thud.frequency.setValueAtTime(170 + Math.random() * 50, start);
    thud.frequency.exponentialRampToValueAtTime(75, start + 0.09);
    thud.connect(envelope(0.55, 0.11));
    thud.start(start);
    thud.stop(start + 0.13);
  }
  return () => master.disconnect();
}
