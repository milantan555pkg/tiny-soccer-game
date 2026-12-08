// Derby Day — drawing. A floodlit tiny stadium: striped pitch, crowd
// stands, two kits you can tell apart at a glance, scoreboard, clock,
// commentary ticker and celebration confetti. Canvas 2D only, no assets.
import { W, H, PITCH, GOAL_HALF, GOAL_DEPTH, TEAMS, MATCH_SECONDS } from './config.js';
import { clockLabel } from './world.js';
import { clamp } from './random.js';

const CX = PITCH.x + PITCH.w / 2;
const CY = PITCH.y + PITCH.h / 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function draw(ctx, m, now) {
  drawStadium(ctx, now);
  drawPitch(ctx);
  drawGoals(ctx);
  // Players sorted by y so nearer ones overlap correctly.
  const sorted = [...m.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, m, p, now);
  drawBall(ctx, m);
  drawConfetti(ctx, m);
  drawHud(ctx, m);
  if (m.phase === 'title') drawTitle(ctx, m, now);
  if (m.phase === 'goal') drawGoalBanner(ctx, m);
  if (m.phase === 'fulltime') drawFullTime(ctx, m);
  if (m.paused && m.phase === 'play') drawPaused(ctx);
}

function drawStadium(ctx, now) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0a1f33'); g.addColorStop(0.55, '#0d2b1e'); g.addColorStop(1, '#07130d');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Floodlight glows.
  for (const fx of [70, W - 70]) {
    const rg = ctx.createRadialGradient(fx, 26, 4, fx, 26, 340);
    rg.addColorStop(0, 'rgba(255,250,210,0.5)'); rg.addColorStop(1, 'rgba(255,250,210,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, 420);
    ctx.fillStyle = '#39424e'; ctx.fillRect(fx - 3, 30, 6, 92);
    ctx.fillStyle = '#fff8d6';
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      ctx.beginPath(); ctx.arc(fx - 14 + i * 14, 18 + j * 13, 5, 0, 6.29); ctx.fill();
    }
  }
  // Crowd: dotted stands above and below the pitch, gently bobbing.
  const cols = ['#e8e3d8', '#c94f5e', '#4f7fc9', '#e3b34d', '#7a9e7e', '#d8d8e8'];
  for (let row = 0; row < 4; row++) {
    for (let x = 26; x < W - 20; x += 17) {
      const bob = Math.sin(now * 2.4 + x * 0.11 + row * 1.7) * 1.6;
      ctx.fillStyle = cols[(x * 7 + row * 13) % cols.length];
      ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.arc(x + (row % 2) * 8, 96 + row * 13 + bob, 4.6, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(x + (row % 2) * 8, H - 44 + row * 11 + bob, 4.2, 0, 6.29); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // Advertising hoardings.
  ctx.font = '700 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  const ads = ['DERBY DAY', 'TINY SOCCER', 'CRI v AZU', '90 SECONDS', 'DERBY DAY', 'TINY SOCCER'];
  ads.forEach((ad, i) => {
    const x = 92 + i * 186;
    ctx.fillStyle = i % 2 ? '#123a6b' : '#6b1220';
    rr(ctx, x, PITCH.y - 26, 172, 21, 4); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillText(ad, x + 86, PITCH.y - 11);
  });
}

function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  // Mowing stripes.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? '#2e8b47' : '#35a153';
    ctx.fillRect(x + (w / stripes) * i, y, w / stripes + 1, h);
  }
  // Worn centre and boxes.
  const wear = ctx.createRadialGradient(CX, CY, 10, CX, CY, 190);
  wear.addColorStop(0, 'rgba(220,210,150,0.20)'); wear.addColorStop(1, 'rgba(220,210,150,0)');
  ctx.fillStyle = wear; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(CX, y); ctx.lineTo(CX, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(CX, CY, 74, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(CX, CY, 4, 0, 6.29); ctx.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const d = side === 0 ? 1 : -1;
    ctx.strokeRect(side === 0 ? gx : gx - 150, CY - 150, 150, 300); // penalty box
    ctx.strokeRect(side === 0 ? gx : gx - 62, CY - 82, 62, 164);   // six-yard box
    ctx.beginPath(); ctx.arc(gx + d * 104, CY, 4, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(gx + d * 150, CY, 56, side === 0 ? -0.93 : Math.PI - 0.93, side === 0 ? 0.93 : Math.PI + 0.93); ctx.stroke();
    // Corner arcs (quarter circles inside the pitch).
    for (const cy of [y, y + h]) {
      const a0 = side === 0 ? (cy === y ? 0 : -Math.PI / 2) : (cy === y ? Math.PI / 2 : Math.PI);
      ctx.beginPath(); ctx.arc(gx, cy, 16, a0, a0 + Math.PI / 2); ctx.stroke();
    }
  }
}

function drawGoals(ctx) {
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const d = side === 0 ? -1 : 1;
    const x0 = side === 0 ? gx - GOAL_DEPTH : gx;
    // Net.
    ctx.fillStyle = 'rgba(240,248,255,0.28)';
    ctx.fillRect(x0, CY - GOAL_HALF, GOAL_DEPTH, GOAL_HALF * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(x0 + (GOAL_DEPTH / 4) * i, CY - GOAL_HALF);
      ctx.lineTo(x0 + (GOAL_DEPTH / 4) * i, CY + GOAL_HALF); ctx.stroke();
    }
    for (let i = 1; i < 8; i++) {
      const yy = CY - GOAL_HALF + (GOAL_HALF * 2 / 8) * i;
      ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 + GOAL_DEPTH, yy); ctx.stroke();
    }
    // Posts.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(gx - 3, CY - GOAL_HALF - 4, 6, 8);
    ctx.fillRect(gx - 3, CY + GOAL_HALF - 4, 6, 8);
    ctx.fillRect(gx + d * GOAL_DEPTH - 2, CY - GOAL_HALF - 3, 4, GOAL_HALF * 2 + 6);
  }
}

function drawPlayer(ctx, m, p, now) {
  const team = TEAMS[p.team];
  const run = Math.hypot(p.vx, p.vy);
  const bob = run > 20 ? Math.abs(Math.sin(now * 13 + p.num * 2.1)) * 3.2 : Math.sin(now * 2 + p.num) * 0.8;
  const jump = p.celebrate > 0 ? Math.abs(Math.sin(now * 9 + p.num)) * 13 : 0;
  const x = p.x, y = p.y - bob - jump;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 17, 15, 5, 0, 0, 6.29); ctx.fill();
  // Owner ring.
  if (m.ball.owner === p) {
    ctx.strokeStyle = 'rgba(255,217,77,0.95)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 17, 21, 8, 0, 0, 6.29); ctx.stroke();
  }
  const legSwing = run > 20 ? Math.sin(now * 13 + p.num * 2.1) * 8 : 0;
  // Legs + socks + boots.
  for (const s of [-1, 1]) {
    ctx.strokeStyle = p.skin; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + s * 5, y + 8);
    ctx.lineTo(x + s * 6 + legSwing * s * p.face, y + 17); ctx.stroke();
    ctx.strokeStyle = team.socks;
    ctx.beginPath(); ctx.moveTo(x + s * 6 + legSwing * s * p.face * 0.7, y + 14);
    ctx.lineTo(x + s * 6 + legSwing * s * p.face, y + 18); ctx.stroke();
  }
  // Shorts.
  ctx.fillStyle = team.shorts;
  rr(ctx, x - 10, y + 1, 20, 10, 3); ctx.fill();
  // Arms.
  ctx.strokeStyle = p.skin; ctx.lineWidth = 5.5;
  for (const s of [-1, 1]) {
    const raise = p.celebrate > 0 ? -17 : 7 - legSwing * s * 0.5;
    ctx.beginPath(); ctx.moveTo(x + s * 10, y - 9);
    ctx.lineTo(x + s * 16, y + raise); ctx.stroke();
  }
  // Shirt with a darker sash and the number.
  ctx.fillStyle = team.shirt;
  rr(ctx, x - 11, y - 14, 22, 17, 5); ctx.fill();
  ctx.fillStyle = team.shirtDark;
  ctx.fillRect(x - 11, y - 3, 22, 4);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 10px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(String(p.num), x, y - 5);
  // Head + hair.
  ctx.fillStyle = p.skin;
  ctx.beginPath(); ctx.arc(x, y - 21, 8.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = p.hair;
  ctx.beginPath(); ctx.arc(x, y - 24, 8.5, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  ctx.fillRect(x - 8.5, y - 25, 17, 3.4);
  // Eyes look the way they run.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath(); ctx.arc(x + p.face * 3.4, y - 20, 1.3, 0, 6.29); ctx.fill();
}

function drawBall(ctx, m) {
  const b = m.ball;
  const lift = b.spin * 7;
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 9, 9 - lift * 0.25, 3.6, 0, 0, 6.29); ctx.fill();
  // Motion trail on shots.
  const spd = Math.hypot(b.vx, b.vy);
  if (!b.owner && spd > 260) {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(b.x - b.vx * 0.055, b.y - lift - b.vy * 0.055);
    ctx.lineTo(b.x, b.y - lift); ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(b.x, b.y - lift, 9, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#222'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#222';
  const a = m.clock * 6;
  for (let i = 0; i < 5; i++) {
    const t = a + (i / 5) * 6.29;
    ctx.beginPath();
    ctx.arc(b.x + Math.cos(t) * 5.2, b.y - lift + Math.sin(t) * 5.2, 2.1, 0, 6.29);
    ctx.fill();
  }
  ctx.beginPath(); ctx.arc(b.x, b.y - lift, 2.6, 0, 6.29); ctx.fill();
}

function drawConfetti(ctx, m) {
  for (const c of m.confetti) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    ctx.globalAlpha = clamp(c.life, 0, 1);
    ctx.fillStyle = c.c; ctx.fillRect(-4, -2.4, 8, 4.8);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, m) {
  // Scoreboard.
  const bw = 620, bx = CX - bw / 2, by = 10;
  ctx.fillStyle = 'rgba(6,18,28,0.88)';
  rr(ctx, bx, by, bw, 86, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.textAlign = 'center';
  TEAMS.forEach((team, i) => {
    const tx = CX + (i === 0 ? -196 : 196);
    ctx.fillStyle = team.shirt;
    rr(ctx, i === 0 ? tx - 98 : tx + 68, by + 10, 30, 30, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText(team.short, i === 0 ? tx - 83 : tx + 83, by + 30);
    ctx.textAlign = i === 0 ? 'left' : 'right';
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.fillText(team.name, tx + (i === 0 ? -58 : 58), by + 32);
    ctx.textAlign = 'center';
  });
  ctx.fillStyle = '#ffffff'; ctx.font = '900 38px system-ui, sans-serif';
  ctx.fillText(`${m.score[0]} – ${m.score[1]}`, CX, by + 42);
  // Clock + phase inside the scoreboard.
  ctx.font = '700 15px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  const label = m.phase === 'title' ? 'DERBY DAY'
    : m.phase === 'fulltime' ? 'FULL TIME'
    : m.phase === 'goal' ? 'GOAL!'
    : m.phase === 'kickoff' ? 'KICK-OFF'
    : clockLabel(m);
  ctx.fillText(label, CX, by + 64);
  // Clock progress bar.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, CX - 130, by + 72, 260, 5, 2.5); ctx.fill();
  ctx.fillStyle = '#ffd94d';
  rr(ctx, CX - 130, by + 72, 260 * clamp(m.clock / MATCH_SECONDS, 0, 1), 5, 2.5); ctx.fill();
  // Stats corners: shots + possession, clear of the floodlights.
  ctx.font = '600 14px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.92)';
  const tot = Math.max(0.001, m.possession[0] + m.possession[1]);
  ctx.textAlign = 'left';
  ctx.fillText(`Shots ${m.shots[0]} · Possession ${Math.round(m.possession[0] / tot * 100)}%`, 118, 40);
  ctx.textAlign = 'right';
  ctx.fillText(`Shots ${m.shots[1]} · Possession ${Math.round(m.possession[1] / tot * 100)}%`, W - 118, 40);
  // Commentary ticker along the bottom.
  ctx.fillStyle = 'rgba(6,18,28,0.82)';
  rr(ctx, 300, H - 34, W - 600, 26, 8); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '600 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(m.commentary, CX, H - 16);
  ctx.font = '600 12.5px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(6,18,28,0.82)';
  rr(ctx, 10, H - 34, 252, 26, 8); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.textAlign = 'left';
  ctx.fillText(m.speed > 1 ? `${m.speed}× speed · F` : 'Space pause · F speed · R restart', 18, H - 16);
}

function panel(ctx, w, h) {
  ctx.fillStyle = 'rgba(4,14,22,0.78)';
  rr(ctx, CX - w / 2, CY - h / 2, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,77,0.8)'; ctx.lineWidth = 2; ctx.stroke();
}

function drawTitle(ctx, m, now) {
  panel(ctx, 640, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d'; ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText('DERBY DAY', CX, CY - 78);
  ctx.fillStyle = '#fff'; ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText('Crimson Rovers  v  Azure Athletic', CX, CY - 36);
  ctx.font = '500 18px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('Five-a-side, AI v AI, ninety seconds, one tiny trophy.', CX, CY + 2);
  ctx.fillText('Watch them dribble, pass, tackle and shoot — no hands needed.', CX, CY + 30);
  const pulse = 0.72 + Math.sin(now * 4) * 0.28;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd94d'; ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('Press SPACE or click to kick off', CX, CY + 86);
  ctx.globalAlpha = 1;
  ctx.font = '500 14.5px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('F = speed · R = restart · P = pause', CX, CY + 122);
}

function drawGoalBanner(ctx, m) {
  const team = TEAMS[m.lastScorer];
  ctx.save();
  ctx.translate(CX, CY - 60); ctx.rotate(-0.035);
  ctx.fillStyle = team.shirt;
  rr(ctx, -300, -58, 600, 116, 16); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
  ctx.font = '900 62px system-ui, sans-serif';
  ctx.fillText('GOAL!', 0, 8);
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(`${team.name} · ${m.score[0]} – ${m.score[1]}`, 0, 42);
  ctx.restore();
}

function drawFullTime(ctx, m) {
  panel(ctx, 620, 320);
  const [a, b] = m.score;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d'; ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText('FULL TIME', CX, CY - 84);
  ctx.fillStyle = '#fff'; ctx.font = '900 72px system-ui, sans-serif';
  ctx.fillText(`${a} – ${b}`, CX, CY - 6);
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(a === b ? 'Honours even in the derby.'
    : `${TEAMS[a > b ? 0 : 1].name} win the derby!`, CX, CY + 40);
  const tot = Math.max(0.001, m.possession[0] + m.possession[1]);
  ctx.font = '500 17px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillText(`Shots ${m.shots[0]}–${m.shots[1]} · Possession ${Math.round(m.possession[0] / tot * 100)}%–${Math.round(m.possession[1] / tot * 100)}%`, CX, CY + 78);
  ctx.fillStyle = '#ffd94d'; ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText('Press SPACE or click for a rematch', CX, CY + 122);
}

function drawPaused(ctx) {
  panel(ctx, 340, 130);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText('PAUSED', CX, CY + 2);
  ctx.font = '600 16px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Space to resume', CX, CY + 36);
}
