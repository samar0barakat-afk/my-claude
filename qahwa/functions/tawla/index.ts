import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import * as T from "./tawla.js";

// Backgammon tables: vs a bot, with a friend by code, or quick-play with anyone.
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
class UserError extends Error {}
const fail = (m: string): never => { throw new UserError(m); };

const TURN_MS = 40000, QUICK_WAIT_MS = 20000;
// the same six cafe regulars as in Jackaroo; level decides how well they play backgammon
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
  const { data: room } = await sb.from("tawla_rooms").select("*").eq("code", String(code || "").toUpperCase()).maybeSingle();
  if (!room) fail("الترابيزة دي مش موجودة.");
  const { data: sec } = await sb.from("tawla_secrets").select("*").eq("room_id", room.id).single();
  return { room, sec };
}
// version is the lock: a write only lands if nobody else wrote since we read
async function save(room: any, patch: any, tokens?: unknown) {
  const { data, error } = await sb.from("tawla_rooms").update({ ...patch, version: room.version + 1, updated_at: new Date().toISOString() })
    .eq("id", room.id).eq("version", room.version).select("id");
  if (error) throw error;
  if (!data?.length) fail("حصل تعارض، جرّب تاني.");
  if (tokens) await sb.from("tawla_secrets").update({ tokens }).eq("room_id", room.id);
}
const seatOf = (sec: any, token: unknown) => { const s = sec.tokens.indexOf(String(token || "")); if (s < 0) fail("إنت مش قاعد على الترابيزة دي."); return s; };

// Roll for whoever plays next; bots (and players with nothing to play) go on automatically.
function advance(S: any, seats: any[]) {
  for (let guard = 0; guard < 400 && !S.over; guard++) {
    S.dice = T.roll();
    const all = T.turns(S.b, S.cur, S.dice);
    if (!all[0].moves.length) { S.log.push({ p: S.cur, dice: S.dice, moves: [] }); S.cur = 1 - S.cur; continue; }
    if (!seats[S.cur]?.bot) { S.deadline = Date.now() + TURN_MS; return; }
    const t = T.botTurn(S.b, S.cur, S.dice, seats[S.cur].level ?? "normal");
    finishTurn(S, t.b, t.moves.map((m: number[]) => [m[0], m[1]]));
  }
  S.deadline = null;
}
function finishTurn(S: any, nb: any, moves: number[][]) {
  const hits = nb.bar[1 - S.cur] - S.b.bar[1 - S.cur];
  S.hits[S.cur] += Math.max(0, hits);
  S.log.push({ p: S.cur, dice: S.dice, moves });
  if (S.log.length > 8) S.log = S.log.slice(-8);
  S.b = nb;
  if (T.won(nb, S.cur)) { S.over = true; S.winner = S.cur; S.deadline = null; return; }
  S.cur = 1 - S.cur;
}
async function award(S: any, seats: any[]) {
  if (!S.over || S.awarded) return;
  S.awarded = true; S.rewards = {};
  for (let s = 0; s < 2; s++) {
    const st = seats[s];
    if (!st?.pid || st.away) continue;
    const won = s === S.winner;
    const { data } = await sb.rpc("finish_player", { pid: st.pid, won, k: S.hits[s], complex: false, payout: 0 });
    if (data) S.rewards[s] = data;
    await sb.rpc("finish_extra", { pid: st.pid, won, k: S.hits[s] });
  }
}
function begin(seats: any[]) {
  const cast = BOTS.slice().sort(() => Math.random() - 0.5);
  const filled = seats.map((s, i) => s ?? { ...cast[i], bot: true });
  // opening roll: higher die starts, doubles roll again
  let a = 0, b = 0;
  while (a === b) { a = 1 + Math.floor(Math.random() * 6); b = 1 + Math.floor(Math.random() * 6); }
  const S: any = { b: T.START(), cur: a > b ? 0 : 1, dice: null, log: [], hits: [0, 0], over: false, winner: null, deadline: null, rewards: null, opening: [a, b] };
  advance(S, filled);
  return { seats: filled, S };
}

async function handle(body: any) {
  const { action } = body;
  if (action === "create" || action === "quick") {
    const me = await seatFor(body, action === "quick");
    if (action === "quick") {
      const { data: open } = await sb.from("tawla_rooms").select("*").eq("public", true).eq("status", "lobby")
        .gte("created_at", new Date(Date.now() - 60e3).toISOString()).order("created_at", { ascending: true }).limit(5);
      for (const room of open ?? []) {
        if (room.seats[1] || (me.pid && room.seats[0]?.pid === me.pid)) continue;
        const { data: sec } = await sb.from("tawla_secrets").select("*").eq("room_id", room.id).single();
        const token = crypto.randomUUID(), tokens = [sec.tokens[0], token];
        const { seats, S } = begin([room.seats[0], me]);
        try { await save(room, { seats, state: S, status: "playing" }, tokens); } catch (e) { if (e instanceof UserError) continue; throw e; }
        return { code: room.code, token, seat: 1 };
      }
    }
    const code = newCode(), token = crypto.randomUUID(), bots = body.bots === true;
    let seats: any[] = [me, null], state: any = null, status = "lobby";
    if (bots) { const g = begin(seats); seats = g.seats; state = g.S; status = "playing"; }
    const { data: room, error } = await sb.from("tawla_rooms").insert({
      code, seats, state, status, public: action === "quick", starts_at: action === "quick" ? new Date(Date.now() + QUICK_WAIT_MS).toISOString() : null,
    }).select().single();
    if (error) throw error;
    await sb.from("tawla_secrets").insert({ room_id: room.id, tokens: [token, null] });
    return { code, token, seat: 0 };
  }
  const { room, sec } = await load(body.code);
  if (action === "join") {
    if (room.status !== "lobby" || room.seats[1]) fail("الترابيزة دي مليانة.");
    const token = crypto.randomUUID(), me = await seatFor(body, true);
    const { seats, S } = begin([room.seats[0], me]);
    await save(room, { seats, state: S, status: "playing" }, [sec.tokens[0], token]);
    return { code: room.code, token, seat: 1 };
  }
  const seat = seatOf(sec, body.token);
  if (action === "autostart" || action === "start") {
    if (room.status !== "lobby") return { ok: true };
    if (action === "autostart" && (!room.public || Date.now() < new Date(room.starts_at).getTime())) fail("لسه بندوّر على لاعب.");
    const { seats, S } = begin(room.seats);
    await save(room, { seats, state: S, status: "playing" });
    return { ok: true };
  }
  if (action === "rematch") {
    if (!room.state?.over) fail("الماتش لسه مخلصش.");
    if (room.seats[seat]?.away) fail("ارجع للعب الأول.");
    const { seats, S } = begin(room.seats.map((s: any) => (s?.bot && !s.away ? null : s)));
    await save(room, { seats, state: S, status: "playing" });
    return { ok: true };
  }
  const S = room.state;
  if (action === "play") {
    if (!S || S.over) fail("مفيش ماتش شغال.");
    if (S.cur !== seat) fail("مش دورك.");
    const nb = T.replay(S.b, seat, S.dice, body.moves);
    if (!nb) fail("الحركة دي مش مسموحة.");
    finishTurn(S, nb, body.moves.map((m: any) => [Number(m[0]), Number(m[1])]));
    advance(S, room.seats);
    await award(S, room.seats);
    await save(room, { state: S, status: S.over ? "over" : "playing" });
    return { ok: true };
  }
  if (action === "timeout" || action === "leave") {
    if (room.status === "lobby") {
      if (action === "leave") await sb.from("tawla_rooms").delete().eq("id", room.id);
      return { ok: true };
    }
    if (!S || S.over) return { ok: true };
    const who = action === "timeout" ? S.cur : seat;
    if (action === "timeout" && (!S.deadline || Date.now() < S.deadline)) fail("لسه في وقت.");
    if (room.seats[who]?.away) return { ok: true };
    const seats = room.seats.slice();
    seats[who] = { ...seats[who], bot: true, away: true, level: "normal" };
    if (S.cur === who) { const t = T.botTurn(S.b, who, S.dice, "normal"); finishTurn(S, t.b, t.moves.map((m: number[]) => [m[0], m[1]])); advance(S, seats); }
    await award(S, seats);
    await save(room, { seats, state: S, status: S.over ? "over" : "playing" });
    return { ok: true };
  }
  if (action === "back") {
    if (!room.seats[seat]?.away) return { ok: true };
    const seats = room.seats.slice();
    const { away: _a, level: _l, ...rest } = seats[seat];
    seats[seat] = { ...rest, bot: false };
    if (S && !S.over && S.cur === seat) S.deadline = Date.now() + TURN_MS;
    await save(room, { seats, state: S });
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
