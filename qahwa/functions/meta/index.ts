import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

// Everything around the game that is not a match: friends, private chat, invites, shop, daily missions.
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

export const MISSIONS = [
  { key: "play5", icon: "🎲", title: "العب ٥ ماتشات", target: 5, reward: 200 },
  { key: "win1", icon: "🏆", title: "اكسب ماتش", target: 1, reward: 150 },
  { key: "win3", icon: "👑", title: "اكسب ٣ ماتشات", target: 3, reward: 400 },
  { key: "kill3", icon: "💥", title: "موّت ٣ حجارة للخصم", target: 3, reward: 120 },
  { key: "complex1", icon: "🎭", title: "العب ماتش كومبلكس", target: 1, reward: 100 },
];
export const CATALOG = [
  { id: "theme:red", kind: "theme", name: "القهوة", price: 0, color: "#e0a54a" },
  { id: "theme:blue", kind: "theme", name: "ملكي", price: 600, color: "#3d8bff" },
  { id: "theme:green", kind: "theme", name: "زمرّدي", price: 600, color: "#1fd08a" },
  { id: "theme:purple", kind: "theme", name: "بنفسجي", price: 900, color: "#a95cff" },
  { id: "theme:gold", kind: "theme", name: "دهبي", price: 1500, color: "#ffc94d" },
  { id: "frame:none", kind: "frame", name: "من غير إطار", price: 0 },
  { id: "frame:gold", kind: "frame", name: "إطار دهبي", price: 500 },
  { id: "frame:fire", kind: "frame", name: "إطار نار", price: 900 },
  { id: "frame:neon", kind: "frame", name: "إطار نيون", price: 1200 },
  { id: "frame:diamond", kind: "frame", name: "إطار ألماظ", price: 2500 },
];
export const level = (xp: number) => Math.floor((1 + Math.sqrt(1 + xp / 25)) / 2);
const levelInfo = (xp: number) => { const l = level(xp); return { level: l, xp, from: 100 * l * (l - 1), to: 100 * (l + 1) * l }; };
const today = () => new Date(Date.now() + 2 * 3600e3).toISOString().slice(0, 10); // Cairo date
const ONLINE_MS = 2 * 60e3;
// ISO week of the Cairo calendar, same as cairo_week() in SQL.
export function cairoWeek(t = Date.now()) {
  const d = new Date(t + 2 * 3600e3); const day = (d.getUTCDay() + 6) % 7;
  const th = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day + 3));
  const y = th.getUTCFullYear(), w = 1 + Math.round(((th.getTime() - Date.UTC(y, 0, 4)) / 864e5 - 3 + (new Date(Date.UTC(y, 0, 4)).getUTCDay() + 6) % 7) / 7);
  return `${y}-${String(w).padStart(2, "0")}`;
}
const CUP_FEE = 200, CUP_GAMES = 5, CLUB_FEE = 1000, CLUB_MAX = 30;
const EMBLEMS = ["🛡️", "🦅", "🐺", "🦁", "🔥", "⚡", "👑", "💎", "🌙", "⭐", "🎯", "🐉"];
const cairoMidnight = () => { const d = new Date(Date.now() + 2 * 3600e3); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) - 2 * 3600e3; };
const weekEnd = () => { const d = new Date(Date.now() + 2 * 3600e3); const day = (d.getUTCDay() + 6) % 7; return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day + 7) - 2 * 3600e3; };
async function people(ids: string[]) {
  if (!ids.length) return [];
  return (await sb.from("profiles").select("id,username,name,avatar,photo,xp,equipped,last_seen,club_id").in("id", ids)).data ?? [];
}
async function clubCard(c: any) {
  const { count } = await sb.from("profiles").select("id", { count: "exact", head: true }).eq("club_id", c.id);
  return { id: c.id, name: c.name, emblem: c.emblem, members: count ?? 0 };
}
const pub = (p: any) => ({ username: p.username, name: p.name, avatar: p.avatar, photo: p.photo ?? null, level: level(p.xp ?? 0),
  frame: p.equipped?.frame ?? "none", online: !!p.last_seen && Date.now() - new Date(p.last_seen).getTime() < ONLINE_MS });

async function me(session: unknown) {
  if (!session) fail("لازم تسجّل دخول الأول.");
  const { data: s } = await sb.from("sessions").select("profile_id").eq("token", String(session)).maybeSingle();
  if (!s) fail("لازم تسجّل دخول تاني.");
  const { data: p } = await sb.from("profiles").select("*").eq("id", s!.profile_id).single();
  return p;
}
async function byName(username: unknown) {
  const { data } = await sb.from("profiles").select("*").eq("username", String(username ?? "").trim().toLowerCase().replace(/^@/, "")).maybeSingle();
  if (!data) fail("مفيش لاعب بالاسم ده.");
  return data;
}
const banned = (p: any) => !!p.banned_until && new Date(p.banned_until).getTime() > Date.now();
const noBan = (p: any) => { if (banned(p)) fail("حسابك موقوف مؤقتًا بسبب بلاغات من لاعيبة تانيين."); };
export const REASONS = ["شتيمة أو قلة أدب", "غش أو تلاعب", "اسم أو صورة مسيئة", "سبام وإزعاج"];
const pair = (x: string, y: string) => (x < y ? { a: x, b: y } : { a: y, b: x });
async function friendship(x: string, y: string) {
  const k = pair(x, y);
  const { data } = await sb.from("friendships").select("*").eq("a", k.a).eq("b", k.b).maybeSingle();
  return data;
}
async function mustBeFriends(x: string, y: string) {
  const f = await friendship(x, y);
  if (f?.status !== "accepted") fail("لازم تكونوا أصحاب الأول.");
}

export async function handle(body: any) {
  const { action } = body;
  if (action === "catalog") return { items: CATALOG, missions: MISSIONS };
  const p = await me(body.session);

  if (action === "ping") {
    // heartbeat: marks you online and returns the numbers for the red badges
    await sb.from("profiles").update({ last_seen: new Date().toISOString() }).eq("id", p.id);
    const [{ count: unread }, { data: fr }, { data: inv }, { data: ms }] = await Promise.all([
      sb.from("dms").select("id", { count: "exact", head: true }).eq("recipient", p.id).eq("read", false),
      sb.from("friendships").select("requested_by,status").or(`a.eq.${p.id},b.eq.${p.id}`).eq("status", "pending"),
      sb.from("invites").select("id,code,created_at,sender").eq("recipient", p.id).gte("created_at", new Date(Date.now() - 10 * 60e3).toISOString()).order("created_at", { ascending: false }).limit(5),
      sb.from("player_missions").select("key,progress,claimed").eq("profile_id", p.id).eq("day", today()),
    ]);
    const senders = inv?.length ? (await sb.from("profiles").select("id,name,avatar,photo").in("id", inv.map((i: any) => i.sender))).data ?? [] : [];
    const { data: prizes } = await sb.rpc("claim_prizes", { pid: p.id });
    if (prizes?.length) p.coins += prizes.reduce((a: number, x: any) => a + x.reward, 0);
    const ready = MISSIONS.filter((m) => { const r = ms?.find((x: any) => x.key === m.key); return r && !r.claimed && r.progress >= m.target; }).length;
    return {
      unread: unread ?? 0, requests: (fr ?? []).filter((f: any) => f.requested_by !== p.id).length, missions: ready,
      invites: (inv ?? []).map((i: any) => { const s = senders.find((x: any) => x.id === i.sender); return { id: i.id, code: i.code, at: i.created_at, from: s ? { name: s.name, avatar: s.avatar, photo: s.photo } : null }; }),
      coins: p.coins, ...levelInfo(p.xp ?? 0), bannedUntil: banned(p) ? p.banned_until : null, prizes: prizes ?? [],
    };
  }

  if (action === "missions") {
    const { data } = await sb.from("player_missions").select("key,progress,claimed").eq("profile_id", p.id).eq("day", today());
    return {
      ...levelInfo(p.xp ?? 0), coins: p.coins, kills: p.kills ?? 0, wins: p.wins, games: p.games,
      missions: MISSIONS.map((m) => { const r = data?.find((x: any) => x.key === m.key); return { ...m, progress: Math.min(r?.progress ?? 0, m.target), claimed: !!r?.claimed }; }),
    };
  }
  if (action === "claim") {
    const m = MISSIONS.find((x) => x.key === body.key) ?? fail("مهمة مش معروفة.");
    const { data: ok } = await sb.rpc("claim_mission", { pid: p.id, k: m.key, target: m.target, reward: m.reward });
    if (!ok) fail("المهمة دي لسه ماخلصتش أو أخدت جايزتها.");
    return { ok: true, reward: m.reward };
  }

  if (action === "shop") return { items: CATALOG, owned: p.owned, equipped: p.equipped, coins: p.coins };
  if (action === "buy") {
    const it = CATALOG.find((x) => x.id === body.item) ?? fail("الحاجة دي مش موجودة.");
    if (p.owned.includes(it.id)) fail("إنت عندك دي خلاص.");
    if (p.coins < it.price) fail(`محتاج ${it.price - p.coins} عملة كمان.`);
    const { data: ok } = await sb.rpc("buy_item", { pid: p.id, item: it.id, price: it.price });
    if (!ok) fail("العملية ماتمّتش، جرّب تاني.");
    const equipped = { ...p.equipped, [it.kind]: it.id.split(":")[1] };
    await sb.from("profiles").update({ equipped }).eq("id", p.id);
    return { ok: true, equipped };
  }
  if (action === "equip") {
    const it = CATALOG.find((x) => x.id === body.item) ?? fail("الحاجة دي مش موجودة.");
    if (!p.owned.includes(it.id)) fail("لازم تشتريها الأول.");
    const equipped = { ...p.equipped, [it.kind]: it.id.split(":")[1] };
    await sb.from("profiles").update({ equipped }).eq("id", p.id);
    return { ok: true, equipped };
  }

  if (action === "friends") {
    const { data: rows } = await sb.from("friendships").select("*").or(`a.eq.${p.id},b.eq.${p.id}`);
    const ids = (rows ?? []).map((r: any) => (r.a === p.id ? r.b : r.a));
    const { data: people } = ids.length ? await sb.from("profiles").select("id,username,name,avatar,photo,xp,equipped,last_seen").in("id", ids) : { data: [] };
    const { data: un } = await sb.from("dms").select("sender").eq("recipient", p.id).eq("read", false);
    const out: any = { friends: [], incoming: [], outgoing: [] };
    for (const r of rows ?? []) {
      const other = (people ?? []).find((x: any) => x.id === (r.a === p.id ? r.b : r.a));
      if (!other) continue;
      const item = { ...pub(other), unread: (un ?? []).filter((m: any) => m.sender === other.id).length };
      if (r.status === "accepted") out.friends.push(item);
      else (r.requested_by === p.id ? out.outgoing : out.incoming).push(item);
    }
    out.friends.sort((x: any, y: any) => Number(y.online) - Number(x.online) || y.unread - x.unread);
    return out;
  }
  if (action === "friend_add") {
    noBan(p);
    const o = await byName(body.username);
    if (o.id === p.id) fail("ده إنت 😅");
    const f = await friendship(p.id, o.id);
    if (f?.status === "accepted") fail("إنتوا أصحاب خلاص.");
    if (f && f.requested_by === o.id) { // they already asked: accept
      await sb.from("friendships").update({ status: "accepted" }).eq("a", f.a).eq("b", f.b);
      return { ok: true, accepted: true };
    }
    if (f) fail("بعتله طلب قبل كده، مستني يوافق.");
    await sb.from("friendships").insert({ ...pair(p.id, o.id), status: "pending", requested_by: p.id });
    return { ok: true };
  }
  if (action === "friend_accept") {
    const o = await byName(body.username), f = await friendship(p.id, o.id);
    if (!f || f.requested_by !== o.id) fail("مفيش طلب صداقة من اللاعب ده.");
    await sb.from("friendships").update({ status: "accepted" }).eq("a", f.a).eq("b", f.b);
    return { ok: true };
  }
  if (action === "friend_remove") {
    const o = await byName(body.username), k = pair(p.id, o.id);
    await sb.from("friendships").delete().eq("a", k.a).eq("b", k.b);
    return { ok: true };
  }

  if (action === "dm_list") {
    const o = await byName(body.username);
    await mustBeFriends(p.id, o.id);
    const { data } = await sb.from("dms").select("sender,body,created_at")
      .or(`and(sender.eq.${p.id},recipient.eq.${o.id}),and(sender.eq.${o.id},recipient.eq.${p.id})`)
      .order("created_at", { ascending: false }).limit(60);
    await sb.from("dms").update({ read: true }).eq("sender", o.id).eq("recipient", p.id).eq("read", false);
    return { friend: pub(o), messages: (data ?? []).reverse().map((m: any) => ({ mine: m.sender === p.id, text: m.body, at: m.created_at })) };
  }
  if (action === "dm_send") {
    noBan(p);
    const o = await byName(body.username);
    await mustBeFriends(p.id, o.id);
    const text = String(body.text ?? "").trim().slice(0, 300);
    if (!text) fail("اكتب رسالة الأول.");
    const { count } = await sb.from("dms").select("id", { count: "exact", head: true }).eq("sender", p.id).gte("created_at", new Date(Date.now() - 60e3).toISOString());
    if ((count ?? 0) >= 20) fail("براحة شوية 😅 استنى دقيقة.");
    await sb.from("dms").insert({ sender: p.id, recipient: o.id, body: text });
    return { ok: true };
  }
  if (action === "invite") {
    noBan(p);
    const o = await byName(body.username);
    await mustBeFriends(p.id, o.id);
    const code = String(body.code ?? "").toUpperCase();
    const { data: room } = await sb.from("rooms").select("status").eq("code", code).maybeSingle();
    if (!room || room.status !== "lobby") fail("الأوضة دي مش مستنية لاعيبة.");
    await sb.from("invites").insert({ sender: p.id, recipient: o.id, code });
    return { ok: true };
  }
  if (action === "league") {
    const week = cairoWeek();
    const { data: rows } = await sb.from("weekly").select("pid,points,wins,games").eq("week", week).order("points", { ascending: false }).limit(300);
    const top = (rows ?? []).slice(0, 50), ppl = await people(top.map((r: any) => r.pid));
    const mine = (rows ?? []).findIndex((r: any) => r.pid === p.id);
    // club table: sum of members' points this week
    const all = await people((rows ?? []).map((r: any) => r.pid));
    const sums: Record<string, number> = {};
    for (const r of rows ?? []) { const c = all.find((x: any) => x.id === r.pid)?.club_id; if (c) sums[c] = (sums[c] ?? 0) + r.points; }
    const cids = Object.keys(sums).sort((a, b) => sums[b] - sums[a]).slice(0, 20);
    const { data: cl } = cids.length ? await sb.from("clubs").select("id,name,emblem").in("id", cids) : { data: [] };
    return {
      week, endsAt: weekEnd(), prizes: [5000, 2500, 1000],
      players: top.map((r: any) => ({ ...pub(ppl.find((x: any) => x.id === r.pid) ?? {}), points: r.points, wins: r.wins, games: r.games, me: r.pid === p.id })),
      me: mine >= 0 ? { rank: mine + 1, ...rows![mine] } : null,
      clubs: cids.map((id) => ({ ...(cl ?? []).find((c: any) => c.id === id), points: sums[id], mine: id === p.club_id })),
    };
  }
  if (action === "cup") {
    const day = today();
    const { data: rows } = await sb.from("tourney").select("pid,games,points,joined_at").eq("day", day).order("points", { ascending: false }).limit(500);
    const list = (rows ?? []).slice().sort((a: any, b: any) => b.points - a.points || a.joined_at.localeCompare(b.joined_at));
    const ppl = await people(list.slice(0, 20).map((r: any) => r.pid)), mine = list.findIndex((r: any) => r.pid === p.id);
    const pool = list.length * CUP_FEE;
    return {
      fee: CUP_FEE, games: CUP_GAMES, entrants: list.length, pool, split: [50, 30, 20].map((x) => Math.floor(pool * x / 100)), endsAt: cairoMidnight(),
      top: list.slice(0, 20).map((r: any) => ({ ...pub(ppl.find((x: any) => x.id === r.pid) ?? {}), points: r.points, games: r.games, me: r.pid === p.id })),
      me: mine >= 0 ? { rank: mine + 1, games: list[mine].games, points: list[mine].points } : null, coins: p.coins,
    };
  }
  if (action === "cup_join") {
    noBan(p);
    const { data: ok } = await sb.rpc("join_tourney", { pid: p.id, fee: CUP_FEE });
    if (!ok) fail(p.coins < CUP_FEE ? `محتاج ${CUP_FEE} عملة عشان تدخل البطولة.` : "إنت داخل بطولة النهارده خلاص.");
    return { ok: true };
  }

  if (action === "clubs") {
    const q = String(body.q ?? "").trim().slice(0, 20);
    let rq = sb.from("clubs").select("*").order("created_at", { ascending: false }).limit(30);
    if (q) rq = rq.ilike("name", `%${q.replace(/[%_]/g, "")}%`);
    const { data } = await rq;
    return { clubs: await Promise.all((data ?? []).map(clubCard)), mine: p.club_id, emblems: EMBLEMS, fee: CLUB_FEE, max: CLUB_MAX };
  }
  if (action === "club_create") {
    noBan(p);
    if (p.club_id) fail("إنت في كلوب خلاص، اخرج منه الأول.");
    const name = String(body.name ?? "").replace(/[<>&"']/g, "").trim().slice(0, 20);
    if (name.length < 3) fail("اسم الكلوب ٣ حروف على الأقل.");
    const emblem = EMBLEMS.includes(String(body.emblem)) ? String(body.emblem) : EMBLEMS[0];
    if (p.coins < CLUB_FEE) fail(`عمل الكلوب محتاج ${CLUB_FEE} عملة.`);
    const { data: id, error } = await sb.rpc("create_club", { pid: p.id, cname: name, emb: emblem, fee: CLUB_FEE });
    if (error) fail("الاسم ده مستخدم، اختار اسم تاني.");
    if (!id) fail("العملية ماتمّتش، جرّب تاني.");
    return { ok: true, id };
  }
  if (action === "club_join") {
    noBan(p);
    if (p.club_id) fail("إنت في كلوب خلاص، اخرج منه الأول.");
    const { data: c } = await sb.from("clubs").select("*").eq("id", String(body.id ?? "")).maybeSingle();
    if (!c) fail("الكلوب ده مش موجود.");
    if ((await clubCard(c)).members >= CLUB_MAX) fail("الكلوب ده مليان.");
    await sb.from("profiles").update({ club_id: c.id }).eq("id", p.id);
    return { ok: true };
  }
  if (action === "club_leave") {
    if (!p.club_id) return { ok: true };
    const { data: c } = await sb.from("clubs").select("*").eq("id", p.club_id).single();
    await sb.from("profiles").update({ club_id: null }).eq("id", p.id);
    if (c.owner === p.id) { // hand the club to the oldest remaining member, or close it
      const { data: rest } = await sb.from("profiles").select("id").eq("club_id", c.id).order("created_at", { ascending: true }).limit(1);
      if (rest?.length) await sb.from("clubs").update({ owner: rest[0].id }).eq("id", c.id);
      else await sb.from("clubs").delete().eq("id", c.id);
    }
    return { ok: true };
  }
  if (action === "club") {
    if (!p.club_id) return { club: null };
    const { data: c } = await sb.from("clubs").select("*").eq("id", p.club_id).single();
    const { data: mem } = await sb.from("profiles").select("id,username,name,avatar,photo,xp,equipped,last_seen").eq("club_id", c.id);
    const { data: wk } = (mem ?? []).length ? await sb.from("weekly").select("pid,points").eq("week", cairoWeek()).in("pid", mem!.map((x: any) => x.id)) : { data: [] };
    const { data: msgs } = await sb.from("club_msgs").select("sender,body,created_at").eq("club_id", c.id).order("created_at", { ascending: false }).limit(50);
    const members = (mem ?? []).map((x: any) => ({ ...pub(x), points: (wk ?? []).find((w: any) => w.pid === x.id)?.points ?? 0, owner: x.id === c.owner, me: x.id === p.id }))
      .sort((a: any, b: any) => b.points - a.points);
    return {
      club: { id: c.id, name: c.name, emblem: c.emblem, owner: c.owner === p.id, points: members.reduce((a: number, x: any) => a + x.points, 0) },
      members, max: CLUB_MAX,
      messages: (msgs ?? []).reverse().map((m: any) => { const s = (mem ?? []).find((x: any) => x.id === m.sender); return { mine: m.sender === p.id, name: s?.name ?? "عضو سابق", avatar: s?.avatar, photo: s?.photo, text: m.body, at: m.created_at }; }),
    };
  }
  if (action === "club_send") {
    noBan(p);
    if (!p.club_id) fail("إنت مش في كلوب.");
    const text = String(body.text ?? "").trim().slice(0, 300);
    if (!text) fail("اكتب رسالة الأول.");
    const { count } = await sb.from("club_msgs").select("id", { count: "exact", head: true }).eq("sender", p.id).gte("created_at", new Date(Date.now() - 60e3).toISOString());
    if ((count ?? 0) >= 15) fail("براحة شوية 😅 استنى دقيقة.");
    await sb.from("club_msgs").insert({ club_id: p.club_id, sender: p.id, body: text });
    return { ok: true };
  }
  if (action === "club_kick") {
    const { data: c } = await sb.from("clubs").select("*").eq("id", p.club_id ?? "").maybeSingle();
    if (!c || c.owner !== p.id) fail("صاحب الكلوب بس اللي يقدر يطلّع حد.");
    const o = await byName(body.username);
    if (o.club_id !== c.id || o.id === p.id) fail("اللاعب ده مش في الكلوب.");
    await sb.from("profiles").update({ club_id: null }).eq("id", o.id);
    return { ok: true };
  }

  if (action === "report") {
    // Report someone you played with (by room + seat) or a friend (by username).
    const reason = REASONS.includes(String(body.reason)) ? String(body.reason) : fail("اختار سبب البلاغ.");
    let target: any = null, roomCode: string | null = null;
    if (body.code != null) {
      roomCode = String(body.code).toUpperCase();
      const { data: room } = await sb.from("rooms").select("seats").eq("code", roomCode).maybeSingle();
      if (!room || !room.seats.some((s: any) => s?.pid === p.id)) fail("تقدر تبلّغ بس عن حد لعبت معاه.");
      const pid = room.seats[Number(body.seat)]?.pid;
      if (!pid) fail("اللاعب ده مالوش حساب، فمينفعش نبلّغ عنه. تقدر تكتم الشات بتاعه.");
      target = (await sb.from("profiles").select("*").eq("id", pid).single()).data;
    } else { target = await byName(body.username); await mustBeFriends(p.id, target.id); }
    if (target.id === p.id) fail("ده إنت 😅");
    const day = new Date(Date.now() - 24 * 3600e3).toISOString();
    const { count: dup } = await sb.from("reports").select("id", { count: "exact", head: true }).eq("reporter", p.id).eq("target", target.id).gte("created_at", day);
    if (dup) return { ok: true, already: true };
    const { count: mine } = await sb.from("reports").select("id", { count: "exact", head: true }).eq("reporter", p.id).gte("created_at", day);
    if ((mine ?? 0) >= 10) fail("بلّغت كتير النهارده، استنى لبكرة.");
    await sb.from("reports").insert({ reporter: p.id, target: target.id, reason, room: roomCode });
    // Three different people in a day: 24h suspension. Six in a week: 7 days.
    const { data: recent } = await sb.from("reports").select("reporter,created_at").eq("target", target.id).gte("created_at", new Date(Date.now() - 7 * 24 * 3600e3).toISOString());
    const who = (since: string) => new Set((recent ?? []).filter((r: any) => r.created_at >= since).map((r: any) => r.reporter)).size;
    const hours = who(new Date(0).toISOString()) >= 6 ? 168 : who(day) >= 3 ? 24 : 0;
    if (hours && !banned(target)) await sb.from("profiles").update({ banned_until: new Date(Date.now() + hours * 3600e3).toISOString() }).eq("id", target.id);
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
