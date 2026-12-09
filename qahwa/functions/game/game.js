// Jackaroo rules engine — shared by the server (edge function) and the client.
export const N = 76;
export const START = (p) => p * 19 + 9;
export const abs = (o, pr) => (START(o) + pr) % N;
export const RK = { 1: "A", 11: "J", 12: "Q", 13: "K" };
export const lbl = (c) => (RK[c.r] || c.r) + c.s + "\uFE0E";
export const isRed = (c) => c.s === "\u2665" || c.s === "\u2666";

const clone = (s) => ({ pieces: s.pieces.map((a) => a.slice()), killed: s.killed || 0 });

export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function newDeck() {
  const d = [];
  for (const s of ["♠", "♥", "♦", "♣"]) for (let r = 1; r <= 13; r++) d.push({ r, s });
  return shuffle(d);
}

function at(st, cell, skipO, skipI) {
  for (let o = 0; o < 4; o++)
    for (let i = 0; i < 4; i++) {
      const p = st.pieces[o][i];
      if (p >= 0 && p <= 75 && abs(o, p) === cell && !(o === skipO && i === skipI)) return { o, i, p };
    }
  return null;
}
// A marble nobody may pass, land on or swap: one sitting on its own base, or the front marble of
// two of the same colour standing back to back (the pair acts like a base).
function wall(st, cell, skipO, skipI) {
  const q = at(st, cell, skipO, skipI);
  if (!q) return null;
  if (q.p === 0) return q;
  const r = at(st, (cell - 1 + N) % N, skipO, skipI);
  return r && r.o === q.o ? q : null;
}
function kill(st, cell, o, i) {
  const q = at(st, cell, o, i);
  if (q) { st.pieces[q.o][q.i] = -1; st.killed = (st.killed || 0) + 1; }
}
// noPassOwn: complex mode, where a marble may not jump over a marble of its own colour.
function fwd(st, o, i, n, noPassOwn = false) {
  const p = st.pieces[o][i];
  if (p < 0 || p > 79) return null;
  for (let s = 1; s <= n; s++) {
    const np = p + s;
    if (np > 79) return null;
    if (np <= 75) {
      const c = abs(o, np);
      if (wall(st, c, o, i)) return null;
      if (noPassOwn && s < n) { const q = at(st, c, o, i); if (q && q.o === o) return null; }
    } else if (st.pieces[o].some((x, j) => j !== i && x === np)) return null;
  }
  const ns = clone(st), np = p + n;
  ns.pieces[o][i] = np;
  if (np <= 75) kill(ns, abs(o, np), o, i);
  return ns;
}
// Complex-mode King: every marble passed or landed on goes home (a marble sitting on its own base still blocks).
function fwdKill(st, o, i, n) {
  const p = st.pieces[o][i];
  if (p < 0) return null;
  const ns = clone(st);
  for (let s = 1; s <= n; s++) {
    const np = p + s;
    if (np > 79) return null;
    if (np <= 75) {
      const q = at(ns, abs(o, np), o, i);
      if (q) { if (q.p === 0) return null; ns.pieces[q.o][q.i] = -1; ns.killed++; } // the King may break a pair
    } else if (ns.pieces[o].some((x, j) => j !== i && x === np)) return null;
  }
  ns.pieces[o][i] = p + n;
  return ns;
}
function back(st, o, i) {
  const p = st.pieces[o][i];
  if (p < 0 || p > 75) return null;
  let np = p;
  for (let s = 1; s <= 4; s++) {
    np = (p - s + N) % N;
    if (wall(st, abs(o, np), o, i)) return null;
  }
  const ns = clone(st);
  ns.pieces[o][i] = np;
  kill(ns, abs(o, np), o, i);
  return ns;
}
function out(st, o) {
  const h = st.pieces[o].findIndex((x) => x < 0);
  if (h < 0) return null;
  const q = at(st, START(o));
  if (q && q.o === o) return null;
  const ns = clone(st);
  kill(ns, START(o));
  ns.pieces[o][h] = 0;
  return ns;
}
function swap(st, o, i, o2, j) {
  const a = st.pieces[o][i], b = st.pieces[o2][j];
  if (a < 1 || a > 75 || b < 1 || b > 75) return null;
  const ca = abs(o, a), cb = abs(o2, b), ns = clone(st);
  if (wall(st, cb) || wall(st, ca)) return null;
  ns.pieces[o][i] = (cb - START(o) + N) % N;
  ns.pieces[o2][j] = (ca - START(o2) + N) % N;
  return ns;
}
export const done = (st, o) => st.pieces[o].every((x) => x >= 76);
export const ctrl = (st, pl) => (done(st, pl) ? (pl + 2) % 4 : pl);
export const teamWon = (st, t) => done(st, t) && done(st, t + 2);

// Who a 10 / black Queen hits: the next player (after `pl`) who still holds cards. -1 if nobody.
export function target(st, pl) {
  const n = st.hands ? st.hands.map((h) => h.length) : st.counts || [0, 0, 0, 0];
  for (let k = 1; k <= 3; k++) { const p = (pl + k) % 4; if (n[p] > 0) return p; }
  return -1;
}
// Every legal move for `card`. Each move has `keys` (the taps that select it), `ns` (resulting pieces)
// and, for complex-mode effects, `effect` ("skip" = 10 ends next player's turn, "qdiscard" = black Queen).
export function gen(st, pl, card, mode = "classic") {
  const base = { pieces: st.pieces, killed: 0 };
  const o = ctrl(base, pl), r = card.r, M = [], cx = mode === "complex";
  const add = (k, ns, effect) => { if (ns) M.push(effect ? { keys: k, ns, effect } : { keys: k, ns }); };
  const hasTarget = target(st, pl) >= 0;
  if (cx && r === 12 && !isRed(card)) { if (hasTarget) add(["xq"], base, "qdiscard"); return M; }
  // complex 5 / 4: any marble on the track (not one resting on its base, not one already safe)
  if (cx && r === 5) {
    for (let o2 = 0; o2 < 4; o2++) for (let j = 0; j < 4; j++) { const q = base.pieces[o2][j]; if (q > 0 && q <= 75) add(["p" + o2 + "_" + j], fwd(base, o2, j, 5, true)); }
    return M;
  }
  if (cx && r === 4) {
    for (let o2 = 0; o2 < 4; o2++) for (let j = 0; j < 4; j++) { const q = base.pieces[o2][j]; if ((q > 0 || (q === 0 && o2 === o)) && q <= 75) add(["p" + o2 + "_" + j], back(base, o2, j)); }
    return M;
  }
  if (cx && r === 10 && hasTarget) add(["xskip"], base, "skip");
  if (r === 1 || r === 13) add(["h" + o], out(base, o));
  const swapJ = r === 11 && !(cx && isRed(card));
  for (let i = 0; i < 4; i++) {
    const pk = "p" + o + "_" + i;
    if (base.pieces[o][i] < 0) continue;
    if (r === 1) { add([pk, "o1"], fwd(base, o, i, 1, cx)); add([pk, "o11"], fwd(base, o, i, 11, cx)); }
    else if (r === 4) add([pk], back(base, o, i));
    else if (swapJ) { for (let o2 = 0; o2 < 4; o2++) if (o2 % 2 !== o % 2) for (let j = 0; j < 4; j++) add([pk, "p" + o2 + "_" + j], swap(base, o, i, o2, j)); }
    else if (r === 7) {
      add([pk, "o7"], fwd(base, o, i, 7, cx));
      for (let a = 1; a < 7; a++) {
        const s1 = fwd(base, o, i, a, cx);
        if (!s1) continue;
        for (let j = 0; j < 4; j++) if (j !== i) add([pk, "o" + a, "p" + o + "_" + j], fwd(s1, o, j, 7 - a, cx));
      }
    } else if (r === 13) add([pk], fwdKill(base, o, i, 13)); // King: out, or 13 sending home every marble it passes or lands on
    else add([pk], fwd(base, o, i, r, cx));
  }
  return M;
}
export const anyMove = (st, pl, hand, mode) => hand.some((c) => gen(st, pl, c, mode).length);

// ---- whole-game state (server side) ----
export function deal(G) {
  if (G.deck.length < 16) G.deck = newDeck();
  for (let k = 0; k < 4; k++) for (let p = 0; p < 4; p++) G.hands[(G.dealer + 1 + p) % 4].push(G.deck.pop());
  G.cur = (G.dealer + 1) % 4;
}
export function newGame(mode = "classic") {
  const G = {
    mode,
    pieces: [[-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1]],
    hands: [[], [], [], []], deck: newDeck(), dealer: Math.floor(Math.random() * 4),
    cur: 0, last: null, msg: "", over: false, winner: null,
  };
  deal(G);
  return G;
}
function nextWithCards(G, from) {
  for (let k = 1; k <= 4; k++) { const p = (from + k) % 4; if (G.hands[p].length) return p; }
  return from;
}
// Apply a chosen card (move = null means burn). Mutates G.
export function apply(G, pl, ci, move, names) {
  const card = G.hands[pl].splice(ci, 1)[0];
  const killed = move ? move.ns.killed || 0 : 0;
  if (move) G.pieces = move.ns.pieces;
  G.last = { card, pl, burn: !move };
  let extra = "", after = pl;
  if (move && move.effect) {
    const t = target(G, pl);
    if (t >= 0) {
      const vc = G.hands[t].splice(Math.floor(Math.random() * G.hands[t].length), 1)[0];
      G.last.effect = move.effect; G.last.victim = t; G.last.vcard = vc;
      if (move.effect === "skip") { extra = ` وقفل دور ${names[t]} (اتحرقت ${lbl(vc)})`; after = t; }
      else extra = ` وحرق ${lbl(vc)} من ورق ${names[t]}`;
    }
  }
  G.msg = move
    ? `${names[pl]} لعب ${lbl(card)}${extra}${killed ? (killed > 1 ? ` ورجّع ${killed} حجارة للبيت!` : " ورجّع حجر للبيت!") : ""}`
    : `${names[pl]} حرق ${lbl(card)} (مفيش حركة).`;
  for (const t of [0, 1]) if (teamWon(G, t)) { G.over = true; G.winner = t; return; }
  if (G.hands.every((h) => !h.length)) { G.dealer = (G.dealer + 1) % 4; deal(G); G.msg += " — توزيع جديد."; }
  else G.cur = nextWithCards(G, after);
}
function score(st, pl) {
  let s = 0;
  for (let o = 0; o < 4; o++) {
    const sg = o % 2 === pl % 2 ? 1 : -1;
    for (const p of st.pieces[o]) s += sg * (p < 0 ? -15 : p >= 76 ? 110 + p : p + (p === 0 ? 4 : 0));
  }
  if (teamWon(st, pl % 2)) s += 1e5;
  return s;
}
// Danger: how many of my team's marbles sit 1..12 steps ahead of an opponent marble (could be hit next turn).
function danger(st, pl) {
  let d = 0;
  for (let o = 0; o < 4; o++) {
    if (o % 2 !== pl % 2) continue;
    for (const p of st.pieces[o]) {
      if (p < 1 || p > 75) continue;
      const c = abs(o, p);
      for (let e = 0; e < 4; e++) {
        if (e % 2 === pl % 2) continue;
        for (const q of st.pieces[e]) {
          if (q < 0 || q > 75) continue;
          const gap = (c - abs(e, q) + N) % N;
          if (gap >= 1 && gap <= 12) { d += 1 + p / 40; break; }
        }
      }
    }
  }
  return d;
}
const homeCount = (st, team) => [team, team + 2].reduce((s, o) => s + st.pieces[o].filter((x) => x < 0).length, 0);
const safeCount = (st, team) => [team, team + 2].reduce((s, o) => s + st.pieces[o].filter((x) => x >= 76).length, 0);
// Bot personalities: wasim = reckless hunter, mazo = careful planner, game = the strongest (thinks about danger).
const STYLE = {
  normal: { rnd: 3, kill: 0, safe: 0, risk: 0, fx: 1 },
  wasim: { rnd: 6, kill: 9, safe: 0, risk: 0, fx: 1.5 },
  mazo: { rnd: 2, kill: 2, safe: 7, risk: 4, fx: 1 },
  game: { rnd: 0.5, kill: 5, safe: 5, risk: 7, fx: 1.5 },
};
export function botChoose(G, pl, persona = "normal") {
  const S = STYLE[persona] || STYLE.normal, me = pl % 2, op = 1 - me;
  const opHome = homeCount(G, op), mySafe = safeCount(G, me);
  let best = null;
  G.hands[pl].forEach((c, ci) => {
    for (const m of gen(G, pl, c, G.mode)) {
      let v = score(m.ns, pl) + Math.random() * S.rnd - (c.r === 1 || c.r === 13 ? 4 : 0) + (m.effect === "skip" ? 6 : m.effect ? 4 : 0) * S.fx;
      v += S.kill * (homeCount(m.ns, op) - opHome);
      v += S.safe * (safeCount(m.ns, me) - mySafe);
      if (S.risk) v -= S.risk * danger(m.ns, pl);
      if (!best || v > best.v) best = { v, ci, move: m };
    }
  });
  if (best) return { ci: best.ci, move: best.move };
  const pri = (c) => ({ 1: 9, 13: 9, 7: 8, 11: 7, 4: 6 }[c.r] || c.r / 4);
  let ci = 0;
  G.hands[pl].forEach((c, i) => { if (pri(c) < pri(G.hands[pl][ci])) ci = i; });
  return { ci, move: null };
}
