// Basra (بصرة): 2 players, or 4 in two teams. 4 cards face up on the floor, 4 to each player, and 4 more
// each time the hands run out. A number card (A=1 .. 10) takes the floor cards of the same rank and any groups
// that add up to it; Q and K take only their own rank; a Jack sweeps the whole floor; the 7 of diamonds (الكومي)
// takes everything too. Clearing the floor with anything but a Jack is a basra (+10); with the 7 of diamonds only
// when the floor had 10 cards or fewer and no Q or K. Scoring follows Jawaker: +30 for most cards (a 26-26 tie
// carries the 30 to the next hand), +1 per Jack and Ace, +2 for the 2 of clubs, +3 for the 10 of diamonds.
// First side to 121 wins.
import * as C from "./cards.js";
export const TARGET = 121;
export const seats = (o) => (Number(o.n) === 2 ? 2 : 4);
export const teams = (o) => Number(o.n) !== 2;
const val = (c) => { const r = C.rank(c); return r === 14 ? 1 : r <= 10 ? r : 0; };
const side = (G, s) => (G.n === 4 ? s % 2 : s);
// extra points for the cards a side collects: every Jack and Ace 1, the 2 of clubs 2, the 10 of diamonds 3
const cardPts = (c) => (c === "2C" ? 2 : c === "TD" ? 3 : C.rank(c) === 11 || C.rank(c) === 14 ? 1 : 0);

export function create(o = {}) {
  const n = seats(o);
  const G = { game: "basra", n, dealer: Math.floor(Math.random() * n), scores: [0, 0], over: false, winners: null, deals: 0, carry: 0 };
  newHand(G);
  return G;
}
function newHand(G) {
  G.dealer = (G.dealer + 1) % G.n;
  const d = C.shuffle(C.deck());
  G.floor = [];
  while (G.floor.length < 4) { const c = d.pop(); if (C.rank(c) === 11 || c === "7D") d.unshift(c); else G.floor.push(c); }
  G.deck = d; G.hands = Array.from({ length: G.n }, () => []);
  G.cap = [0, 0]; G.bonus = [0, 0]; G.basras = [0, 0]; G.lastCap = null; G.lastPlay = null;
  dealRound(G); G.cur = (G.dealer + 1) % G.n;
  C.ev(G, { k: "deal", s: G.dealer });
}
function dealRound(G) { for (let s = 0; s < G.n; s++) G.hands[s] = C.sortHand(G.deck.splice(0, 4)); }

// Floor cards a card would take (and whether that clears the floor as a basra).
export function capture(floor, c) {
  const r = C.rank(c);
  if (r === 11) return { take: floor.slice(), basra: false };
  const same = floor.filter((f) => C.rank(f) === r);
  let take = same.slice();
  const v = val(c);
  if (v) {
    // add the largest set of disjoint groups of number cards that each add up to v
    const rest = floor.filter((f) => !same.includes(f) && val(f) && C.rank(f) !== 11);
    let best = [];
    const search = (pool, chosen) => {
      if (chosen.length > best.length) best = chosen.slice();
      const subsets = [];
      const sub = (i, sum, cur) => { if (sum === v && cur.length > 1) subsets.push(cur.slice()); if (sum >= v) return; for (let k = i; k < pool.length; k++) { cur.push(pool[k]); sub(k + 1, sum + val(pool[k]), cur); cur.pop(); } };
      sub(0, 0, []);
      for (const g of subsets) search(pool.filter((x) => !g.includes(x)), chosen.concat(g));
    };
    if (rest.length <= 10) search(rest, []);
    take = take.concat(best);
  }
  const clears = take.length > 0 && take.length === floor.length;
  if (c === "7D") {
    const all = floor.slice(), plain = all.length > 0 && all.length <= 10 && all.every((f) => C.rank(f) < 12 || C.rank(f) > 13);
    return { take: all, basra: plain };
  }
  return { take, basra: clears };
}
export function legal(G, s) {
  if (G.over || G.cur !== s) return [];
  return G.hands[s].map((c) => ({ id: "c:" + c, c }));
}
export function act(G, s, id) {
  const c = id.slice(2), t = side(G, s);
  G.hands[s] = G.hands[s].filter((x) => x !== c);
  const { take, basra } = capture(G.floor, c);
  G.lastPlay = { s, c };
  if (take.length) {
    G.floor = G.floor.filter((f) => !take.includes(f));
    G.cap[t] += take.length + 1; G.lastCap = s;
    for (const x of [...take, c]) G.bonus[t] += cardPts(x);
    if (basra) G.basras[t]++;
    C.ev(G, { k: "card", s, c, text: basra ? "بصرة! +10" : `لمّ ${take.length}` });
  } else { G.floor.push(c); C.ev(G, { k: "card", s, c }); }
  G.cur = (s + 1) % G.n;
  if (G.hands.some((h) => h.length)) return;
  if (G.deck.length) { dealRound(G); return; }
  // hand over: the last player to take gets what is left
  if (G.lastCap != null) { const t = side(G, G.lastCap); G.cap[t] += G.floor.length; for (const x of G.floor) G.bonus[t] += cardPts(x); }
  G.floor = [];
  const pts = [G.basras[0] * 10 + G.bonus[0], G.basras[1] * 10 + G.bonus[1]];
  const most = 30 + (G.carry || 0);
  if (G.cap[0] !== G.cap[1]) { pts[G.cap[0] > G.cap[1] ? 0 : 1] += most; G.carry = 0; }
  else G.carry = most; // 26-26: the 30 waits for the next hand (60 if it ties again)
  G.scores[0] += pts[0]; G.scores[1] += pts[1]; G.deals++;
  G.result = { text: `الورق: ${G.cap[0]} قصاد ${G.cap[1]} · بصرات: ${G.basras[0]} قصاد ${G.basras[1]}${G.carry ? ` · تعادل، الـ${G.carry} للدور الجاي` : ""}`, pts, scores: G.scores.slice() };
  C.ev(G, { k: "end", text: G.result.text });
  if ((G.scores[0] >= TARGET || G.scores[1] >= TARGET) && G.scores[0] !== G.scores[1]) {
    G.over = true; G.cur = null;
    const w = G.scores[0] > G.scores[1] ? 0 : 1;
    G.winners = G.n === 4 ? [w, w + 2] : [w]; return;
  }
  newHand(G);
}
export function hand(G, s) { return G.hands[s] || []; }
export function pub(G) {
  const sc = G.n === 4 ? [{ seats: [0, 2], v: G.scores[0] }, { seats: [1, 3], v: G.scores[1] }] : [{ seats: [0], v: G.scores[0] }, { seats: [1], v: G.scores[1] }];
  return {
    counts: G.hands.map((h) => h.length), cur: G.cur, trick: G.lastPlay ? [G.lastPlay] : [], trickWon: null,
    rows: [{ label: "الأرض", cards: G.floor }], title: `البنك فيه ${G.deck.length} ورقة`,
    info: [`اللمّ: ${G.cap[0]} قصاد ${G.cap[1]} · بصرات ${G.basras[0]} قصاد ${G.basras[1]}${G.carry ? ` · ${G.carry} مستنيين` : ""}`],
    scores: sc, target: TARGET, over: G.over, winners: G.winners, result: G.result ?? null,
  };
}
export function bot(G, s, level = "normal") {
  const hard = level === "hard";
  let best = null;
  for (const c of G.hands[s]) {
    const { take, basra } = capture(G.floor, c);
    const after = take.length ? G.floor.filter((f) => !take.includes(f)) : G.floor.concat([c]);
    let v = take.length * 2 + (take.length ? 1 : 0) + (basra ? 25 : 0);
    if (C.rank(c) === 11) v -= take.length < 3 ? 6 : 0; // keep jacks for big floors
    if (c === "7D" && !basra) v -= 4;
    // an easy basra for the next player
    const sum = after.reduce((a, f) => a + val(f), 0);
    if (after.length && after.every((f) => val(f)) && sum <= 10) v -= hard ? 8 : 4;
    if (after.length === 1) v -= hard ? 6 : 3;
    v += Math.random() * (hard ? 0.5 : 3);
    if (!best || v > best.v) best = { v, c };
  }
  return "c:" + best.c;
}
