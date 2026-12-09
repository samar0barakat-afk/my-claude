import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import * as J from "./game.js";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (d: unknown, s = 200) =>
  new Response(JSON.stringify(d), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
class UserError extends Error {}
const fail = (m: string): never => { throw new UserError(m); };

const TURN_MS: Record<string, number> = { fast: 15000, normal: 30000, slow: 60000 };
// Bots are six regulars of the cafe; each plays and talks in its own way (persona).
const BOTS = [
  { name: "حماده", avatar: "🦊", photo: "/bots/hamada.svg", persona: "wasim" },
  { name: "موري", avatar: "🦉", photo: "/bots/mory.svg", persona: "mazo" },
  { name: "سمسمه", avatar: "🐱", photo: "/bots/semsema.svg", persona: "game" },
  { name: "توتي", avatar: "🐥", photo: "/bots/toty.svg", persona: "normal" },
  { name: "هزوره", avatar: "🎭", photo: "/bots/hazoura.svg", persona: "game" },
  { name: "ميمي", avatar: "🐰", photo: "/bots/mimi.svg", persona: "mazo" },
];
const LINES: Record<string, Record<string, string[]>> = {
  wasim: {
    kill: ["رجّعتك البيت يا حبيبي 😎", "مفيش رحمة النهارده", "قلتلك ماتقفش قدامي 💪", "دي حركتي المشهورة 😎"],
    hurt: ["ماشي… هتشوف 😤", "دي مش هتعدّي بالساهل!", "حظ مش أكتر"],
    fx: ["اقعد مكانك شوية 😏", "ورقتك راحت يا معلم"],
    win: ["أنا دايمًا كسبان 🏆"], lose: ["الماتش الجاي ليّا 😤"],
  },
  mazo: {
    kill: ["خطة محكمة 🤓", "كل حاجة محسوبة", "معلش يا صاحبي، دي اللعبة"],
    hurt: ["إزاي ماخدتش بالي؟! 🤦‍♂️", "طب استنى عليّا", "ده كان فخ صح؟"],
    fx: ["حركة ذكية مش كده؟ 🧠", "حسبتها صح"],
    win: ["العقل بيكسب يا جماعة 🧠"], lose: ["كانت خطة مش بطّالة برضه"],
  },
  normal: {
    kill: ["هيييه! 🐥", "معلش بقى 😅"], hurt: ["ليه كده بس 🥺", "ماشي ماشي"],
    fx: ["هههه 😂"], win: ["كسبنا يا جماعة 🎉"], lose: ["المرة الجاية 🥺"],
  },
  game: {
    kill: ["كل حركة ليها حساب… 🎭", "التحدي لسه مخلصش", "حد كان متوقع غير كده؟"],
    hurt: ["مثير… كمّل", "توقعت ده 🎭"],
    fx: ["التحدي الجاي أصعب", "اللعبة بتتغيّر"],
    win: ["قلتلكم من الأول 🎭"], lose: ["المرة دي بس… 🎭"],
  },
};
const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];
// After a move, maybe let one bot react in the chat bubble (kills, effects, end of game).
function reaction(before: number[][], G: any, pl: number, seats: any[], move: any) {
  const talk = (s: number, kind: string, p: number) => {
    const per = seats[s]?.bot && seats[s]?.persona;
    return per && Math.random() < p ? { seat: s, text: pick(LINES[per][kind]) } : null;
  };
  if (G.over) {
    for (const s of [0, 1, 2, 3]) { const t = talk(s, s % 2 === G.winner ? "win" : "lose", 1); if (t) return t; }
    return null;
  }
  const victims = [0, 1, 2, 3].filter((o) => before[o].some((p, i) => p >= 0 && G.pieces[o][i] < 0));
  const foes = victims.filter((o) => o % 2 !== pl % 2);
  if (foes.length) return talk(pl, "kill", 0.7) || talk(foes[0], "hurt", 0.6);
  if (move?.effect) return talk(pl, "fx", 0.6) || (G.last?.victim != null ? talk(G.last.victim, "hurt", 0.5) : null);
  return null;
}
// Opponent marbles the mover just sent home.
function credit(before: number[][], G: any, pl: number) {
  let k = 0;
  for (let o = 0; o < 4; o++) if (o % 2 !== pl % 2) before[o].forEach((p, i) => { if (p >= 0 && G.pieces[o][i] < 0) k++; });
  G.kills = G.kills ?? [0, 0, 0, 0];
  G.kills[pl] += k;
}
const STAKES = [0, 100, 500, 1000];
const AVATARS = ["🦁","🐯","🦊","🐼","🐨","🐸","🦉","🐙","🦄","🐲","👑","⭐","🌙","🔥","⚽","🎯"];
const cleanAvatar = (a: unknown) => (AVATARS.includes(String(a)) ? String(a) : "🙂");
const cleanName = (n: unknown) => String(n ?? "").replace(/[<>&"']/g, "").trim().slice(0, 16) || "لاعب";
function newCode() {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const r = crypto.getRandomValues(new Uint32Array(5));
  return Array.from(r, (x) => a[x % a.length]).join("");
}

async function load(code: string) {
  const { data: room } = await sb.from("rooms").select("*").eq("code", String(code || "").toUpperCase()).maybeSingle();
  if (!room) fail("الأوضة دي مش موجودة.");
  const { data: sec } = await sb.from("room_secrets").select("*").eq("room_id", room.id).single();
  return { room, sec };
}
// room_secrets.version is the lock: only one writer per version wins.
async function save(room: any, sec: any, patch: { tokens?: unknown; game?: unknown; status?: string; seats?: unknown; state?: unknown; speed?: string; mode?: string }) {
  const { data, error } = await sb.from("room_secrets")
    .update({ tokens: patch.tokens ?? sec.tokens, game: patch.game ?? sec.game, version: sec.version + 1 })
    .eq("room_id", room.id).eq("version", sec.version).select("room_id");
  if (error) throw error;
  if (!data?.length) fail("حصل تعارض، جرّب تاني.");
  const { error: e2 } = await sb.from("rooms").update({
    status: patch.status ?? room.status, seats: patch.seats ?? room.seats, speed: patch.speed ?? room.speed, mode: patch.mode ?? room.mode,
    state: patch.state ?? room.state, version: sec.version + 1, updated_at: new Date().toISOString(),
  }).eq("id", room.id);
  if (e2) throw e2;
}

// ---------- accounts ----------
const hex = (b: ArrayBuffer | Uint8Array) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
const unhex = (h: string) => new Uint8Array(h.match(/../g)!.map((x) => parseInt(x, 16)));
async function hashPw(pw: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: unhex(salt), iterations: 100000 }, key, 256));
}
const publicProfile = (p: any) => ({
  username: p.username, name: p.name, avatar: p.avatar, coins: p.coins, wins: p.wins, games: p.games,
  dailyReady: !p.last_daily || Date.now() - new Date(p.last_daily).getTime() > 20 * 3600e3,
  linked: p.auth_id ? { provider: p.auth_provider, contact: p.auth_contact } : null,
  photo: p.photo ?? null,
  xp: p.xp ?? 0, level: Math.floor((1 + Math.sqrt(1 + (p.xp ?? 0) / 25)) / 2), kills: p.kills ?? 0,
  equipped: p.equipped ?? { theme: "red", frame: "none" },
});
// Hide most of an email or phone number before showing it back.
function mask(provider: string, u: any) {
  if (u.email) { const [a, d] = String(u.email).split("@"); return a.slice(0, 2) + "•••@" + d; }
  if (u.phone) { const ph = String(u.phone); return "+" + ph.slice(0, 3) + "•••" + ph.slice(-3); }
  return provider;
}
async function freeUsername(seed: string) {
  let base = String(seed || "").toLowerCase().replace(/[^\p{L}\p{N}_]/gu, "").slice(0, 12);
  if (base.length < 3) base = "player";
  for (let k = 0; k < 8; k++) {
    const u = k === 0 ? base : base + Math.floor(1000 + Math.random() * 9000);
    const { data } = await sb.from("profiles").select("id").eq("username", u).maybeSingle();
    if (!data) return u;
  }
  return "p" + hex(crypto.getRandomValues(new Uint8Array(6)));
}
async function profileOf(session: unknown) {
  if (!session) return null;
  const { data: s } = await sb.from("sessions").select("profile_id").eq("token", String(session)).maybeSingle();
  if (!s) return null;
  const { data: p } = await sb.from("profiles").select("*").eq("id", s.profile_id).maybeSingle();
  return p;
}
async function newSession(pid: string) {
  const token = hex(crypto.getRandomValues(new Uint8Array(24)));
  await sb.from("sessions").insert({ token, profile_id: pid });
  return token;
}
// Pay out once when a game ends: coins, xp and missions for every account still at the table.
// Winners of a staked table also get back twice the stake (theirs plus the losers').
async function award(G: any, seats: any[]) {
  if (!G.over || G.awarded) return;
  G.awarded = true; G.rewards = {};
  for (let s = 0; s < 4; s++) {
    const st = seats[s];
    if (!st?.pid || st.away) continue;
    const won = s % 2 === G.winner;
    const { data } = await sb.rpc("finish_player", {
      pid: st.pid, won, k: G.kills?.[s] ?? 0, complex: G.mode === "complex", payout: won && G.paid?.includes(s) ? 2 * (G.stake ?? 0) : 0,
    });
    if (data) G.rewards[s] = data;
    await sb.rpc("finish_extra", { pid: st.pid, won, k: G.kills?.[s] ?? 0 });
  }
}
async function accountAction(action: string, body: any) {
  if (!["register", "login", "leaderboard", "me", "logout", "daily", "profile", "social", "photo"].includes(action)) return null;
  if (action === "register") {
    const username = String(body.username ?? "").trim().toLowerCase();
    if (!/^[\p{L}\p{N}_]{3,16}$/u.test(username)) fail("اسم المستخدم من ٣ لـ ١٦ حرف أو رقم، من غير مسافات.");
    const pw = String(body.password ?? "");
    if (pw.length < 6) fail("كلمة السر لازم تبقى ٦ حروف على الأقل.");
    const { data: taken } = await sb.from("profiles").select("id").eq("username", username).maybeSingle();
    if (taken) fail("اسم المستخدم ده محجوز، جرّب غيره.");
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    const { data: p, error } = await sb.from("profiles").insert({
      username, salt, hash: await hashPw(pw, salt), name: cleanName(body.name || username), avatar: cleanAvatar(body.avatar),
    }).select().single();
    if (error) fail("اسم المستخدم ده محجوز، جرّب غيره.");
    return { session: await newSession(p.id), profile: publicProfile(p) };
  }
  if (action === "login") {
    const username = String(body.username ?? "").trim().toLowerCase();
    const { data: p } = await sb.from("profiles").select("*").eq("username", username).maybeSingle();
    if (!p || (await hashPw(String(body.password ?? ""), p.salt)) !== p.hash) fail("اسم المستخدم أو كلمة السر غلط.");
    return { session: await newSession(p.id), profile: publicProfile(p) };
  }
  if (action === "leaderboard") {
    const { data } = await sb.from("profiles").select("username,name,avatar,photo,coins,wins,games,xp,equipped").order("wins", { ascending: false }).order("coins", { ascending: false }).limit(20);
    return { players: (data ?? []).map((p: any) => ({ username: p.username, name: p.name, avatar: p.avatar, photo: p.photo ?? null, coins: p.coins, wins: p.wins, games: p.games, level: Math.floor((1 + Math.sqrt(1 + (p.xp ?? 0) / 25)) / 2), frame: p.equipped?.frame ?? "none" })) };
  }
  if (action === "social") {
    // Google, email code or SMS code, verified by Supabase Auth; the client sends the resulting access token.
    const { data: au, error } = await sb.auth.getUser(String(body.access_token ?? ""));
    if (error || !au?.user) fail("مقدرناش نتأكد من الحساب، جرّب تاني.");
    const u = au.user, provider = String(u.app_metadata?.provider ?? (u.phone ? "phone" : "email"));
    const gPhoto = /^https:\/\/[a-z0-9.-]*googleusercontent\.com\//.test(String(u.user_metadata?.avatar_url ?? "")) ? String(u.user_metadata.avatar_url) : null;
    const link = { auth_id: u.id, auth_provider: provider, auth_contact: mask(provider, u) };
    const { data: owner } = await sb.from("profiles").select("*").eq("auth_id", u.id).maybeSingle();
    const cur = await profileOf(body.session);
    if (cur) {
      if (owner && owner.id !== cur.id) fail("الإيميل أو الرقم ده مربوط بحساب تاني. اخرج وادخل بيه.");
      if (cur.auth_id && cur.auth_id !== u.id) fail("حسابك مربوط خلاص بطريقة تانية.");
      const { data: upd } = await sb.from("profiles").update({ ...link, ...(cur.photo || !gPhoto ? {} : { photo: gPhoto }) }).eq("id", cur.id).select().single();
      return { session: String(body.session), profile: publicProfile(upd), linkedNow: true };
    }
    if (owner) return { session: await newSession(owner.id), profile: publicProfile(owner) };
    const meta = u.user_metadata ?? {};
    const seed = u.email ? String(u.email).split("@")[0] : meta.name || "player";
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    const { data: p, error: e2 } = await sb.from("profiles").insert({
      username: await freeUsername(seed), salt, hash: await hashPw(hex(crypto.getRandomValues(new Uint8Array(24))), salt),
      name: cleanName(meta.full_name || meta.name || body.name || seed), avatar: cleanAvatar(body.avatar), photo: gPhoto, ...link,
    }).select().single();
    if (e2) throw e2;
    return { session: await newSession(p.id), profile: publicProfile(p), created: true };
  }
  const p = await profileOf(body.session);
  if (!p) fail("لازم تسجّل دخول تاني.");
  if (action === "me") return { profile: publicProfile(p) };
  if (action === "logout") { await sb.from("sessions").delete().eq("token", String(body.session)); return { ok: true }; }
  if (action === "daily") {
    if (!publicProfile(p).dailyReady) fail("خدت هديتك النهارده، تعالى بكرة 🎁");
    const { data: u } = await sb.from("profiles").update({ coins: p.coins + 200, last_daily: new Date().toISOString() }).eq("id", p.id).select().single();
    return { profile: publicProfile(u) };
  }
  if (action === "photo") {
    // Account picture: a small JPEG the client already cropped to 256px, or remove it.
    if (body.remove) {
      const { data: u } = await sb.from("profiles").update({ photo: null }).eq("id", p.id).select().single();
      return { profile: publicProfile(u) };
    }
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(body.data ?? ""));
    if (!m) fail("الصورة مش مظبوطة، جرّب صورة تانية.");
    const bytes = Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0));
    if (bytes.length > 300_000 || bytes[0] !== 0xff || bytes[1] !== 0xd8) fail("الصورة كبيرة أو مش مظبوطة.");
    const path = `${p.id}.jpg`;
    const { error } = await sb.storage.from("avatars").upload(path, bytes, { contentType: "image/jpeg", upsert: true });
    if (error) throw error;
    const url = sb.storage.from("avatars").getPublicUrl(path).data.publicUrl + "?v=" + Date.now();
    const { data: u } = await sb.from("profiles").update({ photo: url }).eq("id", p.id).select().single();
    return { profile: publicProfile(u) };
  }
  if (action === "profile") {
    const { data: u } = await sb.from("profiles").update({ name: cleanName(body.name || p.name), avatar: cleanAvatar(body.avatar) }).eq("id", p.id).select().single();
    return { profile: publicProfile(u) };
  }
  return null;
}
async function seatFor(body: any, strict = false) {
  const p = await profileOf(body.session);
  if (strict && p?.banned_until && new Date(p.banned_until).getTime() > Date.now()) fail("حسابك موقوف مؤقتًا بسبب بلاغات من لاعيبة تانيين.");
  return p ? { name: p.name, username: p.username, avatar: p.avatar, photo: p.photo ?? null, frame: p.equipped?.frame ?? "none", level: Math.floor((1 + Math.sqrt(1 + (p.xp ?? 0) / 25)) / 2), coins: p.coins, pid: p.id, bot: false } : { name: cleanName(body.name), avatar: cleanAvatar(body.avatar), bot: false };
}
// Money checks for a seat about to sit at a staked table; coins never get stored in the public seat.
function checkStake(st: any, stake: number) {
  if (stake && !st.pid) fail(`الترابيزة دي عليها رهان ${stake} عملة، لازم تدخل بحسابك.`);
  if (stake && st.coins < stake) fail(`الترابيزة دي عليها رهان ${stake} عملة، وعملاتك مش مكفّية.`);
  delete st.coins;
  return st;
}
// Take the stakes, deal, let bots fill the empty chairs, and save. Used by start, rematch and quick-play autostart.
async function begin(room: any, sec: any) {
  const paid: number[] = [];
  if (room.stake) {
    for (let s = 0; s < 4; s++) {
      const st = room.seats[s];
      if (!st?.pid || st.bot) continue;
      const { data: ok } = await sb.rpc("pay_stake", { pid: st.pid, amt: room.stake });
      if (!ok) {
        for (const q of paid) await sb.rpc("pay_stake", { pid: room.seats[q].pid, amt: -room.stake });
        fail(`${st.name} عملاته مش مكفّية للرهان.`);
      }
      paid.push(s);
    }
  }
  const { seats, G, frames } = startGame(room.seats, room.speed, room.mode);
  G.stake = room.stake ?? 0; G.paid = paid; G.kills = [0, 0, 0, 0];
  try {
    await save(room, sec, { seats, game: G, status: "playing", state: publicState(G, frames) });
  } catch (e) {
    for (const q of paid) await sb.rpc("pay_stake", { pid: room.seats[q].pid, amt: -room.stake });
    throw e;
  }
}
const QUICK_WAIT_MS = 20000;

const names = (seats: any[]) => seats.map((s) => s?.name ?? "؟");
const snap = (G: any) => ({ pieces: G.pieces, last: G.last, msg: G.msg, cur: G.cur, counts: G.hands.map((h: any[]) => h.length) });
const publicState = (G: any, frames: any[]) => ({ ...snap(G), dealer: G.dealer, over: G.over, winner: G.winner, mode: G.mode, stake: G.stake ?? 0, rewards: G.rewards ?? null, deadline: G.deadline ?? null, frames: frames.slice(-6) });
// Start the clock for whoever's turn it is (bots and finished games have none).
function stamp(G: any, seats: any[], speed = "normal") { G.deadline = G.over || seats[G.cur]?.bot ? null : Date.now() + (TURN_MS[speed] ?? 30000); }
// A bot sits in for a player who left or ran out of time; their token keeps the seat so they can come back.
function botify(seats: any[], s: number) { const out = seats.slice(); out[s] = { ...out[s], bot: true, away: true }; return out; }

function runBots(G: any, seats: any[], frames: any[]) {
  let guard = 0;
  while (!G.over && seats[G.cur]?.bot && guard++ < 2000) {
    const pl = G.cur, { ci, move } = J.botChoose(G, pl, seats[pl]?.persona);
    const before = G.pieces.map((a: number[]) => a.slice());
    J.apply(G, pl, ci, move, names(seats));
    credit(before, G, pl);
    frames.push({ ...snap(G), say: reaction(before, G, pl, seats, move) });
  }
}
function seatOf(sec: any, token: string) {
  const s = (sec.tokens as (string | null)[]).indexOf(String(token || ""));
  if (s < 0) fail("إنت مش قاعد في الأوضة دي.");
  return s;
}
function startGame(seats: any[], speed: string, mode: string) {
  let b = 0;
  const cast = BOTS.slice().sort(() => Math.random() - 0.5);
  const filled = seats.map((s) => s ?? { ...cast[b++], bot: true });
  const G = J.newGame(mode === "complex" ? "complex" : "classic");
  G.msg = `اللعب بدأ. الدور على ${filled[G.cur].name}.`;
  const frames = [snap(G)];
  runBots(G, filled, frames);
  stamp(G, filled, speed);
  return { seats: filled, G, frames };
}

async function handle(body: any) {
  const { action } = body;
  const acc = await accountAction(action, body);
  if (acc) return acc;
  if (action === "create") {
    const code = newCode(), token = crypto.randomUUID();
    const mode = body.mode === "complex" ? "complex" : "classic";
    const stake = STAKES.includes(Number(body.stake)) ? Number(body.stake) : 0;
    const seats = [checkStake(await seatFor(body), stake), null, null, null];
    const { data: room, error } = await sb.from("rooms").insert({ code, seats, status: "lobby", mode, stake }).select().single();
    if (error) throw error;
    const { error: e2 } = await sb.from("room_secrets").insert({ room_id: room.id, tokens: [token, null, null, null] });
    if (e2) throw e2;
    return { code, token, seat: 0 };
  }
  if (action === "quick") {
    // Find a public table with the same game and stake that is still filling up; otherwise open one.
    const mode = body.mode === "complex" ? "complex" : "classic";
    const stake = STAKES.includes(Number(body.stake)) ? Number(body.stake) : 0;
    const me = checkStake(await seatFor(body, true), stake);
    const { data: open } = await sb.from("rooms").select("*").eq("public", true).eq("status", "lobby").eq("mode", mode).eq("stake", stake)
      .gte("created_at", new Date(Date.now() - 60e3).toISOString()).order("created_at", { ascending: true }).limit(6);
    for (const room of open ?? []) {
      if (me.pid && room.seats.some((s: any) => s?.pid === me.pid)) continue;
      const seat = [0, 2, 1, 3].find((s) => !room.seats[s]);
      if (seat === undefined) continue;
      const { data: sec } = await sb.from("room_secrets").select("*").eq("room_id", room.id).single();
      const token = crypto.randomUUID(), seats = room.seats.slice(), tokens = sec.tokens.slice();
      seats[seat] = me; tokens[seat] = token;
      try { await save(room, sec, { seats, tokens }); } catch (e) { if (e instanceof UserError) continue; throw e; }
      if (seats.every(Boolean)) {
        const v = sec.version + 1;
        try { await begin({ ...room, seats, version: v }, { ...sec, tokens, version: v }); } catch (e) { if (!(e instanceof UserError)) throw e; }
      }
      return { code: room.code, token, seat, quick: true };
    }
    const code = newCode(), token = crypto.randomUUID();
    const { data: room, error } = await sb.from("rooms").insert({
      code, seats: [me, null, null, null], status: "lobby", mode, stake, public: true, starts_at: new Date(Date.now() + QUICK_WAIT_MS).toISOString(),
    }).select().single();
    if (error) throw error;
    const { error: e2 } = await sb.from("room_secrets").insert({ room_id: room.id, tokens: [token, null, null, null] });
    if (e2) throw e2;
    return { code, token, seat: 0, quick: true };
  }
  const { room, sec } = await load(body.code);
  if (action === "join") {
    if (room.status !== "lobby") fail("اللعب بدأ خلاص في الأوضة دي.");
    const seat = [0, 2, 1, 3].find((s) => !room.seats[s]);
    if (seat === undefined) fail("الأوضة مليانة.");
    const token = crypto.randomUUID();
    const seats = room.seats.slice(), tokens = sec.tokens.slice();
    seats[seat] = checkStake(await seatFor(body, true), room.stake ?? 0);
    tokens[seat] = token;
    await save(room, sec, { seats, tokens });
    return { code: room.code, token, seat };
  }
  const seat = seatOf(sec, body.token);
  if (action === "hand") {
    return { seat, hand: sec.game?.hands?.[seat] ?? [], version: sec.version };
  }
  if (action === "start" || action === "rematch") {
    if (action === "start" && (seat !== 0 || room.public)) fail("صاحب الأوضة بس هو اللي يبدأ.");
    if (action === "rematch" && room.seats[seat]?.away) fail("ارجع للعب الأول.");
    if (action === "start" && room.status !== "lobby") fail("اللعب بدأ خلاص.");
    if (action === "rematch" && !sec.game?.over) fail("الجيم لسه مخلصش.");
    await begin(room, sec);
    return { ok: true };
  }
  if (action === "autostart") {
    // Anyone at a quick-play table can kick it off once the wait is over; the version lock lets only one win.
    if (!room.public || room.status !== "lobby") return { ok: true };
    if (Date.now() < new Date(room.starts_at).getTime()) fail("لسه بندوّر على لاعيبة.");
    await begin(room, sec);
    return { ok: true };
  }
  if (action === "play") {
    const G = sec.game;
    if (!G || G.over) fail("مفيش جيم شغال.");
    if (G.cur !== seat) fail("مش دورك.");
    const ci = Number(body.ci), hand = G.hands[seat];
    if (!Number.isInteger(ci) || ci < 0 || ci >= hand.length) fail("ورقة غلط.");
    let move = null;
    if (J.anyMove(G, seat, hand, G.mode)) {
      const keys = Array.isArray(body.keys) ? body.keys.map(String) : [];
      move = J.gen(G, seat, hand[ci], G.mode).find((m) => m.keys.length === keys.length && m.keys.every((k, i) => k === keys[i]));
      if (!move) fail("الحركة دي مش مسموحة.");
    }
    const before = G.pieces.map((a: number[]) => a.slice());
    J.apply(G, seat, ci, move, names(room.seats));
    credit(before, G, seat);
    const frames = [{ ...snap(G), say: reaction(before, G, seat, room.seats, move) }];
    runBots(G, room.seats, frames);
    stamp(G, room.seats, room.speed);
    await award(G, room.seats);
    await save(room, sec, { game: G, status: G.over ? "over" : "playing", state: publicState(G, frames) });
    return { ok: true };
  }
  if (action === "timeout" || action === "leave") {
    if (room.status === "lobby") {
      if (action === "timeout") return { ok: true };
      const seats = room.seats.slice(), tokens = sec.tokens.slice();
      seats[seat] = null; tokens[seat] = null;
      if ((seat === 0 && !room.public) || seats.every((s: any) => !s)) { await sb.from("rooms").delete().eq("id", room.id); return { ok: true }; }
      await save(room, sec, { seats, tokens });
      return { ok: true };
    }
    const G = sec.game;
    let who = seat;
    if (action === "timeout") {
      who = G?.cur;
      if (!G || G.over || room.seats[who]?.bot) return { ok: true };
      if (!G.deadline || Date.now() < G.deadline) fail("لسه في وقت.");
    }
    if (room.seats[who]?.away) return { ok: true };
    const seats = botify(room.seats, who);
    G.msg = `${seats[who].name} ${action === "leave" ? "خرج" : "خلص وقته"}، وبوت قعد مكانه.`;
    const frames = [snap(G)];
    runBots(G, seats, frames);
    stamp(G, seats, room.speed);
    await award(G, seats);
    await save(room, sec, { seats, game: G, status: G.over ? "over" : "playing", state: publicState(G, frames) });
    return { ok: true };
  }
  if (action === "speed") {
    if (seat !== 0 || room.public) fail("صاحب الأوضة بس هو اللي يغيّر السرعة.");
    const speed = String(body.speed);
    if (!(speed in TURN_MS)) fail("سرعة مش معروفة.");
    // frames cleared so clients do not replay the last moves when only the speed changed
    await save(room, sec, { speed, state: room.status === "lobby" ? room.state : { ...room.state, frames: [] } });
    return { ok: true };
  }
  if (action === "mode") {
    if (seat !== 0 || room.public) fail("صاحب الأوضة بس هو اللي يغيّر نوع اللعب.");
    if (room.status !== "lobby") fail("نوع اللعب بيتغيّر قبل ما الجيم يبدأ بس.");
    const mode = body.mode === "complex" ? "complex" : "classic";
    await save(room, sec, { mode });
    return { ok: true };
  }
  if (action === "back") {
    if (!room.seats[seat]?.away) return { ok: true };
    const seats = room.seats.slice();
    const { away: _a, ...rest } = seats[seat];
    seats[seat] = { ...rest, bot: false };
    const G = sec.game;
    if (G && !G.over) G.msg = `${seats[seat].name} رجع للعب.`;
    await save(room, sec, { seats, game: G, state: G ? publicState(G, [snap(G)]) : room.state });
    return { ok: true };
  }
  fail("طلب مش معروف.");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  try {
    return json(await handle(await req.json()));
  } catch (e) {
    if (e instanceof UserError) return json({ error: e.message }, 400);
    console.error(e);
    return json({ error: "حصلت مشكلة في السيرفر." }, 500);
  }
});
