// Client copy of domino.js (generated): the same rules, as window.DM.
window.DM=(()=>{
// Dominoes (دومينو), Egyptian style, shared by the server and the client.
// Double-six set. 4 players in two teams (seats 0+2 against 1+3, all 28 tiles dealt, no drawing),
// or 2 players (7 tiles each, the other 14 are the stock to draw from).
// A tile is [a, b] with a <= b. The line is a list of tiles turned so neighbours touch:
// line[i][1] === line[i+1][0]. The open ends are line[0][0] (L) and the last tile's [1] (R).
// A round ends when someone plays their last tile, or when nobody can play (a block, "قفلة").
// The winning team scores all the pips left in everyone's hands. First team to 101 wins.
const TARGET = 101;
const tkey = (t) => t[0] + "-" + t[1];
const team = (G, s) => (G.n === 4 ? s % 2 : s);
const pips = (h) => h.reduce((s, t) => s + t[0] + t[1], 0);
const ends = (line) => (line.length ? [line[0][0], line[line.length - 1][1]] : null);

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function set() { const d = []; for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) d.push([a, b]); return d; }

// Where tile t may go on this line: "L", "R", or both. On an empty line it simply starts it ("R").
function sides(line, t) {
  const e = ends(line);
  if (!e) return ["R"];
  const out = [];
  if (t[0] === e[0] || t[1] === e[0]) out.push("L");
  if ((t[0] === e[1] || t[1] === e[1]) && !(e[0] === e[1] && out.length)) out.push("R");
  return out;
}
function place(line, t, side) {
  if (!line.length) return [[t[0], t[1]]];
  const e = ends(line);
  if (side === "L") return [t[1] === e[0] ? [t[0], t[1]] : [t[1], t[0]], ...line];
  return [...line, t[0] === e[1] ? [t[0], t[1]] : [t[1], t[0]]];
}
// Every legal play for seat s: {t: tile, side}. Respects the forced opening tile (G.must).
function legal(G, s) {
  const out = [];
  for (const t of G.hands[s]) {
    if (G.must && tkey(t) !== G.must) continue;
    for (const side of sides(G.line, t)) out.push({ t, side });
  }
  return out;
}

function deal(G) {
  const d = shuffle(set());
  G.hands = Array.from({ length: G.n }, () => d.splice(0, 7).sort((x, y) => x[0] + x[1] - y[0] - y[1]));
  G.stock = G.n === 2 ? d : [];
  G.line = []; G.left = 0; G.passes = 0; G.lacks = Array.from({ length: G.n }, () => []); G.must = null;
  if (G.starter == null) {
    // first round: whoever holds the highest double starts with it (in a full deal that is always 6-6)
    let best = null;
    G.hands.forEach((h, s) => h.forEach((t) => {
      const v = t[0] === t[1] ? 100 + t[0] : t[0] + t[1];
      if (!best || v > best.v) best = { v, s, t };
    }));
    G.cur = best.s; G.must = tkey(best.t);
  } else G.cur = G.starter;
  G.round = (G.round ?? 0) + 1;
}
function newGame(n = 4) {
  const G = { n: n === 2 ? 2 : 4, scores: [0, 0], over: false, winner: null, starter: null, log: [], result: null, seq: 0 };
  deal(G);
  G.ev = { k: "deal", round: G.round };
  return G;
}
const ev = (G, e) => { G.seq++; G.ev = { ...e, seq: G.seq }; G.log.push(G.ev); if (G.log.length > 12) G.log = G.log.slice(-12); };
const next = (G, s) => (s + 1) % G.n;

function endRound(G, kind, who) {
  const tp = [0, 0];
  G.hands.forEach((h, s) => { tp[team(G, s)] += pips(h); });
  let win = null;
  if (kind === "out") win = team(G, who);
  else if (tp[0] !== tp[1]) win = tp[0] < tp[1] ? 0 : 1;
  // the winners collect every pip still in anyone's hand (their own leftovers included, as in the cafe)
  const pts = win == null ? 0 : tp[0] + tp[1];
  if (win != null) G.scores[win] += pts;
  // the next round is opened by whoever went out, or the winning team's player with the fewest pips
  let starter = who;
  if (kind === "block" && win != null) {
    let best = null;
    G.hands.forEach((h, s) => { if (team(G, s) === win && (best == null || pips(h) < pips(G.hands[best]))) best = s; });
    starter = best;
  }
  G.result = { kind, who, win, pts, round: G.round, hands: G.hands.map((h) => h.map((t) => t.slice())), line: G.line, scores: G.scores.slice() };
  ev(G, { k: "end", kind, who, win, pts });
  if (G.scores[0] >= TARGET || G.scores[1] >= TARGET) {
    G.over = true; G.winner = G.scores[0] >= TARGET ? 0 : 1;
    return;
  }
  G.starter = starter ?? G.cur;
  deal(G);
}
// Play tile t on `side` for seat s (already checked as legal). Mutates G.
function play(G, s, t, side) {
  const h = G.hands[s], i = h.findIndex((x) => tkey(x) === tkey(t));
  h.splice(i, 1);
  if (side === "L" && G.line.length) G.left++; // how many tiles sit left of the opening tile (for drawing)
  G.line = place(G.line, t, side);
  G.must = null; G.passes = 0;
  ev(G, { k: "play", s, t, side });
  if (!h.length) return endRound(G, "out", s);
  G.cur = next(G, s);
}
// A seat with nothing to play draws (2 players, while the stock lasts) or passes.
// Returns true if something happened.
function stuck(G, s) {
  if (legal(G, s).length) return false;
  const e = ends(G.line);
  if (e) for (const v of e) if (!G.lacks[s].includes(v)) G.lacks[s].push(v);
  if (G.stock.length) {
    const t = G.stock.pop();
    G.hands[s].push(t);
    ev(G, { k: "draw", s });
    return true;
  }
  G.passes++;
  ev(G, { k: "pass", s });
  if (G.passes >= G.n) { endRound(G, "block", null); return true; }
  G.cur = next(G, s);
  return true;
}

// Bot: dumps heavy tiles and doubles, keeps numbers it can follow, and (hard) plays to the
// numbers the next opponent is known to lack, while not shutting out its partner.
function botChoose(G, s, level = "normal") {
  const opts = legal(G, s);
  if (!opts.length) return null;
  const hard = level === "hard", nx = next(G, s), partner = G.n === 4 ? (s + 2) % 4 : -1;
  let best = null;
  for (const o of opts) {
    const line = place(G.line, o.t, o.side), e = ends(line);
    const rest = G.hands[s].filter((x) => tkey(x) !== tkey(o.t));
    let v = o.t[0] + o.t[1] + (o.t[0] === o.t[1] ? 4 : 0);
    if (!rest.length) v += 1000;
    if (hard) {
      v += 2 * rest.filter((x) => e.some((n) => x[0] === n || x[1] === n)).length;
      if (e.every((n) => G.lacks[nx].includes(n))) v += 8; // next opponent will have to pass
      if (partner >= 0 && e.every((n) => G.lacks[partner].includes(n))) v -= 5;
      // when behind on pips in a likely block, getting rid of points matters more
      v += (o.t[0] + o.t[1]) * 0.3;
    }
    v += Math.random() * (hard ? 0.6 : 5);
    if (!best || v > best.v) best = { v, o };
  }
  return best.o;
}
// Run the table until it is a human's turn (or the game ends). seats[s].bot marks bots.
function advance(G, seats, onEvent) {
  for (let guard = 0; guard < 5000 && !G.over; guard++) {
    const s = G.cur;
    if (stuck(G, s)) { onEvent?.(G); continue; }
    if (!seats[s]?.bot) return;
    const o = botChoose(G, s, seats[s].level);
    play(G, s, o.t, o.side);
    onEvent?.(G);
  }
}
return {TARGET,tkey,team,pips,ends,shuffle,set,sides,place,legal,newGame,play,stuck,botChoose,advance};
})();
