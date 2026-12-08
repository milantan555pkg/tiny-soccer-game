// Derby Day — input. The match is AI v AI, so the human is the crowd:
// start/pause, speed and restart, by keyboard, click or tap.
export function attachInput(canvas, handlers) {
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); handlers.primary(); }
    else if (e.code === 'KeyF') handlers.speed();
    else if (e.code === 'KeyR') handlers.restart();
    else if (e.code === 'KeyP' || e.code === 'Escape') handlers.pause();
  });
  canvas.addEventListener('pointerdown', () => handlers.primary());
}
