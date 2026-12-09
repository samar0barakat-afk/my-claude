// Backgammon rules engine for the browser (same code as the server, wrapped so its names stay private).
window.TW=(()=>{
// Backgammon (طاولة 31) rules engine, shared by the server and the client.
// Board: pts[0..23]; a positive count is player 0's checkers, negative is player 1's.
// Player 0 moves from point 23 down to 0 and bears off below 0; player 1 moves from 0 up to 23 and bears off above 23.
// bar[p] = checkers waiting to re-enter, off[p] = checkers borne off. A move is [from, to] where
// from = -1 means "from the bar" and to = -1 means "borne off".
const START = () => {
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
// Every way to play the dice list ds from here (longest-first is decided by the caller).
function explore(b, p, ds) {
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
  return res;
}
const expand = (dice) => (dice[0] === dice[1] ? [dice[0], dice[0], dice[0], dice[0]] : dice.slice());
// All legal full turns, one per distinct end position. Each is {moves, b}. A player must use as many
// dice as possible, and when only one of two different dice can be used, the larger one.
function turns(b, p, dice) {
  const res = explore(b, p, expand(dice));
  const most = Math.max(...res.map((r) => r.moves.length));
  let best = res.filter((r) => r.moves.length === most);
  if (most === 1 && dice[0] !== dice[1]) {
    const big = Math.max(...dice);
    if (best.some((r) => r.moves[0][2] === big)) best = best.filter((r) => r.moves[0][2] === big);
  }
  const seen = new Set();
  return best.filter((r) => { const k = key(r.b); if (seen.has(k)) return false; seen.add(k); return true; });
}
const key = (b) => b.pts.join(",") + "|" + b.bar.join(",") + "|" + b.off.join(",");
const won = (b, p) => b.off[p] === 15;
// The single moves [from, to, die] a player may make next, after `made` moves of this turn,
// such that the whole turn can still be completed legally (used by the client to guide taps).
function nextMoves(b, p, dice, made) {
  const legal = turns(b, p, dice), most = legal[0].moves.length, ends = new Set(legal.map((t) => key(t.b)));
  let cur = b, left = expand(dice);
  for (const m of made) { cur = move(cur, p, m[0], m[1]); const k = left.indexOf(m[2]); if (k >= 0) left.splice(k, 1); }
  if (made.length >= most) return [];
  const out = [], tried = new Set();
  for (let k = 0; k < left.length; k++) {
    if (tried.has(left[k])) continue;
    tried.add(left[k]);
    const rest = left.slice(0, k).concat(left.slice(k + 1));
    for (const s of single(cur, p, left[k])) {
      // keep it only if some way of finishing the turn lands on a legal end position
      if (explore(s.b, p, rest).some((r) => made.length + 1 + r.moves.length === most && ends.has(key(r.b)))) out.push([...s.m, left[k]]);
    }
  }
  return out;
}
const roll = () => [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
const pip = (b, p) => { let s = b.bar[p] * 25; for (let i = 0; i < 24; i++) s += count(b, p, i) * dist(p, i); return s; };

// Bot: score every end position. hard = also fears enemy shots on its blots.
function botTurn(b, p, dice, level = "normal") {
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
        v -= (level === "hard" ? 1 : 2.5) * Math.min(threat, 6) * (1 + dist(p, i) / 24);
      }
    }
    v += Math.random() * (level === "hard" ? 1 : 6);
    if (!best || v > best.v) best = { v, t };
  }
  return best.t;
}
// Replay a turn sent by a player: every step must be a legal single move with one of the unused dice,
// and the end position must be one a full legal turn reaches. Returns the new board or null.
function replay(b, p, dice, moves) {
  if (!Array.isArray(moves) || moves.length > 4) return null;
  const legal = turns(b, p, dice);
  let left = dice[0] === dice[1] ? [dice[0], dice[0], dice[0], dice[0]] : dice.slice(), cur = b;
  for (const mv of moves) {
    if (!Array.isArray(mv)) return null;
    let next = null;
    // try the die the player named first (it matters when bearing off with a bigger die)
    const order = left.map((_, k) => k).sort((x, y) => Number(left[y] === Number(mv[2])) - Number(left[x] === Number(mv[2])));
    for (const k of order) {
      if (next) break;
      const hit = single(cur, p, left[k]).find((s) => s.m[0] === Number(mv[0]) && s.m[1] === Number(mv[1]));
      if (hit) { next = hit.b; left = left.slice(0, k).concat(left.slice(k + 1)); }
    }
    if (!next) return null;
    cur = next;
  }
  const k = key(cur);
  return legal.some((t) => key(t.b) === k && t.moves.length === moves.length) ? cur : null;
}
// Move one checker without checks (the client uses it to show a half-played turn).
function move(b, p, from, to) {
  const n = clone(b), s = sgn(p);
  if (from === -1) n.bar[p]--; else n.pts[from] -= s;
  if (to === -1) n.off[p]++;
  else { if (n.pts[to] * s === -1) { n.pts[to] = 0; n.bar[1 - p]++; } n.pts[to] += s; }
  return n;
}
const pips = pip;

return{START,turns,key,won,nextMoves,roll,botTurn,replay,move,pips};
})();
