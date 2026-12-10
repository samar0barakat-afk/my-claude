// Trix (تركس): 4 kingdoms, every player is king once and picks each of his contracts once.
// mode "trix": each for himself, 5 contracts per kingdom (king of hearts, queens, diamonds, tricks, trix).
// mode "complex": two teams (0+2 against 1+3), 2 contracts per kingdom: complex (all the negatives in one deal) and trix.
import * as C from "./cards.js";
const NAMES = { king: "ملك الكبة", queens: "البنات", diamonds: "الديناري", ltoosh: "اللطوش", trix: "تركس", complex: "كومبلكس" };
const SETS = { trix: ["king", "queens", "diamonds", "ltoosh", "trix"], complex: ["complex", "trix"] };
export const seats = () => 4;
export const teams = (o) => o.mode === "complex";
const doubleable = (G, c) => (c === "KH" && ["king", "complex"].includes(G.contract)) || (C.base(c)[0] === "Q" && ["queens", "complex"].includes(G.contract));

export function create(o = {}) {
  const mode = o.mode === "complex" ? "complex" : "trix", start = 0;
  const G = { game: "trix", mode, n: 4, start, kingdom: 0, scores: [0, 0, 0, 0], left: {}, over: false, winners: null, deals: 0 };
  for (let s = 0; s < 4; s++) G.left[s] = SETS[mode].slice();
  newDeal(G, true);
  return G;
}
function newDeal(G, first = false) {
  G.hands = C.deal(4, 13, C.shuffle(C.deck()));
  // Jawaker: whoever is dealt the 7 of hearts owns the first kingdom; the kingdoms then go round the table
  if (first) G.start = G.hands.findIndex((h) => h.includes("7H"));
  G.king = (G.start + G.kingdom) % 4;
  G.phase = "choose"; G.contract = null; G.cur = G.king; G.trick = []; G.last = null;
  G.taken = [[], [], [], []]; G.tricks = [0, 0, 0, 0]; G.dbl = {}; G.layout = {}; G.done = []; G.dq = [];
  C.ev(G, { k: "deal", s: G.king });
}
const nextSeat = (s) => (s + 1) % 4;

export function legal(G, s) {
  if (G.over || G.cur !== s) return [];
  const h = G.hands[s];
  if (G.phase === "choose") return G.left[s].map((k) => ({ id: "k:" + k, label: NAMES[k] }));
  if (G.phase === "double") {
    const mine = h.filter((c) => doubleable(G, c)).map(C.nameOf).join(" و ");
    return [{ id: "dbl", label: "دبّل " + mine }, { id: "nod", label: "مش هدبّل" }];
  }
  if (G.phase === "trix") {
    const out = h.filter((c) => {
      const r = C.rank(c), L = G.layout[C.suit(c)];
      return r === 11 || (L && (r === L[0] - 1 || r === L[1] + 1));
    }).map((c) => ({ id: "c:" + c, c }));
    return out.length ? out : [{ id: "pass", label: "باس" }];
  }
  let cards = C.follow(h, G.trick);
  const kh = ["king", "complex"].includes(G.contract);
  if (kh && !G.trick.length) { const nh = cards.filter((c) => C.suit(c) !== "H"); if (nh.length) cards = nh; } // no leading hearts while you have others
  if (kh && G.trick.length && cards.includes("KH") && !h.some((c) => C.suit(c) === C.suit(G.trick[0].c))) cards = ["KH"]; // void: the king must go
  return cards.map((c) => ({ id: "c:" + c, c }));
}

export function act(G, s, id) {
  if (G.phase === "choose") {
    const k = id.slice(2);
    G.contract = k; G.left[s] = G.left[s].filter((x) => x !== k);
    C.ev(G, { k: "say", s, text: NAMES[k] });
    G.dq = [0, 1, 2, 3].map((i) => (G.king + i) % 4).filter((p) => G.hands[p].some((c) => doubleable(G, c)));
    if (G.dq.length) { G.phase = "double"; G.cur = G.dq.shift(); } else startPlay(G);
    return;
  }
  if (G.phase === "double") {
    if (id === "dbl") { for (const c of G.hands[s]) if (doubleable(G, c)) G.dbl[c] = s; C.ev(G, { k: "say", s, text: "دبل!" }); }
    if (G.dq.length) G.cur = G.dq.shift(); else startPlay(G);
    return;
  }
  if (G.phase === "trix") {
    if (id === "pass") { C.ev(G, { k: "say", s, text: "باس" }); return trixNext(G, s); }
    const c = id.slice(2), r = C.rank(c), su = C.suit(c), L = G.layout[su];
    G.hands[s] = G.hands[s].filter((x) => x !== c);
    G.layout[su] = !L ? [11, 11] : [Math.min(L[0], r), Math.max(L[1], r)];
    C.ev(G, { k: "card", s, c });
    if (!G.hands[s].length) {
      G.done.push(s);
      const pts = [200, 150, 100, 50][G.done.length - 1];
      G.scores[s] += pts;
      C.ev(G, { k: "say", s, text: `خلّص +${pts}` });
      if (G.done.length >= 3) {
        const last = [0, 1, 2, 3].find((p) => !G.done.includes(p));
        G.scores[last] += 50; return endDeal(G);
      }
    }
    return trixNext(G, s);
  }
  // a card on the trick
  const c = id.slice(2);
  G.hands[s] = G.hands[s].filter((x) => x !== c);
  G.trick.push({ s, c });
  C.ev(G, { k: "card", s, c });
  if (G.trick.length < 4) { G.cur = nextSeat(s); return; }
  const w = C.winner(G.trick);
  G.tricks[w]++; G.taken[w].push(...G.trick.map((p) => p.c));
  G.last = { cards: G.trick, w }; G.trick = []; G.cur = w;
  C.ev(G, { k: "take", s: w });
  const all = G.taken.flat();
  const end = G.contract === "king" ? all.includes("KH")
    : G.contract === "queens" ? all.filter((x) => C.base(x)[0] === "Q").length === 4
    : G.contract === "diamonds" ? all.filter((x) => C.suit(x) === "D").length === 13
    : !G.hands[w].length;
  if (end) { scoreTricks(G); endDeal(G); }
}
function trixNext(G, s) {
  let p = s;
  for (let k = 0; k < 4; k++) { p = nextSeat(p); if (!G.done.includes(p)) { G.cur = p; return; } }
}
function startPlay(G) {
  G.phase = G.contract === "trix" ? "trix" : "tricks"; G.cur = G.king;
}
// Minus points for what each player took; a doubled card costs twice, and its doubler gains when someone else takes it.
function scoreTricks(G) {
  const k = G.contract, all = k === "complex";
  for (let s = 0; s < 4; s++) {
    const t = G.taken[s];
    const pen = (c, v) => { const d = G.dbl[c]; if (d == null) { G.scores[s] -= v; return; } G.scores[s] -= 2 * v; if (d !== s) G.scores[d] += v; };
    if ((k === "king" || all) && t.includes("KH")) pen("KH", 75);
    if (k === "queens" || all) for (const c of t) if (C.base(c)[0] === "Q") pen(c, 25);
    if (k === "diamonds" || all) G.scores[s] -= 10 * t.filter((c) => C.suit(c) === "D").length;
    if (k === "ltoosh" || all) G.scores[s] -= 15 * G.tricks[s];
  }
}
function endDeal(G) {
  G.deals++;
  G.result = { contract: NAMES[G.contract], scores: G.scores.slice(), deal: G.deals };
  C.ev(G, { k: "end", text: "خلص " + NAMES[G.contract] });
  if (!G.left[G.king].length) G.kingdom++;
  if (G.kingdom >= 4) {
    G.over = true; G.cur = null;
    if (G.mode === "complex") { const t0 = G.scores[0] + G.scores[2], t1 = G.scores[1] + G.scores[3]; G.winners = t0 >= t1 ? [0, 2] : [1, 3]; }
    else { const m = Math.max(...G.scores); G.winners = [0, 1, 2, 3].filter((s) => G.scores[s] === m); }
    return;
  }
  newDeal(G);
}

export function hand(G, s) { return G.hands[s] || []; }
export function pub(G) {
  const rows = G.phase === "trix" ? "SHDC".split("").filter((su) => G.layout[su]).map((su) => {
    const [lo, hi] = G.layout[su], R = C.RANKS;
    return { label: C.SN[su], cards: lo === hi ? [R[lo - 2] + su] : [R[lo - 2] + su, R[hi - 2] + su] };
  }) : [];
  const dbl = Object.keys(G.dbl).map((c) => C.nameOf(c) + " ({s" + G.dbl[c] + "})");
  return {
    counts: G.hands.map((h) => h.length), cur: G.cur, trick: G.trick.length ? G.trick : G.last ? G.last.cards : [], trickWon: G.trick.length ? null : G.last?.w ?? null,
    rows, title: G.contract ? NAMES[G.contract] : "الملك {s" + G.king + "} بيختار",
    info: [`المملكة ${Math.min(G.kingdom + 1, 4)} من ٤ · الملك {s${G.king}}`, ...(dbl.length ? ["مدبّل: " + dbl.join("، ")] : [])],
    scores: G.mode === "complex" ? [{ seats: [0, 2], v: G.scores[0] + G.scores[2] }, { seats: [1, 3], v: G.scores[1] + G.scores[3] }] : [0, 1, 2, 3].map((s) => ({ seats: [s], v: G.scores[s] })),
    king: G.king, over: G.over, winners: G.winners, result: G.result ?? null,
  };
}

// ---------- bot ----------
const isQ = (c) => C.base(c)[0] === "Q";
function danger(G, c) {
  const k = G.contract, all = k === "complex";
  let d = C.rank(c) / 2;
  if (c === "KH" && (k === "king" || all)) d += 50;
  if (isQ(c) && (k === "queens" || all)) d += 20;
  if (C.suit(c) === "D" && (k === "diamonds" || all)) d += 6;
  return d;
}
export function bot(G, s, level = "normal") {
  const L = legal(G, s), h = G.hands[s], hard = level === "hard";
  if (G.phase === "choose") {
    const cnt = (su) => h.filter((c) => C.suit(c) === su).length;
    const val = (k) => {
      if (k === "king") return h.includes("KH") && cnt("H") < 5 ? -40 : 0;
      if (k === "queens") return -h.filter((c) => isQ(c) && cnt(C.suit(c)) < 4).length * 15;
      if (k === "diamonds") return -h.filter((c) => C.suit(c) === "D" && C.rank(c) > 9).length * 6;
      if (k === "ltoosh") return -h.filter((c) => C.rank(c) > 11).length * 5;
      if (k === "trix") return h.filter((c) => C.rank(c) === 11).length * 8 - 10;
      return -h.filter((c) => C.rank(c) > 11).length * 6 - (h.includes("KH") ? 20 : 0);
    };
    return L.map((x) => ({ id: x.id, v: val(x.id.slice(2)) + Math.random() * (hard ? 2 : 10) })).sort((a, b) => b.v - a.v)[0].id;
  }
  if (G.phase === "double") {
    const strong = h.filter((c) => doubleable(G, c)).every((c) => h.filter((x) => C.suit(x) === C.suit(c)).length >= 5);
    return strong ? "dbl" : "nod";
  }
  if (G.phase === "trix") {
    if (L[0].id === "pass") return "pass";
    // prefer cards whose neighbours we also hold, so the run stays ours
    const score = (c) => { const su = C.suit(c), r = C.rank(c); return h.filter((x) => C.suit(x) === su && Math.abs(C.rank(x) - r) <= 2).length + (r === 11 ? 1 : 0) + Math.random() * (hard ? 0.3 : 2); };
    return L.slice().sort((a, b) => score(b.c) - score(a.c))[0].id;
  }
  const cards = L.map((x) => x.c);
  let c;
  if (!G.trick.length) {
    // lead the lowest card of the suit where we are safest
    c = cards.slice().sort((a, b) => danger(G, a) - danger(G, b))[0];
  } else {
    const led = C.suit(G.trick[0].c);
    if (C.suit(cards[0]) === led) {
      const top = Math.max(...G.trick.filter((p) => C.suit(p.c) === led).map((p) => C.rank(p.c)));
      const under = cards.filter((x) => C.rank(x) < top).sort((a, b) => C.rank(b) - C.rank(a));
      const pts = G.trick.some((p) => danger(G, p.c) > 5);
      c = under.length ? under[0] : G.trick.length === 3 && !pts ? cards.sort((a, b) => C.rank(b) - C.rank(a))[0] : cards.sort((a, b) => C.rank(a) - C.rank(b))[0];
    } else c = cards.slice().sort((a, b) => danger(G, b) - danger(G, a))[0]; // void: throw the most dangerous card
  }
  return "c:" + c;
}
