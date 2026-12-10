// Hand (هاند), the Egyptian rummy: 4 players, two decks + 2 jokers (106 cards, as on Jawaker), 14 cards each (the first player 15).
// A turn: draw from the deck or take the last thrown card (only if you meld it this turn), meld, then throw one.
// The first time down needs 51 points. Once down you can lay new groups and add to anyone's groups.
// Groups: 3-4 of a rank in different suits, or 3+ in a row of one suit (A-2-3 or Q-K-A), jokers fill gaps.
// Throwing your last card ends the round: the winner gets -30, the others pay what is left in hand (Ace 11, joker 15;
// 100 if never down). Going out in one turn without having been down and without adding to others' groups
// ("هاند") doubles everything and gives the winner -60. 5 rounds, lowest total wins.
import * as C from "./cards.js";
export const ROUNDS = 5;
export const seats = () => 4;
export const teams = () => false;
const pts = (c) => { if (C.joker(c)) return 15; const r = C.rank(c); return r === 14 ? 11 : r >= 10 ? 10 : r; };
const rv = (r) => (r === 14 ? 11 : r === 1 ? 1 : r >= 10 ? 10 : r);

// Is this a valid group? Returns {kind, value, order} with jokers placed, or null.
export function analyze(cards) {
  const nat = cards.filter((c) => !C.joker(c)), J = cards.length - nat.length, n = cards.length;
  if (n < 3 || nat.length < 2 || J > Math.floor(n / 2)) return null;
  const r0 = C.rank(nat[0]);
  if (n <= 4 && nat.every((c) => C.rank(c) === r0) && new Set(nat.map(C.suit)).size === nat.length)
    return { kind: "set", value: rv(r0) * n, order: cards.slice() };
  const su = C.suit(nat[0]);
  if (!nat.every((c) => C.suit(c) === su)) return null;
  for (const aceLow of [false, true]) {
    const rs = nat.map((c) => (C.rank(c) === 14 && aceLow ? 1 : C.rank(c)));
    if (new Set(rs).size !== rs.length) continue;
    const lo = Math.min(...rs), hi = Math.max(...rs);
    if (hi - lo + 1 > n) continue;
    // stretch the window to n cards, upward first, then downward
    let a = lo, b = hi;
    while (b - a + 1 < n) { if (b < (aceLow ? 13 : 14)) b++; else if (a > (aceLow ? 1 : 2)) a--; else break; }
    if (b - a + 1 !== n) continue;
    const order = [], jk = cards.filter(C.joker);
    let value = 0;
    for (let r = a; r <= b; r++) {
      const k = rs.indexOf(r);
      order.push(k >= 0 ? nat[k] : jk.pop());
      value += rv(r);
    }
    return { kind: "run", value, order };
  }
  return null;
}
// Candidate groups from a hand (card ids), each {cards, value}.
function candidates(hand) {
  const out = [], jokers = hand.filter(C.joker), nat = hand.filter((c) => !C.joker(c));
  const add = (cs) => { const a = analyze(cs); if (a) out.push({ cards: a.order, value: a.value }); };
  // sets: one card per suit of a rank, with or without a joker
  for (let r = 2; r <= 14; r++) {
    const bySuit = {};
    for (const c of nat) if (C.rank(c) === r && !bySuit[C.suit(c)]) bySuit[C.suit(c)] = c;
    const cs = Object.values(bySuit);
    const combos = (k) => { const res = []; const f = (i, cur) => { if (cur.length === k) { res.push(cur.slice()); return; } for (let j = i; j < cs.length; j++) { cur.push(cs[j]); f(j + 1, cur); cur.pop(); } }; f(0, []); return res; };
    for (const k of [3, 4]) for (const g of combos(k)) add(g);
    if (jokers.length) for (const k of [2, 3]) for (const g of combos(k)) add([...g, jokers[0]]);
  }
  // runs: windows of one suit, at most one joker
  for (const su of "SHDC") {
    const byR = {};
    for (const c of nat) if (C.suit(c) === su) { const r = C.rank(c); if (!byR[r]) byR[r] = c; if (r === 14 && !byR[1]) byR[1] = c; }
    for (let a = 1; a <= 12; a++) for (let b = a + 2; b <= Math.min(14, a + 12); b++) {
      if (a === 1 && b === 14) continue;
      const cs = [], miss = [];
      for (let r = a; r <= b; r++) (byR[r] ? cs : miss).push(byR[r] ?? r);
      if (new Set(cs).size !== cs.length) continue;
      if (miss.length === 0) add(cs);
      else if (miss.length === 1 && jokers.length) add([...cs, jokers[0]]);
    }
  }
  return out;
}
// Best set of separate groups from a hand: max points, keeping at least one card to throw.
export function bestMelds(hand, must = null) {
  const cand = candidates(hand).sort((x, y) => y.value - x.value);
  let best = { value: 0, groups: [] }, nodes = 0;
  const go = (i, used, groups, value) => {
    if (++nodes > 40000) return;
    if (value > best.value && used.size < hand.length && (!must || used.has(must))) best = { value, groups: groups.slice() };
    for (let k = i; k < cand.length; k++) {
      const g = cand[k];
      if (g.cards.some((c) => used.has(c))) continue;
      if (used.size + g.cards.length >= hand.length) continue;
      g.cards.forEach((c) => used.add(c)); groups.push(g);
      go(k + 1, used, groups, value + g.value);
      groups.pop(); g.cards.forEach((c) => used.delete(c));
    }
  };
  go(0, new Set(), [], 0);
  return best;
}

export function create() {
  const G = { game: "hand", n: 4, dealer: Math.floor(Math.random() * 4), scores: [0, 0, 0, 0], round: 0, over: false, winners: null };
  newRound(G);
  return G;
}
function newRound(G) {
  G.round++; G.dealer = (G.dealer + 1) % 4;
  const d = C.shuffle(C.deck(2, 2));
  G.hands = C.deal(4, 14, d); G.cur = (G.dealer + 1) % 4; G.hands[G.cur].push(d.pop()); C.sortHand(G.hands[G.cur]);
  G.deck = d; G.pile = []; G.melds = []; G.down = [false, false, false, false];
  G.drawn = true; G.must = null; G.downTurn = false; G.addTurn = false;
  C.ev(G, { k: "deal", s: G.dealer });
}
const fits = (m, c) => analyze([...m.cards, c]);
export function legal(G, s) {
  if (G.over || G.cur !== s) return [];
  const h = G.hands[s], top = G.pile[G.pile.length - 1];
  if (!G.drawn) {
    const out = [{ id: "draw", label: "اسحب ورقة" }];
    if (top && canTake(G, s, top)) out.push({ id: "take", label: "خد " + C.nameOf(top) });
    return out;
  }
  const out = [];
  const bm = bestMelds(h, G.must);
  if (!G.down[s] && bm.value >= 51) out.push({ id: "down", label: `نزّل (${bm.value} نقطة)` });
  if (G.down[s] && bm.value > 0) out.push({ id: "down", label: `نزّل ورق (${bm.value} نقطة)` });
  if (G.down[s] && h.length > 1) G.melds.forEach((m, i) => { for (const c of new Set(h)) if (fits(m, c)) out.push({ id: `add:${c}:${i}`, c, label: `حطها على ${C.nameOf(m.cards[0])}…` }); });
  // the taken card has to be used first, unless there is no longer any way to use it
  const mustOk = G.must && h.length > 1 && h.includes(G.must) && ((G.down[s] && G.melds.some((m) => fits(m, G.must))) || (G.down[s] ? bm.value > 0 : bm.value >= 51));
  if (!mustOk) for (const c of h) out.push({ id: "d:" + c, c, label: "ارميها" });
  return out;
}
function canTake(G, s, top) {
  const h = [...G.hands[s], top];
  if (G.down[s]) return G.melds.some((m) => fits(m, top)) || bestMelds(h, top).value > 0;
  return bestMelds(h, top).value >= 51;
}
export function act(G, s, id) {
  const h = G.hands[s];
  if (id === "draw" || id === "take") {
    if (id === "draw") {
      if (!G.deck.length) { const top = G.pile.pop(); G.deck = C.shuffle(G.pile); G.pile = top ? [top] : []; }
      if (!G.deck.length) return endRound(G, null);
      h.push(G.deck.pop()); C.ev(G, { k: "say", s, text: "سحب" });
    } else { const c = G.pile.pop(); h.push(c); G.must = c; C.ev(G, { k: "say", s, text: "خد " + C.nameOf(c) }); }
    C.sortHand(h); G.drawn = true; return;
  }
  if (id === "down") {
    const bm = bestMelds(h, G.must);
    for (const g of bm.groups) { G.melds.push({ s, cards: g.cards }); for (const c of g.cards) h.splice(h.indexOf(c), 1); }
    if (G.must && !h.includes(G.must)) G.must = null;
    if (!G.down[s]) { G.down[s] = true; G.downTurn = true; }
    C.ev(G, { k: "say", s, text: `نزّل ${bm.value}` }); return;
  }
  if (id.startsWith("add:")) {
    const [, c, i] = id.split(":"), m = G.melds[+i];
    m.cards = analyze([...m.cards, c]).order; h.splice(h.indexOf(c), 1);
    if (m.s !== s) G.addTurn = true;
    if (G.must === c) G.must = null;
    C.ev(G, { k: "say", s, text: "زوّد " + C.nameOf(c) }); return;
  }
  // throw a card
  const c = id.slice(2);
  h.splice(h.indexOf(c), 1); G.pile.push(c);
  C.ev(G, { k: "card", s, c });
  if (!h.length) return endRound(G, s);
  G.cur = (s + 1) % 4; G.drawn = false; G.must = null; G.downTurn = false; G.addTurn = false;
}
function endRound(G, w) {
  const hand = w != null && G.downTurn && !G.addTurn; // down for the first time and out in the same turn, on own groups only
  const pay = [0, 0, 0, 0];
  for (let s = 0; s < 4; s++) pay[s] = s === w ? (hand ? -60 : -30) : (G.down[s] ? G.hands[s].reduce((a, c) => a + pts(c), 0) : 100) * (hand ? 2 : 1);
  for (let s = 0; s < 4; s++) G.scores[s] += pay[s];
  G.result = { text: w == null ? "الكوتشينة خلصت" : `{s${w}} خلّص${hand ? " هاند! الحساب دبل" : ""}`, pay, scores: G.scores.slice() };
  C.ev(G, { k: "end", text: G.result.text });
  if (G.round >= ROUNDS) {
    G.over = true; G.cur = null;
    const m = Math.min(...G.scores); G.winners = [0, 1, 2, 3].filter((s) => G.scores[s] === m); return;
  }
  newRound(G);
}
export function hand(G, s) { return G.hands[s] || []; }
export function pub(G) {
  return {
    counts: G.hands.map((h) => h.length), cur: G.cur, trick: [], trickWon: null,
    rows: G.melds.map((m) => ({ label: `{s${m.s}}`, cards: m.cards })),
    pile: G.pile.length ? G.pile[G.pile.length - 1] : null, deck: G.deck.length,
    title: `الدور ${G.round} من ${ROUNDS}`, info: [G.down.map((d, s) => (d ? `{s${s}} نازل` : null)).filter(Boolean).join(" · ")].filter(Boolean),
    scores: [0, 1, 2, 3].map((s) => ({ seats: [s], v: G.scores[s] })), low: true, over: G.over, winners: G.winners, result: G.result ?? null,
  };
}
// ---------- bot ----------
function useful(h, c) {
  if (C.joker(c)) return 99;
  let u = 0;
  for (const x of h) {
    if (x === c || C.joker(x)) continue;
    if (C.rank(x) === C.rank(c) && C.suit(x) !== C.suit(c)) u += 2;
    if (C.suit(x) === C.suit(c) && Math.abs(C.rank(x) - C.rank(c)) <= 2 && C.rank(x) !== C.rank(c)) u += 2;
  }
  return u;
}
export function bot(G, s, level = "normal") {
  const L = legal(G, s), has = (id) => L.some((x) => x.id === id);
  if (!G.drawn) return has("take") && (level === "hard" || Math.random() < 0.7) ? "take" : "draw";
  if (has("down")) return "down";
  const add = L.find((x) => x.id.startsWith("add:"));
  if (add) return add.id;
  const ds = L.filter((x) => x.id.startsWith("d:"));
  const h = G.hands[s];
  ds.sort((a, b) => useful(h, a.c) - useful(h, b.c) || pts(b.c) - pts(a.c));
  return ds[0].id;
}
