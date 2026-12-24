/** A short, local preview tone. Create the audio context only on a user gesture. */
export function createTurnPing() {
  let context: AudioContext | undefined;
  let active: OscillatorNode | undefined;

  function stop() {
    active?.disconnect();
    active = undefined;
  }

  async function play() {
    stop();
    const audio = context ??= new AudioContext();
    const tone = audio.createOscillator();
    active = tone;
    if (audio.state !== 'running') await audio.resume();
    if (active !== tone) return;

    const gain = audio.createGain();
    const now = audio.currentTime;
    tone.frequency.setValueAtTime(660, now);
    tone.frequency.setValueAtTime(880, now + .09);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(.09, now + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, now + .38);
    tone.connect(gain).connect(audio.destination);
    tone.onended = () => {
      if (active === tone) active = undefined;
    };
    tone.start(now);
    tone.stop(now + .4);
  }

  return {
    play,
    stop,
    destroy() {
      stop();
      if (context) void context.close();
    }
  };
}
