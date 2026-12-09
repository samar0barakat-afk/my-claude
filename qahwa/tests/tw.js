// Backgammon (طاولة 31) rules engine, shared by the server and the client.
// Board: pts[0..23]; a positive count is player 0's checkers, negative is player 1's.
// Player 0 moves from point 23 down to 0 and bears off below 0; player 1 moves from 0 up to 23 and bears off above 23.
// bar[p] = checkers waiting to re-enter, off[p] = checkers borne off. A move is [from, to] where
// from = -1 means "from the bar" and to = -1 means "borne off".
export const START = () => {
  const pts = Array(24).fill(0);
  pts[23] = 2; pts[12] = 5; pts[7] = 3; pts[5] = 5;
  pts[0] = -2; pts[11] = -5; pts[16] = -3; pts[18] = -5;
  return { pts, bar: [0, 0], off: [0, 0] };
};
const sgn = (p) => (p === 0 ? 1 : -1);
const mine = (b, p, i) => b.pts[i] * sgn(p) > 0;
const count = (b, p, i) => Math.max(0, b.pts[i] * sgn(p));
const clone = (b) => ({ pts: b.pts.slice(), bar: b.bar.slice(), off: b.off.slice() });
// distance a checker on point i still has to travel to bear off
const dist = (p, i) => (p === 0 ? i + 1 : 24 - i);
const entry = (p, d) => (p === 0 ? 24 - d : d - 1);
const target = (p, i, d) => (p === 0 ? i - d : i + d);
const inHome = (p, i) => (p === 0 ? i <= 5 : i >= 18);
function allHome(b, p) {
  if (b.bar[p]) return false;
  for (let i = 0; i < 24; i++) if (mine(b, p, i) && !inHome(p, i)) return false;
  return true;
}
const open = (b, p, i) => b.pts[i] * sgn(p) >= -1; // not two or more enemy checkers

// Every single move with die d, and the board after it. hit = an enemy blot sent to the bar.
function single(b, p, d) {
  const out = [], put = (from, to) => {
    const n = clone(b), s = sgn(p);
    if (from === -1) n.bar[p]--; else n.pts[from] -= s;
    if (to === -1) n.off[p]++;
    else { if (n.pts[to] * s === -1) { n.pts[to] = 0; n.bar[1 - p]++; } n.pts[to] += s; }
    out.push({ m: [from, to], b: n });
  };
  if (b.bar[p]) { const e = entry(p, d); if (open(b, p, e)) put(-1, e); return out; }
  const home = allHome(b, p);
  for (let i = 0; i < 24; i++) {
    if (!mine(b, p, i)) continue;
    const t = target(p, i, d);
    if (t >= 0 && t <= 23) { if (open(b, p, t)) put(i, t); continue; }
    if (!home) continue;
    // bear off: exact, or with a bigger die from the farthest checker
    if (dist(p, i) === d) put(i, -1);
    else if (d > dist(p, i)) {
      let farther = false;
      for (let j = 0; j < 24; j++) if (mine(b, p, j) && dist(p, j) > dist(p, i)) farther = true;
      if (!farther) put(i, -1);
    }
  }
  return out;
}
// All legal full turns. Each is {moves, b}. A player must use as many dice as possible,
// and when only one of two different dice can be used, the larger one.
export function turns(b, p, dice) {
  const ds = dice[0] === dice[1] ? [dice[0], dice[0], dice[0], dice[0]] : dice.slice();
  const res = [];
  const walk = (cur, left, moves) => {
    let moved = false;
    const tried = new Set();
    for (let k = 0; k < left.length; k++) {
      if (tried.has(left[k])) continue;
      tried.add(left[k]);
      for (const s of single(cur, p, left[k])) {
        moved = true;
        walk(s.b, left.slice(0, k).concat(left.slice(k + 1)), moves.concat([[...s.m, left[k]]]));
      }
    }
    if (!moved) res.push({ moves, b: cur });
  };
  walk(b, ds, []);
  const most = Math.max(...res.map((r) => r.moves.length));
  let best = res.filter((r) => r.moves.length === most);
  if (most === 1 && dice[0] !== dice[1]) {
    const big = Math.max(...dice);
    if (best.some((r) => r.moves[0][2] === big)) best = best.filter((r) => r.moves[0][2] === big);
  }
  // keep one entry per distinct end position
  const seen = new Set();
  return best.filter((r) => { const k = key(r.b); if (seen.has(k)) return false; seen.add(k); return true; });
}
export const key = (b) => b.pts.join(",") + "|" + b.bar.join(",") + "|" + b.off.join(",");
export const won = (b, p) => b.off[p] === 15;
// Single moves still open after some of this turn's moves were already made (used by the client to guide taps).
export function nextMoves(all, made) {
  return all.filter((t) => made.every((m, k) => t.moves[k] && t.moves[k][0] === m[0] && t.moves[k][1] === m[1]) && t.moves.length > made.length)
    .map((t) => t.moves[made.length]);
}
export const roll = () => [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
const pip = (b, p) => { let s = b.bar[p] * 25; for (let i = 0; i < 24; i++) s += count(b, p, i) * dist(p, i); return s; };

// Bot: score every end position. hard = also fears enemy shots on its blots.
export function botTurn(b, p, dice, level = "normal") {
  const all = turns(b, p, dice);
  if (!all[0].moves.length) return all[0];
  const q = 1 - p;
  let best = null;
  for (const t of all) {
    const n = t.b;
    let v = (pip(n, q) - pip(n, p)) + n.off[p] * 6 + n.bar[q] * 12;
    for (let i = 0; i < 24; i++) {
      const c = count(n, p, i);
      if (c >= 2) v += inHome(p, i) ? 5 : 3;
      if (c === 1) {
        // a blot: worse the more enemy checkers can reach it next turn
        let threat = 0;
        for (let j = 0; j < 24; j++) if (count(n, q, j)) { const gap = p === 0 ? i - j : j - i; if (gap > 0 && gap <= 12) threat++; }
        if (n.bar[q]) threat += 2;
        v -= (level === "hard" ? 2 : 2) * Math.min(threat, 6) * (1 + dist(p, i) / 24);
      }
    }
    v += Math.random() * (level === "hard" ? 1 : 4);
    if (!best || v > best.v) best = { v, t };
  }
  return best.t;
}
