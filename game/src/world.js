// Derby Day — match simulation. Pure logic, no drawing: two AI teams of
// five, a ball with friction, dribbling, passing, shooting, tackling,
// goals, kick-offs and a 90-second clock. Deterministic for a given seed.
import { PITCH, GOAL_HALF, MATCH_SECONDS, BALL_R, TEAMS, FORMATION, NAMES } from './config.js';
import { makeRng, clamp, dist } from './random.js';

const CX = PITCH.x + PITCH.w / 2;
const CY = PITCH.y + PITCH.h / 2;

export function createMatch(seed = 1) {
  const rng = makeRng(seed);
  const players = [];
  TEAMS.forEach((team, ti) => {
    FORMATION.forEach((f, i) => {
      players.push({
        team: ti, role: f.role, num: f.num, name: NAMES[ti][i],
        fx: f.fx, fy: f.fy, x: 0, y: 0, vx: 0, vy: 0, face: team.dir,
        speed: 148 + rng() * 42 + (f.role === 'FW' ? 26 : 0),
        kickCd: 0, tackleCd: 0, stun: 0, celebrate: 0,
        skin: team.skin[i % team.skin.length],
        hair: ['#241a12', '#0d0d0d', '#5a3a1a', '#d9c27a', '#3a3a3a'][(i + ti * 2) % 5],
      });
    });
  });
  const m = {
    seed, rng, players,
    ball: { x: CX, y: CY, vx: 0, vy: 0, owner: null, spin: 0 },
    score: [0, 0], shots: [0, 0], possession: [0, 0],
    clock: 0, phase: 'title', // title | kickoff | play | goal | fulltime
    phaseT: 0, kickoffTeam: 0, lastScorer: null, scorerName: '',
    commentary: 'Welcome to Derby Day — Crimson Rovers v Azure Athletic.',
    log: [], confetti: [], speed: 1, paused: false,
  };
  resetPositions(m, 0);
  return m;
}

function homeOf(m, p) {
  const dir = TEAMS[p.team].dir;
  const fx = dir > 0 ? p.fx : 1 - p.fx;
  // Whole team shifts toward the ball a little, like a real side does.
  const shift = clamp((m.ball.x - CX) / PITCH.w, -0.5, 0.5) * 0.16 * dir;
  return {
    x: PITCH.x + clamp(fx + shift * Math.abs(dir), 0.02, 0.98) * PITCH.w,
    y: PITCH.y + p.fy * PITCH.h,
  };
}

export function resetPositions(m, kickoffTeam) {
  m.kickoffTeam = kickoffTeam;
  for (const p of m.players) {
    const h = homeOf(m, p);
    p.x = h.x; p.y = h.y; p.vx = 0; p.vy = 0;
    p.face = TEAMS[p.team].dir; p.kickCd = 0; p.stun = 0; p.celebrate = 0;
  }
  // The kick-off forward stands over the ball at the centre spot.
  const fw = m.players.find((p) => p.team === kickoffTeam && p.role === 'FW');
  fw.x = CX - TEAMS[kickoffTeam].dir * 22; fw.y = CY;
  m.ball.x = CX; m.ball.y = CY; m.ball.vx = 0; m.ball.vy = 0; m.ball.owner = null;
}

export function startMatch(m) {
  m.score = [0, 0]; m.shots = [0, 0]; m.possession = [0, 0];
  m.clock = 0; m.log = []; m.confetti = [];
  resetPositions(m, m.rng() < 0.5 ? 0 : 1);
  m.phase = 'kickoff'; m.phaseT = 1.1;
  say(m, `Kick-off! ${TEAMS[m.kickoffTeam].name} get us under way.`);
}

function say(m, text) {
  m.commentary = text;
  m.log.unshift({ t: m.clock, text });
  if (m.log.length > 6) m.log.pop();
}

function goalX(team) { // x of the goal this team attacks
  return TEAMS[team].dir > 0 ? PITCH.x + PITCH.w : PITCH.x;
}
function ownGoalX(team) {
  return TEAMS[team].dir > 0 ? PITCH.x : PITCH.x + PITCH.w;
}

function kick(m, p, tx, ty, power, lift = 0) {
  const d = Math.max(1, dist(p.x, p.y, tx, ty));
  m.ball.vx = ((tx - p.x) / d) * power;
  m.ball.vy = ((ty - p.y) / d) * power;
  m.ball.owner = null;
  m.ball.spin = lift;
  p.kickCd = 0.45;
}

function nearest(m, team, x, y, exclude = null) {
  let best = null, bd = 1e9;
  for (const p of m.players) {
    if (p.team !== team || p === exclude || p.stun > 0) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

// One AI brain tick for a player: returns a target point to run to.
function think(m, p, dt) {
  const b = m.ball;
  const dir = TEAMS[p.team].dir;
  const home = homeOf(m, p);
  const owner = b.owner;

  if (p.role === 'GK') {
    // Guard the line, track the ball's height, rush loose balls close in.
    const gx = ownGoalX(p.team) + dir * 34;
    if (!owner && dist(p.x, p.y, b.x, b.y) < 120 && Math.abs(b.x - ownGoalX(p.team)) < 170) {
      return { x: b.x, y: b.y, sprint: true };
    }
    return { x: gx, y: CY + clamp((b.y - CY) * 0.52, -GOAL_HALF + 14, GOAL_HALF - 14) };
  }

  if (owner === p) {
    // Dribble toward goal, veering away from the nearest opponent.
    const gx = goalX(p.team);
    let ty = CY + Math.sin(m.clock * 1.7 + p.num) * 90;
    const opp = nearest(m, 1 - p.team, p.x, p.y);
    if (opp && dist(p.x, p.y, opp.x, opp.y) < 95) ty += (p.y < opp.y ? -1 : 1) * 130;
    return { x: gx, y: clamp(ty, PITCH.y + 30, PITCH.y + PITCH.h - 30), sprint: true };
  }

  if (owner && owner.team === p.team) {
    // Support: push up into space ahead of the ball carrier.
    return { x: clamp(home.x + dir * 120, PITCH.x + 24, PITCH.x + PITCH.w - 24), y: home.y };
  }

  if (owner && owner.team !== p.team) {
    // Closest defender presses; the rest hold shape goal-side.
    const presser = nearest(m, p.team, owner.x, owner.y);
    if (presser === p || p.role === 'DF' && dist(p.x, p.y, owner.x, owner.y) < 150) {
      return { x: owner.x, y: owner.y, sprint: true };
    }
    return { x: (home.x + ownGoalX(p.team)) / 2, y: home.y };
  }

  // Loose ball: nearest two from each side chase, others hold shape.
  const chaser = nearest(m, p.team, b.x, b.y);
  const second = nearest(m, p.team, b.x, b.y, chaser);
  if (p === chaser || p === second) {
    return { x: b.x + b.vx * 0.18, y: b.y + b.vy * 0.18, sprint: true };
  }
  return home;
}

// The ball carrier decides: shoot, pass, or keep dribbling.
function decide(m, p) {
  const dir = TEAMS[p.team].dir;
  const gx = goalX(p.team);
  const dGoal = Math.abs(gx - p.x);
  const opp = nearest(m, 1 - p.team, p.x, p.y);
  const pressure = opp ? dist(p.x, p.y, opp.x, opp.y) : 999;

  if (dGoal < 255 && p.role !== 'GK' && Math.abs(p.y - CY) < 210) {
    // Shoot for a corner, with a little error so keepers have a chance.
    const corner = CY + (m.rng() < 0.5 ? -1 : 1) * (GOAL_HALF - 8 - m.rng() * 14);
    const err = (m.rng() - 0.5) * (dGoal > 190 ? 84 : 48);
    kick(m, p, gx + dir * 30, corner + err, 720 + m.rng() * 180, 1);
    m.shots[p.team]++;
    say(m, `${p.name} shoots for ${TEAMS[p.team].short}!`);
    return;
  }
  if ((pressure < 62 && m.rng() < 0.05) || (p.role === 'DF' && m.rng() < 0.008) || m.rng() < 0.0025) {
    // Pass to the most open team-mate ahead, led into their run.
    let best = null, bs = -1e9;
    for (const q of m.players) {
      if (q.team !== p.team || q === p || q.role === 'GK') continue;
      const ahead = (q.x - p.x) * dir;
      const open = nearest(m, 1 - p.team, q.x, q.y);
      const score = ahead + (open ? dist(q.x, q.y, open.x, open.y) : 200) * 0.7 + m.rng() * 60;
      if (score > bs) { bs = score; best = q; }
    }
    if (best) {
      const d = dist(p.x, p.y, best.x, best.y);
      kick(m, p, best.x + best.vx * d / 420, best.y + best.vy * d / 420, clamp(d * 2.1, 240, 520));
      if (m.rng() < 0.35) say(m, `${p.name} slips it to ${best.name}.`);
    }
  }
}

function onGoal(m, team) {
  m.score[team]++;
  m.lastScorer = team;
  const scorer = m.players.find((p) => p.team === team && p.role === 'FW');
  m.scorerName = scorer.name;
  for (const p of m.players) if (p.team === team) p.celebrate = 2.4;
  say(m, `GOAL! ${TEAMS[team].name} score — ${m.score[0]}–${m.score[1]}!`);
  for (let i = 0; i < 130; i++) {
    m.confetti.push({
      x: CX + (m.rng() - 0.5) * 700, y: PITCH.y - 30 - m.rng() * 120,
      vx: (m.rng() - 0.5) * 60, vy: 60 + m.rng() * 130,
      rot: m.rng() * 6.28, vr: (m.rng() - 0.5) * 9,
      c: [TEAMS[team].shirt, '#ffffff', '#ffd94d', TEAMS[team].shirtDark][i % 4],
      life: 2.6 + m.rng(),
    });
  }
  m.phase = 'goal'; m.phaseT = 2.6;
  m.ball.owner = null;
}

export function step(m, dt) {
  if (m.paused) return;
  dt *= m.speed;
  // Confetti always drifts, even between phases.
  for (const c of m.confetti) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt; c.life -= dt;
  }
  m.confetti = m.confetti.filter((c) => c.life > 0 && c.y < 740);

  if (m.phase === 'title' || m.phase === 'fulltime') return;

  if (m.phase === 'kickoff' || m.phase === 'goal') {
    m.phaseT -= dt;
    // Players jog back to shape during the pause.
    for (const p of m.players) moveToward(m, p, homeOf(m, p), dt, 0.55);
    if (m.phaseT <= 0) {
      if (m.clock >= MATCH_SECONDS) { endMatch(m); return; }
      resetPositions(m, m.phase === 'goal' ? 1 - m.lastScorer : m.kickoffTeam);
      m.phase = 'play';
      const fw = m.players.find((p) => p.team === m.kickoffTeam && p.role === 'FW');
      m.ball.owner = fw;
    }
    return;
  }

  // ---- live play ----
  m.clock += dt;
  if (m.ball.owner) m.possession[m.ball.owner.team] += dt;

  for (const p of m.players) {
    p.kickCd = Math.max(0, p.kickCd - dt);
    p.tackleCd = Math.max(0, p.tackleCd - dt);
    p.stun = Math.max(0, p.stun - dt);
    p.celebrate = Math.max(0, p.celebrate - dt);
    const t = think(m, p, dt);
    moveToward(m, p, t, dt, t.sprint ? 1.22 : 0.92);
  }

  const b = m.ball;
  if (b.owner) {
    const p = b.owner;
    // Ball sits just ahead of the dribbler's feet, bobbing as they run.
    b.x = p.x + p.face * 20;
    b.y = p.y + 10 + Math.sin(m.clock * 14 + p.num) * 2.5;
    b.vx = p.vx; b.vy = p.vy;
    decide(m, p);
    // Tackles: a close opponent may nick it, with a cooldown and a stumble.
    const opp = nearest(m, 1 - p.team, p.x, p.y);
    if (b.owner === p && opp && opp.tackleCd <= 0 && dist(opp.x, opp.y, p.x, p.y) < 34) {
      opp.tackleCd = 1.6;
      if (m.rng() < 0.42) {
        b.owner = opp; p.stun = 0.7; opp.kickCd = 0.25;
        say(m, `${opp.name} wins it back for ${TEAMS[opp.team].short}!`);
      } else if (m.rng() < 0.3) {
        say(m, `${p.name} rides the challenge!`);
      }
    }
  } else {
    b.x += b.vx * dt; b.y += b.vy * dt;
    const fr = Math.pow(0.32, dt); // rolling friction
    b.vx *= fr; b.vy *= fr;
    b.spin = Math.max(0, b.spin - dt * 2);
    // Pick-ups: first boot to a slow-enough loose ball takes it; a fast
    // shot can be parried by the keeper instead.
    for (const p of m.players) {
      if (p.stun > 0 || p.kickCd > 0) continue;
      if (dist(p.x, p.y, b.x, b.y) < (p.role === 'GK' ? 42 : 24)) {
        const spd = Math.hypot(b.vx, b.vy);
        if (p.role === 'GK' && spd > 300) {
          if (m.rng() < 0.9) {
            b.vx = -b.vx * 0.35 + TEAMS[p.team].dir * 210;
            b.vy = (b.y < CY ? -1 : 1) * (130 + m.rng() * 150);
            p.kickCd = 0.5;
            say(m, `Saved by ${p.name}! Strong hands.`);
          } else {
            p.kickCd = 0.5; // beaten — the shot flies past
          }
        } else if (spd < 380) {
          b.owner = p; b.vx = 0; b.vy = 0;
        }
        break;
      }
    }
  }

  // Boundaries: goals count, posts and touchlines bounce the ball back in
  // (keeps the tiny match flowing without throw-in stoppages).
  const inMouth = Math.abs(b.y - CY) < GOAL_HALF;
  if (b.x < PITCH.x - BALL_R && inMouth) { onGoal(m, 1); return; }
  if (b.x > PITCH.x + PITCH.w + BALL_R && inMouth) { onGoal(m, 0); return; }
  if (b.x < PITCH.x + BALL_R && !inMouth) { b.x = PITCH.x + BALL_R; b.vx = Math.abs(b.vx) * 0.62; if (b.owner) b.owner = null; }
  if (b.x > PITCH.x + PITCH.w - BALL_R && !inMouth) { b.x = PITCH.x + PITCH.w - BALL_R; b.vx = -Math.abs(b.vx) * 0.62; if (b.owner) b.owner = null; }
  if (b.y < PITCH.y + BALL_R) { b.y = PITCH.y + BALL_R; b.vy = Math.abs(b.vy) * 0.62; }
  if (b.y > PITCH.y + PITCH.h - BALL_R) { b.y = PITCH.y + PITCH.h - BALL_R; b.vy = -Math.abs(b.vy) * 0.62; }

  if (m.clock >= MATCH_SECONDS && m.phase === 'play') endMatch(m);
}

function moveToward(m, p, t, dt, mult) {
  const dx = t.x - p.x, dy = t.y - p.y;
  const d = Math.hypot(dx, dy);
  const sp = p.speed * mult * (p.stun > 0 ? 0.25 : 1);
  if (d > 4) {
    const vx = (dx / d) * Math.min(sp, d * 4);
    const vy = (dy / d) * Math.min(sp, d * 4);
    p.vx += (vx - p.vx) * Math.min(1, dt * 7);
    p.vy += (vy - p.vy) * Math.min(1, dt * 7);
    if (Math.abs(p.vx) > 12) p.face = p.vx > 0 ? 1 : -1;
  } else {
    p.vx *= 0.8; p.vy *= 0.8;
  }
  p.x = clamp(p.x + p.vx * dt, PITCH.x - 6, PITCH.x + PITCH.w + 6);
  p.y = clamp(p.y + p.vy * dt, PITCH.y - 4, PITCH.y + PITCH.h + 4);
  // Gentle separation so players do not stack into one blob.
  for (const q of m.players) {
    if (q === p) continue;
    const dd = dist(p.x, p.y, q.x, q.y);
    if (dd > 0.01 && dd < 26) {
      p.x += ((p.x - q.x) / dd) * (26 - dd) * 0.32;
      p.y += ((p.y - q.y) / dd) * (26 - dd) * 0.32;
    }
  }
}

function endMatch(m) {
  m.phase = 'fulltime'; m.phaseT = 0; m.ball.owner = null;
  const [a, b] = m.score;
  say(m, a === b
    ? `Full time — honours even at ${a}–${b}.`
    : `Full time! ${TEAMS[a > b ? 0 : 1].name} take the derby ${Math.max(a, b)}–${Math.min(a, b)}.`);
}

export function clockLabel(m) {
  // Show the 90 real seconds as a 0'–90' match clock.
  const mins = Math.min(90, Math.floor((m.clock / MATCH_SECONDS) * 90));
  const secs = Math.floor(((m.clock / MATCH_SECONDS) * 90 - mins) * 60);
  return `${mins}'${String(secs).padStart(2, '0')}"`;
}
