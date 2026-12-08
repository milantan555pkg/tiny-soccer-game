// Derby Day — shared constants. The whole game is drawn on a fixed
// 1280x720 logical stage and letterboxed to the window, so screenshots
// and play look identical at any size.
export const W = 1280;
export const H = 720;

// Pitch rectangle inside the stage (stands + scoreboard live outside it).
export const PITCH = { x: 90, y: 150, w: 1100, h: 500 };
export const GOAL_HALF = 58;          // half the goal mouth, px
export const GOAL_DEPTH = 26;
export const MATCH_SECONDS = 90;      // real seconds on the clock
export const BALL_R = 9;
export const PLAYER_R = 15;

export const TEAMS = [
  {
    id: 'crimson', name: 'Crimson Rovers', short: 'CRI',
    shirt: '#d92638', shirtDark: '#9e1424', shorts: '#ffffff', socks: '#d92638',
    skin: ['#f2c49b', '#c68642', '#8d5524', '#ffdbac', '#e0ac69'],
    dir: 1, // attacks the right-hand goal
  },
  {
    id: 'azure', name: 'Azure Athletic', short: 'AZU',
    shirt: '#1668dc', shirtDark: '#0d4390', shorts: '#10233f', socks: '#ffffff',
    skin: ['#8d5524', '#ffdbac', '#c68642', '#f2c49b', '#e0ac69'],
    dir: -1, // attacks the left-hand goal
  },
];

// Formation in pitch fractions for a team attacking right (dir = +1);
// mirrored for the other side. role drives the AI's home behaviour.
export const FORMATION = [
  { role: 'GK', fx: 0.045, fy: 0.50, num: 1 },
  { role: 'DF', fx: 0.20, fy: 0.28, num: 4 },
  { role: 'DF', fx: 0.20, fy: 0.72, num: 5 },
  { role: 'MF', fx: 0.38, fy: 0.50, num: 8 },
  { role: 'FW', fx: 0.46, fy: 0.38, num: 9 },
];

export const NAMES = [
  ['Marlow', 'Bexley', 'Okafor', 'Trent', 'Vidal'],
  ['Sorin', 'Kade', 'Mensah', 'Ivers', 'Lund'],
];
