// Derby Day — entry point. Wires the simulation, renderer and input,
// letterboxes the 1280x720 stage, and handles ?shot= screenshot presets.
import { W, H } from './config.js';
import { createMatch, startMatch, step } from './world.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { shotMatch } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) || 7;
const shot = params.get('shot');

let match = shot ? shotMatch(shot, seed) : createMatch(seed);
let last = performance.now();
let announced = '';

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
}
addEventListener('resize', resize);
resize();

attachInput(canvas, {
  primary() {
    if (match.phase === 'title' || match.phase === 'fulltime') startMatch(match);
    else match.paused = !match.paused;
  },
  pause() { if (match.phase === 'play') match.paused = !match.paused; },
  speed() { match.speed = match.speed >= 4 ? 1 : match.speed * 2; },
  restart() { match = createMatch(seed + Math.floor(Math.random() * 100000)); startMatch(match); },
});

function frame(nowMs) {
  const now = nowMs / 1000;
  let dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  if (!shot) step(match, dt); // screenshot presets hold their fixed state

  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#07130d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  draw(ctx, match, shot ? 12.5 : now);

  if (match.commentary !== announced) {
    announced = match.commentary;
    status.textContent = `${match.commentary} Score ${match.score[0]} to ${match.score[1]}.`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hook: lets the screenshot script read the live match state.
window.__derby = () => ({
  phase: match.phase, score: [...match.score], clock: match.clock,
  shots: [...match.shots], commentary: match.commentary,
});
