/**
 * Puts a small room behind alphaTab's dry synth. alphaTab connects straight to the
 * speakers and has no effects hook, so its context is given a different "speaker".
 */
export function addReverb(context: AudioContext): void {
  const speakers = context.destination;
  const input = context.createGain();
  const wet = context.createGain();
  const room = context.createConvolver();
  room.buffer = impulse(context, 2.4);
  wet.gain.value = 0.32;
  input.connect(speakers);
  input.connect(room).connect(wet).connect(speakers);
  Object.defineProperty(context, 'destination', { value: input, configurable: true });
}

/** Decaying noise that darkens as it fades, like a real room. */
function impulse(context: AudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let smooth = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      smooth += (Math.random() * 2 - 1 - smooth) * (0.6 - 0.5 * t);
      data[i] = smooth * (1 - t) ** 3.2;
    }
  }
  return buffer;
}
