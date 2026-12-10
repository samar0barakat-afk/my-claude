// Tarneeb (طرنيب): 4 players in two teams (0+2 against 1+3), 13 cards each.
// Bidding (Jawaker rules) goes round from the dealer's left: 7..13 or pass, every bid higher than the last, and a
// player who passes is out of the bidding. It ends when only the top bidder is left (or someone bids 13).
// The highest bidder names the trump (الطرنيب) and leads.
// Made: the bidders score the tricks they took, the defenders nothing. Failed: the bidders lose the bid and the
// defenders score their tricks. All 13 tricks (كبوت): 26 if bid, 16 if not; a failed bid of 13 costs 16.
// First team to 41 wins.
import * as C from "./cards.js";
export const TARGET = 41;
export const seats = () => 4;
export const teams = () => true;
const team = (s) => s % 2;

export function create() {
  const G = { game: "tarneeb", n: 4, dealer: Math.floor(Math.random() * 4), scores: [0, 0], over: false, winners: null, deals: 0 };
  newDeal(G);
  return G;
}
function newDeal(G) {
  G.dealer = (G.dealer + 1) % 4;
  G.hands = C.deal(4, 13, C.shuffle(C.deck()));
  G.phase = "bid"; G.bids = [null, null, null, null]; G.bid = 0; G.bidder = null; G.trump = null;
  G.cur = (G.dealer + 1) % 4; G.out = [false, false, false, false]; G.trick = []; G.last = null; G.tricks = [0, 0, 0, 0];
  C.ev(G, { k: "deal", s: G.dealer });
}
const SUITN = { S: "سبيت ♠", H: "كبة ♥", D: "ديناري ♦", C: "سباتي ♣" };

export function legal(G, s) {
  if (G.over || G.cur !== s) return [];
  if (G.phase === "bid") {
    const out = [{ id: "pass", label: "باس" }];
    for (let b = Math.max(7, G.bid + 1); b <= 13; b++) out.push({ id: "b:" + b, label: String(b) });
    return out;
  }
  if (G.phase === "trump") return "SHDC".split("").map((su) => ({ id: "t:" + su, label: SUITN[su] }));
  return C.follow(G.hands[s], G.trick).map((c) => ({ id: "c:" + c, c }));
}
export function act(G, s, id) {
  if (G.phase === "bid") {
    if (id === "pass") { G.bids[s] = 0; G.out[s] = true; C.ev(G, { k: "say", s, text: "باس" }); }
    else { const b = +id.slice(2); G.bids[s] = b; G.bid = b; G.bidder = s; C.ev(G, { k: "say", s, text: "بيد " + b }); }
    const left = [0, 1, 2, 3].filter((p) => !G.out[p]);
    if (!left.length) { C.ev(G, { k: "say", s, text: "الكل باس، توزيع جديد" }); newDeal(G); return; }
    if (G.bidder != null && (G.bid === 13 || (left.length === 1 && left[0] === G.bidder))) { G.phase = "trump"; G.cur = G.bidder; return; }
    let p = s;
    do p = (p + 1) % 4; while (G.out[p]);
    G.cur = p; return;
  }
  if (G.phase === "trump") {
    G.trump = id.slice(2); G.phase = "play"; G.cur = G.bidder;
    C.ev(G, { k: "say", s, text: "الطرنيب " + SUITN[G.trump] }); return;
  }
  const c = id.slice(2);
  G.hands[s] = G.hands[s].filter((x) => x !== c);
  G.trick.push({ s, c }); C.ev(G, { k: "card", s, c });
  if (G.trick.length < 4) { G.cur = (s + 1) % 4; return; }
  const w = C.winner(G.trick, G.trump);
  G.tricks[w]++; G.last = { cards: G.trick, w }; G.trick = []; G.cur = w;
  C.ev(G, { k: "take", s: w });
  if (G.hands[w].length) return;
  // score the deal
  const bt = team(G.bidder), got = [G.tricks[0] + G.tricks[2], G.tricks[1] + G.tricks[3]];
  const made = got[bt] >= G.bid, pts = [0, 0];
  if (made) pts[bt] = got[bt] === 13 ? (G.bid === 13 ? 26 : 16) : got[bt];
  else { pts[bt] = G.bid === 13 ? -16 : -G.bid; pts[1 - bt] = got[1 - bt] === 13 ? 16 : got[1 - bt]; }
  G.scores[0] += pts[0]; G.scores[1] += pts[1];
  G.deals++;
  G.result = { text: made ? (got[bt] === 13 ? `كبوت! الفريق جاب الـ١٣ لمّة` : `الفريق جاب ${got[bt]} من ${G.bid}`) : `الفريق وقع: جاب ${got[bt]} بس من ${G.bid}`, scores: G.scores.slice() };
  C.ev(G, { k: "end", text: G.result.text });
  if (G.scores[0] >= TARGET || G.scores[1] >= TARGET) {
    G.over = true; G.cur = null;
    const t = G.scores[0] === G.scores[1] ? bt : G.scores[0] > G.scores[1] ? 0 : 1;
    G.winners = [t, t + 2]; return;
  }
  newDeal(G);
}
export function hand(G, s) { return G.hands[s] || []; }
export function pub(G) {
  const bids = [0, 1, 2, 3].filter((s) => G.bids[s] != null).map((s) => `{s${s}}: ${G.bids[s] ? G.bids[s] : "باس"}`);
  return {
    counts: G.hands.map((h) => h.length), cur: G.cur, trick: G.trick.length ? G.trick : G.last ? G.last.cards : [], trickWon: G.trick.length ? null : G.last?.w ?? null,
    rows: [], title: G.phase === "bid" ? "المزايدة" : G.phase === "trump" ? `{s${G.bidder}} بيختار الطرنيب` : `الطرنيب ${SUITN[G.trump]} · البيد ${G.bid} لـ{s${G.bidder}}`,
    info: G.phase === "play" ? [`لمّات: إحنا/هم ${G.tricks[0] + G.tricks[2]} · ${G.tricks[1] + G.tricks[3]}`] : bids.length ? [bids.join(" · ")] : [],
    trump: G.trump, scores: [{ seats: [0, 2], v: G.scores[0] }, { seats: [1, 3], v: G.scores[1] }], target: TARGET, over: G.over, winners: G.winners, result: G.result ?? null,
    tricksBy: G.tricks,
  };
}
// ---------- bot ----------
function estimate(h) {
  let t = 0;
  for (const su of "SHDC") {
    const cs = h.filter((c) => C.suit(c) === su).map(C.rank).sort((a, b) => b - a);
    if (cs[0] === 14) t++;
    if (cs.includes(13) && cs.length >= 2) t += 0.8;
    if (cs.includes(12) && cs.length >= 3) t += 0.4;
    if (cs.length >= 5) t += cs.length - 4;
  }
  return t + 1.5; // partner helps
}
export function bot(G, s, level = "normal") {
  const h = G.hands[s], L = legal(G, s), hard = level === "hard";
  if (G.phase === "bid") {
    const e = Math.floor(estimate(h) + (hard ? 0 : Math.random() * 1.2 - 0.6));
    const want = Math.max(7, G.bid + 1), mate = G.bidder != null && G.bidder % 2 === s % 2;
    // don't push the partner's bid up without a clearly better hand
    return e >= want + (mate ? 2 : 0) && want <= 13 ? "b:" + want : "pass";
  }
  if (G.phase === "trump") {
    let best = "S", bv = -1;
    for (const su of "SHDC") { const v = h.filter((c) => C.suit(c) === su).reduce((a, c) => a + 1 + C.rank(c) / 14, 0); if (v > bv) { bv = v; best = su; } }
    return "t:" + best;
  }
  const cards = L.map((x) => x.c), byR = (a, b) => C.rank(a) - C.rank(b), T = G.trump;
  if (!G.trick.length) {
    // lead an ace if we have one, else the lowest card of a long side suit
    const ace = cards.find((c) => C.rank(c) === 14 && C.suit(c) !== T);
    if (ace) return "c:" + ace;
    const side = cards.filter((c) => C.suit(c) !== T);
    return "c:" + (side.length ? side : cards).sort(byR)[0];
  }
  const w = C.winner(G.trick, T), mateWins = w % 2 === s % 2;
  const beats = (c) => C.winner([...G.trick, { s, c }], T) === s;
  const win = cards.filter(beats).sort((a, b) => (C.suit(a) === T) - (C.suit(b) === T) || byR(a, b));
  if (mateWins && (G.trick.length === 3 || hard)) return "c:" + cards.slice().sort((a, b) => (C.suit(a) === T) - (C.suit(b) === T) || byR(a, b))[0];
  if (win.length) return "c:" + win[0];
  return "c:" + cards.slice().sort((a, b) => (C.suit(a) === T) - (C.suit(b) === T) || byR(a, b))[0];
}
