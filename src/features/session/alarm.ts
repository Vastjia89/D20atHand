let context: AudioContext | null = null;

/** Tre rintocchi creati dal browser, senza file audio. */
export function playAlarm() {
  if (typeof AudioContext === "undefined") return;
  context ??= new AudioContext();
  const ctx = context;
  void ctx.resume();
  for (let i = 0; i < 3; i++) {
    const start = ctx.currentTime + i * 0.55;
    [660, 1320].forEach((frequency, n) => {
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(n ? 0.12 : 0.35, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);
      const wave = ctx.createOscillator();
      wave.frequency.value = frequency;
      wave.connect(gain).connect(ctx.destination);
      wave.start(start);
      wave.stop(start + 0.9);
    });
  }
}
