import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

// The small social network around the cafe: profiles (bio, who can see them), stories that a moderator
// approves before anyone sees them, photos / videos / voice notes in private chat, and voice calls between friends.
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
class UserError extends Error {}
const fail = (m: string): never => { throw new UserError(m); };

const STORY_HOURS = 24, ONLINE_MS = 2 * 60e3;
// Private-chat media are stored as a normal message whose text starts with this marker, so the
// existing chat keeps working: "<marker>kind|url|seconds".
const MARK = "⁣m|";
const MIME: Record<string, { kind: string; ext: string }> = {
  "image/jpeg": { kind: "image", ext: "jpg" }, "image/png": { kind: "image", ext: "png" }, "image/webp": { kind: "image", ext: "webp" },
  "video/mp4": { kind: "video", ext: "mp4" }, "video/webm": { kind: "video", ext: "webm" }, "video/quicktime": { kind: "video", ext: "mov" },
  "audio/webm": { kind: "voice", ext: "webm" }, "audio/mp4": { kind: "voice", ext: "m4a" }, "audio/ogg": { kind: "voice", ext: "ogg" }, "audio/mpeg": { kind: "voice", ext: "mp3" },
};
const level = (xp: number) => Math.floor((1 + Math.sqrt(1 + (xp ?? 0) / 25)) / 2);
const url = (path: string) => sb.storage.from("media").getPublicUrl(path).data.publicUrl;
const card = (p: any) => ({ username: p.username, name: p.name, avatar: p.avatar, photo: p.photo ?? null, level: level(p.xp), frame: p.equipped?.frame ?? "none",
  online: !!p.last_seen && Date.now() - new Date(p.last_seen).getTime() < ONLINE_MS });
const isMod = (p: any) => p.role === "mod" || p.role === "admin";

async function me(session: unknown) {
  if (!session) fail("لازم تسجّل دخول الأول.");
  const { data: s } = await sb.from("sessions").select("profile_id").eq("token", String(session)).maybeSingle();
  if (!s) fail("لازم تسجّل دخول تاني.");
  return (await sb.from("profiles").select("*").eq("id", s!.profile_id).single()).data;
}
async function byName(u: unknown) {
  const { data } = await sb.from("profiles").select("*").eq("username", String(u ?? "").trim().toLowerCase().replace(/^@/, "")).maybeSingle();
  if (!data) fail("مفيش لاعب بالاسم ده.");
  return data;
}
const pair = (x: string, y: string) => (x < y ? { a: x, b: y } : { a: y, b: x });
async function friends(x: string, y: string) {
  const k = pair(x, y);
  const { data } = await sb.from("friendships").select("status").eq("a", k.a).eq("b", k.b).maybeSingle();
  return data?.status === "accepted";
}
const banned = (p: any) => !!p.banned_until && new Date(p.banned_until).getTime() > Date.now();
const noBan = (p: any) => { if (banned(p)) fail("حسابك موقوف مؤقتًا بسبب بلاغات من لاعيبة تانيين."); };
const since = () => new Date(Date.now() - STORY_HOURS * 3600e3).toISOString();
const storyOut = (s: any) => ({ id: s.id, kind: s.kind, url: url(s.path), caption: s.caption, at: s.reviewed_at ?? s.created_at, status: s.status, views: s.views });
async function liveStories(pids: string[]) {
  if (!pids.length) return [];
  const { data } = await sb.from("stories").select("*").in("pid", pids).eq("status", "approved").gte("reviewed_at", since()).order("reviewed_at", { ascending: true });
  return data ?? [];
}

async function handle(body: any) {
  const { action } = body;
  const p = await me(body.session);

  if (action === "me") {
    const { count } = isMod(p) ? await sb.from("stories").select("id", { count: "exact", head: true }).eq("status", "pending") : { count: 0 };
    return { inbox: p.inbox, bio: p.bio, privacy: p.privacy, role: p.role, pending: count ?? 0 };
  }
  if (action === "profile_set") {
    const bio = String(body.bio ?? p.bio).replace(/[<>]/g, "").trim().slice(0, 150);
    const privacy = body.privacy === "public" ? "public" : body.privacy === "friends" ? "friends" : p.privacy;
    await sb.from("profiles").update({ bio, privacy }).eq("id", p.id);
    return { ok: true, bio, privacy };
  }
  if (action === "profile_get") {
    const o = await byName(body.username), self = o.id === p.id, fr = self || (await friends(p.id, o.id));
    const open = self || fr || o.privacy === "public";
    const stories = open ? (await liveStories([o.id])).map(storyOut) : [];
    return {
      ...card(o), wins: o.wins, games: o.games, self, friend: fr, open, privacy: o.privacy,
      bio: open ? o.bio : "", stories,
    };
  }
  if (action === "upload") {
    noBan(p);
    const m = MIME[String(body.mime)] ?? fail("نوع الملف ده مش مدعوم.");
    const purpose = body.purpose === "story" ? "story" : "dm";
    if (purpose === "story" && m.kind === "voice") fail("الستوري صورة أو فيديو بس.");
    const path = `${purpose}/${p.id}/${crypto.randomUUID()}.${m.ext}`;
    const { data, error } = await sb.storage.from("media").createSignedUploadUrl(path);
    if (error) throw error;
    return { path, token: data.token, kind: m.kind };
  }
  if (action === "story_add") {
    noBan(p);
    const path = String(body.path ?? "");
    if (!path.startsWith(`story/${p.id}/`)) fail("الملف ده مش بتاعك.");
    const kind = /\.(mp4|webm|mov)$/.test(path) ? "video" : "image";
    const { count } = await sb.from("stories").select("id", { count: "exact", head: true }).eq("pid", p.id).gte("created_at", since());
    if ((count ?? 0) >= 10) fail("نزّلت ١٠ ستوري النهارده، استنى لبكرة.");
    const { data } = await sb.from("stories").insert({ pid: p.id, kind, path, caption: String(body.caption ?? "").replace(/[<>]/g, "").slice(0, 120) }).select().single();
    return { ok: true, story: storyOut(data) };
  }
  if (action === "story_mine") {
    const { data } = await sb.from("stories").select("*").eq("pid", p.id).or(`status.neq.approved,reviewed_at.gte.${since()}`).order("created_at", { ascending: false }).limit(20);
    return { stories: (data ?? []).map(storyOut) };
  }
  if (action === "story_del") {
    const { data: s } = await sb.from("stories").select("*").eq("id", Number(body.id)).maybeSingle();
    if (!s || (s.pid !== p.id && !isMod(p))) fail("مش لاقي الستوري دي.");
    await sb.from("stories").delete().eq("id", s.id);
    await sb.storage.from("media").remove([s.path]);
    return { ok: true };
  }
  if (action === "story_seen") {
    const { data: s } = await sb.from("stories").select("id,pid,views").eq("id", Number(body.id)).maybeSingle();
    if (s && s.pid !== p.id) await sb.from("stories").update({ views: s.views + 1 }).eq("id", s.id);
    return { ok: true };
  }
  if (action === "stories") {
    // friends' stories, then players who made their profile public
    const { data: rows } = await sb.from("friendships").select("a,b").or(`a.eq.${p.id},b.eq.${p.id}`).eq("status", "accepted");
    const fids = (rows ?? []).map((r: any) => (r.a === p.id ? r.b : r.a));
    const { data: pubs } = await sb.from("profiles").select("id").eq("privacy", "public").limit(200);
    const ids = [...new Set([p.id, ...fids, ...(pubs ?? []).map((x: any) => x.id)])];
    const list = await liveStories(ids);
    const owners = [...new Set(list.map((s: any) => s.pid))];
    const { data: people } = owners.length ? await sb.from("profiles").select("*").in("id", owners) : { data: [] };
    const groups = owners.map((id) => {
      const o = (people ?? []).find((x: any) => x.id === id);
      return { ...card(o), self: id === p.id, friend: fids.includes(id), stories: list.filter((s: any) => s.pid === id).map(storyOut) };
    }).sort((a: any, b: any) => Number(b.self) - Number(a.self) || Number(b.friend) - Number(a.friend));
    return { groups };
  }

  // ---------- moderation ----------
  if (action === "mod_queue") {
    if (!isMod(p)) fail("الصفحة دي للمشرفين بس.");
    const { data } = await sb.from("stories").select("*").eq("status", "pending").order("created_at", { ascending: true }).limit(30);
    const owners = [...new Set((data ?? []).map((s: any) => s.pid))];
    const { data: people } = owners.length ? await sb.from("profiles").select("*").in("id", owners) : { data: [] };
    const mods = p.role === "admin" ? ((await sb.from("profiles").select("*").in("role", ["mod", "admin"])).data ?? []).map((x: any) => ({ ...card(x), role: x.role })) : [];
    return { role: p.role, mods, queue: (data ?? []).map((s: any) => ({ ...storyOut(s), by: card((people ?? []).find((x: any) => x.id === s.pid)) })) };
  }
  if (action === "mod_review") {
    if (!isMod(p)) fail("الصفحة دي للمشرفين بس.");
    const ok = body.ok === true;
    const { data } = await sb.from("stories").update({ status: ok ? "approved" : "rejected", reviewed_by: p.id, reviewed_at: new Date().toISOString() })
      .eq("id", Number(body.id)).eq("status", "pending").select().maybeSingle();
    if (!data) fail("الستوري دي اتراجعت خلاص.");
    if (!ok) await sb.storage.from("media").remove([data.path]);
    return { ok: true };
  }
  if (action === "mod_set") {
    if (p.role !== "admin") fail("الأدمن بس اللي يعيّن مشرفين.");
    const o = await byName(body.username);
    if (o.role === "admin") fail("ده أدمن.");
    await sb.from("profiles").update({ role: body.on ? "mod" : "user" }).eq("id", o.id);
    return { ok: true };
  }

  // ---------- private chat media and calls (friends only) ----------
  if (action === "dm_media") {
    noBan(p);
    const o = await byName(body.username);
    if (!(await friends(p.id, o.id))) fail("لازم تكونوا أصحاب الأول.");
    const path = String(body.path ?? "");
    if (!path.startsWith(`dm/${p.id}/`)) fail("الملف ده مش بتاعك.");
    const kind = /\.(m4a|ogg|mp3)$/.test(path) || body.kind === "voice" ? "voice" : /\.(mp4|webm|mov)$/.test(path) ? "video" : "image";
    const { count } = await sb.from("dms").select("id", { count: "exact", head: true }).eq("sender", p.id).gte("created_at", new Date(Date.now() - 60e3).toISOString());
    if ((count ?? 0) >= 20) fail("براحة شوية 😅 استنى دقيقة.");
    const dur = Math.max(0, Math.min(600, Math.round(Number(body.dur) || 0)));
    await sb.from("dms").insert({ sender: p.id, recipient: o.id, body: `${MARK}${kind}|${url(path)}|${dur}` });
    return { ok: true };
  }
  if (action === "call") {
    noBan(p);
    const o = await byName(body.username);
    if (!(await friends(p.id, o.id))) fail("المكالمات بين الأصحاب بس.");
    return { to: o.inbox, me: p.inbox, peer: card(o), self: card(p) };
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
