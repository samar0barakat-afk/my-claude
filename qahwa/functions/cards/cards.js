// Shared helpers for the card games (trix, tarneeb, basra, hand).
// A card is a string: rank + suit, e.g. "QS", "TH" (ten), "AD". Jokers are "*1".."*4".
// With two decks a copy number follows a dot: "7C.2". Ranks run 2..14 (A = 14).
export const RANKS = "23456789TJQKA", SUITS = "SHDC";
export const base = (c) => c.split(".")[0];
export const rank = (c) => (base(c)[0] === "*" ? 0 : RANKS.indexOf(base(c)[0]) + 2);
export const suit = (c) => base(c)[1];
export const joker = (c) => base(c)[0] === "*";
export function deck(copies = 1, jokers = 0) {
  const d = [];
  for (let k = 1; k <= copies; k++) for (const s of SUITS) for (const r of RANKS) d.push(r + s + (copies > 1 ? "." + k : ""));
  for (let j = 1; j <= jokers; j++) d.push("*" + j);
  return d;
}
export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const SORD = { S: 0, H: 1, C: 2, D: 3, "*": 4 };
export const sortHand = (h) => h.sort((a, b) => (joker(a) - joker(b)) || SORD[suit(a)] - SORD[suit(b)] || rank(a) - rank(b));
export function deal(n, per, d) { return Array.from({ length: n }, () => sortHand(d.splice(0, per))); }
// The cards a player may put on a trick: follow the led suit if possible.
export function follow(hand, trick) {
  if (!trick.length) return hand.slice();
  const led = suit(trick[0].c), same = hand.filter((c) => suit(c) === led);
  return same.length ? same : hand.slice();
}
// Seat that wins a full trick (highest of the led suit, or highest trump).
export function winner(trick, trump = null) {
  let best = trick[0];
  for (const p of trick.slice(1)) {
    const bs = suit(best.c), ps = suit(p.c);
    if (ps === bs ? rank(p.c) > rank(best.c) : ps === trump) best = p;
  }
  return best.s;
}
// Push an event the clients will animate; every game state keeps seq + ev.
export function ev(G, e) { G.seq = (G.seq ?? 0) + 1; G.ev = { ...e, seq: G.seq }; }
export const SN = { S: "♠", H: "♥", D: "♦", C: "♣" };
export const nameOf = (c) => (joker(c) ? "جوكر" : (base(c)[0] === "T" ? "10" : base(c)[0]) + SN[suit(c)]);
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
