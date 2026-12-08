// Derby Day — screenshot presets (?shot=start|play|goal|end&seed=N).
// Each preset fast-forwards the deterministic simulation to a fixed,
// photogenic state so the screenshots are real renders of the real game.
import { createMatch, startMatch, step } from './world.js';

export function shotMatch(kind, seed) {
  const m = createMatch(seed);
  if (kind === 'start') return m; // title over the lined-up teams

  startMatch(m);
  const tick = (seconds) => {
    const steps = Math.round(seconds * 60);
    for (let i = 0; i < steps; i++) step(m, 1 / 60);
  };

  if (kind === 'play') {
    tick(26); // mid-match, ball in play, scoreboard alive
    if (m.phase !== 'play') tick(4);
    return m;
  }
  if (kind === 'goal') {
    // Play until a goal celebration is on screen (bounded search).
    for (let s = 0; s < 85 && m.phase !== 'goal'; s++) tick(1);
    tick(0.35); // banner + confetti mid-flight
    return m;
  }
  if (kind === 'end') {
    tick(130); // past the 90-second clock plus goal pauses: full time
    return m;
  }
  return m;
}
