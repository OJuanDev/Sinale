type Note = {
  midi: number;
  offset: number;
  length: number;
  strength: number;
  voice?: "bass";
};

export const effects = {
  correct: [
    { midi: 72, offset: 0, length: 0.19, strength: 0.82 },
    { midi: 60, offset: 0, length: 0.25, strength: 0.48, voice: "bass" },
    { midi: 79, offset: 0.105, length: 0.34, strength: 0.95 },
    { midi: 76, offset: 0.105, length: 0.32, strength: 0.38 },
  ],
  retry: [
    { midi: 65, offset: 0, length: 0.23, strength: 0.78 },
    { midi: 61, offset: 0.095, length: 0.32, strength: 0.91 },
    { midi: 49, offset: 0.095, length: 0.32, strength: 0.68, voice: "bass" },
  ],
  finish: [
    { midi: 67, offset: 0, length: 0.20, strength: 0.70 },
    { midi: 72, offset: 0.08, length: 0.22, strength: 0.75 },
    { midi: 76, offset: 0.16, length: 0.23, strength: 0.78 },
    { midi: 84, offset: 0.26, length: 0.51, strength: 0.82 },
    { midi: 79, offset: 0.26, length: 0.47, strength: 0.55 },
    { midi: 76, offset: 0.26, length: 0.47, strength: 0.47 },
    { midi: 48, offset: 0, length: 0.27, strength: 0.65, voice: "bass" },
    { midi: 48, offset: 0.26, length: 0.49, strength: 0.70, voice: "bass" },
  ],
} as const satisfies Record<string, readonly Note[]>;

export type Effect = keyof typeof effects;

export function playEffect(audio: AudioContext, destination: AudioNode, effect: Effect) {
  const start = audio.currentTime + 0.012;
  for (const note of effects[effect] as readonly Note[]) {
    const time = start + note.offset;
    const frequency = 440 * 2 ** ((note.midi - 69) / 12);
    const bass = note.voice === "bass";
    const layers = bass
      ? [{ scale: 1, level: 0.42, decay: 1, wave: "triangle" }]
      : [{ scale: 1, level: 0.34, decay: 1, wave: "triangle" },
        { scale: 2, level: 0.13, decay: 0.58, wave: "sine" },
        { scale: 3.01, level: 0.07, decay: 0.29, wave: "sine" }] as const;

    for (const { scale, level, decay, wave } of layers) {
      const tone = audio.createOscillator();
      const envelope = audio.createGain();
      const duration = note.length * decay;
      const peak = level * note.strength;
      tone.type = wave as OscillatorType;
      tone.frequency.value = frequency * scale;
      envelope.gain.setValueAtTime(0.0001, time);
      envelope.gain.exponentialRampToValueAtTime(peak, time + 0.008);
      envelope.gain.exponentialRampToValueAtTime(peak * 0.31, time + duration * 0.32);
      envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
      tone.connect(envelope).connect(destination);
      tone.onended = () => { tone.disconnect(); envelope.disconnect(); };
      tone.start(time);
      tone.stop(time + duration + 0.004);
    }
  }
}
