import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import * as trix from "./trix.js";
import * as tarneeb from "./tarneeb.js";
import * as basra from "./basra.js";
import * as hand from "./hand.js";

// Card tables (trix, tarneeb, basra, hand): vs bots, with friends by code, or quick-play.
// Each game module exposes create / legal / act / bot / pub / hand / seats / teams.
const GAMES: Record<string, any> = { trix, tarneeb, basra, hand };
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
class UserError extends Error {}
const fail = (m: string): never => { throw new UserError(m); };

const TURN_MS = 30000, QUICK_WAIT_MS = 20000, ROUND_PAUSE_MS = 5000;
const BOTS = [
  { name: "حماده", avatar: "🦊", photo: "/bots/hamada.svg", level: "normal" },
  { name: "موري", avatar: "🦉", photo: "/bots/mory.svg", level: "hard" },
  { name: "سمسمه", avatar: "🐱", photo: "/bots/semsema.svg", level: "hard" },
  { name: "توتي", avatar: "🐥", photo: "/bots/toty.svg", level: "normal" },
  { name: "هزوره", avatar: "🎭", photo: "/bots/hazoura.svg", level: "hard" },
  { name: "ميمي", avatar: "🐰", photo: "/bots/mimi.svg", level: "normal" },
];
const AVATARS = ["🦁","🐯","🦊","🐼","🐨","🐸","🦉","🐙","🦄","🐲","👑","⭐","🌙","🔥","⚽","🎯"];
const cleanAvatar = (a: unknown) => (AVATARS.includes(String(a)) ? String(a) : "🙂");
const cleanName = (n: unknown) => String(n ?? "").replace(/[<>&"']/g, "").trim().slice(0, 16) || "لاعب";
const lvl = (xp: number) => Math.floor((1 + Math.sqrt(1 + (xp ?? 0) / 25)) / 2);
function newCode() {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(crypto.getRandomValues(new Uint32Array(5)), (x) => a[x % a.length]).join("");
}
// The game and its options, cleaned; kind groups quick-play tables that play the same thing.
function setup(body: any) {
  const game = String(body.game ?? "");
  if (!GAMES[game]) fail("اللعبة دي مش موجودة.");
  const opts: any = {};
  if (game === "trix") opts.mode = body.mode === "complex" ? "complex" : "trix";
  if (game === "basra") opts.n = Number(body.n) === 2 ? 2 : 4;
  return { game, opts, n: GAMES[game].seats(opts), kind: [game, opts.mode ?? "", opts.n ?? ""].join(":") };
}
async function seatFor(body: any, strict = false) {
  let p: any = null;
  if (body.session) {
    const { data: s } = await sb.from("sessions").select("profile_id").eq("token", String(body.session)).maybeSingle();
    if (s) p = (await sb.from("profiles").select("*").eq("id", s.profile_id).maybeSingle()).data;
  }
  if (strict && p?.banned_until && new Date(p.banned_until).getTime() > Date.now()) fail("حسابك موقوف مؤقتًا بسبب بلاغات من لاعيبة تانيين.");
  return p ? { name: p.name, username: p.username, avatar: p.avatar, photo: p.photo ?? null, frame: p.equipped?.frame ?? "none", level: lvl(p.xp), pid: p.id, bot: false }
    : { name: cleanName(body.name), avatar: cleanAvatar(body.avatar), bot: false };
}
async function load(code: string) {
  const { data: room } = await sb.from("cards_rooms").select("*").eq("code", String(code || "").toUpperCase()).maybeSingle();
  if (!room) fail("الترابيزة دي مش موجودة.");
  const { data: sec } = await sb.from("cards_secrets").select("*").eq("room_id", room.id).single();
  return { room, sec };
}
// cards_secrets.version is the lock: a write only lands if nobody else wrote since we read
async function save(room: any, sec: any, patch: { tokens?: unknown; game?: unknown; seats?: unknown; status?: string; state?: unknown }) {
  const { data, error } = await sb.from("cards_secrets").update({ tokens: patch.tokens ?? sec.tokens, game: patch.game ?? sec.game, version: sec.version + 1 })
    .eq("room_id", room.id).eq("version", sec.version).select("room_id");
  if (error) throw error;
  if (!data?.length) fail("حصل تعارض، جرّب تاني.");
  const { error: e2 } = await sb.from("cards_rooms").update({
    seats: patch.seats ?? room.seats, status: patch.status ?? room.status, state: patch.state ?? room.state,
    version: sec.version + 1, updated_at: new Date().toISOString(),
  }).eq("id", room.id);
  if (e2) throw e2;
}
const seatOf = (sec: any, token: unknown) => { const s = sec.tokens.indexOf(String(token || "")); if (s < 0) fail("إنت مش قاعد على الترابيزة دي."); return s; };
const snap = (E: any, G: any) => ({ ...E.pub(G), ev: G.ev });
const publicState = (E: any, G: any, frames: any[]) => ({ ...snap(E, G), game: G.game, n: G.n, rewards: G.rewards ?? null, deadline: G.deadline ?? null, frames: frames.slice(-16) });
// Let bots play until a human has to act, then start that human's clock.
function run(E: any, G: any, seats: any[], frames: any[]) {
  let ended = false;
  for (let guard = 0; guard < 4000 && !G.over && seats[G.cur]?.bot; guard++) {
    E.act(G, G.cur, E.bot(G, G.cur, seats[G.cur].level));
    frames.push(snap(E, G));
    if (G.ev?.k === "end") ended = true;
  }
  G.deadline = G.over || G.cur == null || seats[G.cur]?.bot ? null : Date.now() + TURN_MS + (ended ? ROUND_PAUSE_MS : 0);
}
async function award(G: any, seats: any[]) {
  if (!G.over || G.awarded) return;
  G.awarded = true; G.rewards = {};
  for (let s = 0; s < G.n; s++) {
    const st = seats[s];
    if (!st?.pid || st.away) continue;
    const won = (G.winners ?? []).includes(s);
    const { data } = await sb.rpc("finish_player", { pid: st.pid, won, k: 0, complex: false, payout: 0 });
    if (data) G.rewards[s] = data;
    await sb.rpc("finish_extra", { pid: st.pid, won, k: 0 });
  }
}
async function start(room: any, sec: any, seats = room.seats) {
  const E = GAMES[room.game], cast = BOTS.slice().sort(() => Math.random() - 0.5);
  let b = 0;
  const filled = seats.slice(0, room.n).map((s: any) => s ?? { ...cast[b++], bot: true });
  const G = E.create(room.opts), frames = [snap(E, G)];
  run(E, G, filled, frames);
  await save(room, sec, { seats: filled, game: G, status: "playing", state: publicState(E, G, frames) });
}
const ORDER: Record<number, number[]> = { 2: [0, 1], 4: [0, 2, 1, 3] };

async function handle(body: any) {
  const { action } = body;
  if (action === "create" || action === "quick") {
    const { game, opts, n, kind } = setup(body);
    const me = await seatFor(body, action === "quick");
    if (action === "quick") {
      const { data: rooms } = await sb.from("cards_rooms").select("*").eq("public", true).eq("status", "lobby").eq("kind", kind)
        .gte("created_at", new Date(Date.now() - 60e3).toISOString()).order("created_at", { ascending: true }).limit(6);
      for (const room of rooms ?? []) {
        if (me.pid && room.seats.some((s: any) => s?.pid === me.pid)) continue;
        const seat = ORDER[n].find((s) => !room.seats[s]);
        if (seat === undefined) continue;
        const { data: sec } = await sb.from("cards_secrets").select("*").eq("room_id", room.id).single();
        const token = crypto.randomUUID(), seats = room.seats.slice(), tokens = sec.tokens.slice();
        seats[seat] = me; tokens[seat] = token;
        try { await save(room, sec, { seats, tokens }); } catch (e) { if (e instanceof UserError) continue; throw e; }
        if (seats.every(Boolean)) {
          const v = sec.version + 1;
          try { await start({ ...room, seats, version: v }, { ...sec, tokens, version: v }, seats); } catch (e) { if (!(e instanceof UserError)) throw e; }
        }
        return { code: room.code, token, seat, game };
      }
    }
    const code = newCode(), token = crypto.randomUUID(), pub = action === "quick";
    const { data: room, error } = await sb.from("cards_rooms").insert({
      code, game, kind, opts, n, seats: Array.from({ length: n }, (_, i) => (i === 0 ? me : null)), status: "lobby", public: pub,
      starts_at: pub ? new Date(Date.now() + QUICK_WAIT_MS).toISOString() : null,
    }).select().single();
    if (error) throw error;
    const { data: sec, error: e2 } = await sb.from("cards_secrets").insert({ room_id: room.id, tokens: Array.from({ length: n }, (_, i) => (i === 0 ? token : null)) }).select().single();
    if (e2) throw e2;
    if (action === "create" && body.bots === true) await start(room, sec);
    return { code, token, seat: 0, game };
  }
  const { room, sec } = await load(body.code);
  const E = GAMES[room.game];
  if (action === "join") {
    if (room.status !== "lobby") fail("اللعب بدأ خلاص على الترابيزة دي.");
    const seat = ORDER[room.n].find((s) => !room.seats[s]);
    if (seat === undefined) fail("الترابيزة دي مليانة.");
    const token = crypto.randomUUID(), seats = room.seats.slice(), tokens = sec.tokens.slice();
    seats[seat] = await seatFor(body, true); tokens[seat] = token;
    await save(room, sec, { seats, tokens });
    if (room.n === 2) await start({ ...room, seats, version: sec.version + 1 }, { ...sec, tokens, version: sec.version + 1 }, seats);
    return { code: room.code, token, seat, game: room.game };
  }
  const seat = seatOf(sec, body.token);
  const G = sec.game;
  if (action === "hand") return { seat, hand: G ? E.hand(G, seat) : [], legal: G && !G.over && G.cur === seat ? E.legal(G, seat) : [], version: sec.version };
  if (action === "start") {
    if (seat !== 0 || room.public) fail("صاحب الترابيزة بس هو اللي يبدأ.");
    if (room.status !== "lobby") return { ok: true };
    await start(room, sec);
    return { ok: true };
  }
  if (action === "autostart") {
    if (!room.public || room.status !== "lobby") return { ok: true };
    if (Date.now() < new Date(room.starts_at).getTime()) fail("لسه بندوّر على لاعيبة.");
    await start(room, sec);
    return { ok: true };
  }
  if (action === "rematch") {
    if (!G?.over) fail("الماتش لسه مخلصش.");
    if (room.seats[seat]?.away) fail("ارجع للعب الأول.");
    await start(room, sec, room.seats.map((s: any) => (s?.bot && !s.away ? null : s)));
    return { ok: true };
  }
  if (action === "play") {
    if (!G || G.over) fail("مفيش ماتش شغال.");
    if (G.cur !== seat) fail("مش دورك.");
    const id = String(body.id ?? "");
    if (!E.legal(G, seat).some((x: any) => x.id === id)) fail("الحركة دي مش مسموحة.");
    E.act(G, seat, id);
    const frames = [snap(E, G)];
    run(E, G, room.seats, frames);
    if (!G.over && G.cur === seat && !G.deadline) G.deadline = Date.now() + TURN_MS;
    await award(G, room.seats);
    await save(room, sec, { game: G, status: G.over ? "over" : "playing", state: publicState(E, G, frames) });
    return { ok: true };
  }
  if (action === "timeout" || action === "leave") {
    if (room.status === "lobby") {
      if (action === "timeout") return { ok: true };
      const seats = room.seats.slice(), tokens = sec.tokens.slice();
      seats[seat] = null; tokens[seat] = null;
      if ((seat === 0 && !room.public) || seats.every((s: any) => !s)) { await sb.from("cards_rooms").delete().eq("id", room.id); return { ok: true }; }
      await save(room, sec, { seats, tokens });
      return { ok: true };
    }
    if (!G || G.over) return { ok: true };
    const who = action === "timeout" ? G.cur : seat;
    if (action === "timeout" && (!G.deadline || Date.now() < G.deadline)) fail("لسه في وقت.");
    if (room.seats[who]?.away) return { ok: true };
    const seats = room.seats.slice();
    seats[who] = { ...seats[who], bot: true, away: true, level: "normal" };
    const frames = [snap(E, G)];
    run(E, G, seats, frames);
    await award(G, seats);
    await save(room, sec, { seats, game: G, status: G.over ? "over" : "playing", state: publicState(E, G, frames) });
    return { ok: true };
  }
  if (action === "back") {
    if (!room.seats[seat]?.away) return { ok: true };
    const seats = room.seats.slice();
    const { away: _a, level: _l, ...rest } = seats[seat];
    seats[seat] = { ...rest, bot: false };
    if (G && !G.over && G.cur === seat) G.deadline = Date.now() + TURN_MS;
    await save(room, sec, { seats, game: G, state: G ? publicState(E, G, [snap(E, G)]) : room.state });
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
