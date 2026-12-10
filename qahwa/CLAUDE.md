# القهوة (El-Ahwa): online Egyptian cafe games

Owner: Samar (writes Egyptian Arabic; always answer her in Egyptian Arabic). Live at
https://jackaroo-jade.vercel.app (also jackaroo-samar-c8ab.vercel.app).
The app is a mobile-first PWA in Arabic (RTL), "قهوة بلدي" look: brass, walnut, coffee colours.

## Games
- Jackaroo (classic and complex), 4 players in teams: `functions/game/` + `web/app.js`, `web/game.js`
- Backgammon (طاولة): `functions/tawla/` + `web/tw.js`, `web/tawla-ui.js`
- Dominoes, 2 or 4 players, to 101: `functions/domino/` + `web/dom.js`, `web/domino-ui.js`
- Card games on one shared engine: Trix (individual / complex teams), Tarneeb, Basra (2 / 4), Hand (Egyptian rummy):
  `functions/cards/` (cards.js helpers + one module per game) + `web/cards-ui.js`
- Each game: vs bots, private table by 5-letter code, or quick-play (public table, bots fill after 20 s).
- Bots are six cafe regulars: حماده، موري، سمسمه، توتي، هزوره، ميمي (pictures in `web/bots/`).
  Old names (simo, mizo, lo3ba) still exist as image paths for old rooms. Do NOT use any TV-series characters.

## Around the games
- Accounts (username/password, Google; email/phone login deferred), coins, XP/levels, daily gift, missions, shop
  (themes / frames), leaderboard, friends, private chat, invites, weekly league, daily cup, clubs, reports and auto-bans:
  `functions/meta/` + `web/pages.js`, `web/events.js`, `web/social.js`.
- Voice chat at the Jackaroo table: `web/voice.js` (WebRTC mesh over the realtime channel).
- Social layer (`functions/social/` + `web/hub.js`, `web/hub.css`):
  - profiles (bio, privacy "friends"/"public")
  - stories (image / video ≤30 s) that a moderator approves first, visible 24 h after approval
  - roles admin / mod; samar0baraka is admin and can add mods
  - photos / videos / voice notes in private chat, sent as normal `dms` rows whose body is `U+2063 "m|" kind|url|seconds`
  - 1:1 voice calls between friends: WebRTC, signalling over the realtime broadcast channel `inbox-<profiles.inbox>`.
    STUN only, no TURN yet.

## Infrastructure
- Supabase project `igjqmkvhjvmbnpneuwnw`.
  - Edge functions game, meta, tawla, domino, cards and social; all have verify_jwt = false and do their own session checks.
  - Tables are listed in each function. Hidden game state lives in `*_secrets` tables (RLS on, no policies); public
    state lives in `rooms`, `tawla_rooms`, `domino_rooms` and `cards_rooms` (public select, in the realtime publication).
  - Optimistic lock: the `version` column in the secrets table.
  - SQL helpers: finish_player, finish_extra, pay_stake, claim_mission, buy_item, join_tourney, settle, claim_prizes,
    create_club, cairo_week, cairo_day.
  - Storage buckets: `avatars` (public) and `media` (public, 25 MB, image/video/audio; uploads go through signed upload URLs).
  - Get the full schema with the Supabase CLI (`supabase db pull`) or the Supabase MCP.
- Vercel project `prj_nozrdF86YRQAQ7AnVB2A44yR2wd8`, team `samar-c8ab`. Static site, no build step; `web/` is the whole site.
  - Deploy flow used so far: a preview deployment (no target, framework null), check every file's sha, then point both
    aliases (jackaroo-jade.vercel.app, jackaroo-samar-c8ab.vercel.app) at it. Never deploy production straight away.
- A test account exists: `ahwatest`, already friends with samar0baraka. Delete it when Samar is done testing.
- The Google OAuth client secret was once pasted in chat. Remind Samar to rotate it.

## Tests (`tests/`)
- `mock.mjs` / `supabase-mock.js` fake Supabase. `server.ts` (bun) serves `web/` and every function on :8787.
- `gen.py` turns `functions/*/index.ts` into `*_fn.ts` that run against the mock. Paths inside still point to
  `/home/claude/jk/...`: fix them to this repo layout first.
- API tests: t13, t15, t20, t23 (domino), t27 (cards), t31 (social).
- Engine sims: sim.ts / tsim.ts / dsim.ts / cards/sim.ts.
- Playwright UI runs: t21 (helper `page()`), t24/t25 (domino), t28–t30 (cards), t32 (social, incl. a real 2-page call).

## Open items
- Jackaroo update waiting for Samar's OK (commit 12a3266): King moves 13 and kills in classic too (her choice), board runs
  clockwise, new `web/table.css`, chat photo fixes. Live site and live `game` function are unchanged.
  - Test server: Supabase function `game-test` imports `functions/game/index.ts` from GitHub at a pinned commit.
  - Test site: a Vercel preview whose index.html loads `web/` from jsDelivr at that commit and sets `window.GAME_FN='game-test'`.
- Jawaker-rules update for dominoes, Basra, Tarneeb, Trix and Hand (commit 947830e), also waiting for her OK.
  Test servers `cards-test` and `domino-test` import the functions from GitHub at that commit; the test site sets
  `window.CARDS_FN` / `window.DOMINO_FN`.
  - To go live: deploy `functions/game`, `functions/cards`, `functions/domino` under their real names, deploy `web/` as
    a preview, then point both aliases at it. Then delete the three `*-test` functions.
- Store packaging (Google Play $25, Apple $99/yr) waits for her developer accounts. Push notifications (calls while the
  app is closed) need that or web push.
- TURN server for calls on strict mobile networks.
- Chat and voice inside the domino and card tables (only Jackaroo has them).
- Media URLs are public-but-unguessable; switch to signed URLs if Samar wants them private.
