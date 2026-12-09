import asyncio, json, sys
from playwright.async_api import async_playwright
SB='https://igjqmkvhjvmbnpneuwnw.supabase.co'
MOCK=open('/home/claude/e2e/supabase-mock.js').read()
errors=[]
async def setup(ctx,name):
    page=await ctx.new_page()
    page.on('console',lambda m: errors.append(f'{name} console {m.type}: {m.text}') if m.type in('error',) else None)
    page.on('pageerror',lambda e: errors.append(f'{name} pageerror: {e}'))
    async def sb_route(route):
        url=route.request.url.replace(SB,'http://localhost:8787')
        r=await route.fetch(url=url)
        await route.fulfill(response=r)
    await page.route(SB+'/**',sb_route)
    await page.route('https://cdn.jsdelivr.net/**',lambda r: r.fulfill(status=200,content_type='text/javascript',body=MOCK))
    await page.route('https://fonts.googleapis.com/**',lambda r: r.fulfill(status=200,content_type='text/css',body=''))
    return page
async def turn(page):
    # play one turn if it is mine; returns True if played
    if not await page.evaluate("()=>!!document.querySelector('.status.me')"): return False
    cards=await page.query_selector_all('.hc.live:not(.dead)')
    if not cards: return False
    await cards[0].click(); await asyncio.sleep(.25)
    for _ in range(4):
        opts=await page.query_selector_all('#opts button:not(.cancel)')
        if opts: await opts[0].click(); await asyncio.sleep(.25); continue
        picks=await page.query_selector_all('.mb.pick')
        if picks: await picks[0].dispatch_event('click'); await asyncio.sleep(.25); continue
        break
    return True
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        mk=lambda: b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
        A=await setup(await mk(),'A'); B=await setup(await mk(),'B')
        await A.goto('http://localhost:8787/'); await asyncio.sleep(.6)
        await A.screenshot(path='01-home.png')
        await A.fill('#name','سمر'); await A.click('#createBtn'); await asyncio.sleep(1)
        code=(await A.text_content('#lobbyCode')).strip(); print('code',code)
        await B.goto('http://localhost:8787/#'+code); await asyncio.sleep(.5)
        await B.fill('#name','أحمد'); await B.click('#pAvatar'); await B.click('#avGrid button:nth-child(5)'); await B.click('#joinBtn'); await asyncio.sleep(1.2)
        await A.screenshot(path='02-lobby.png',full_page=True)
        await A.click('#speedLobby [data-sp=fast]'); await asyncio.sleep(.6)
        await A.click('#startBtn'); await asyncio.sleep(2.5)
        await A.screenshot(path='03-game-A.png',full_page=True)
        await B.screenshot(path='03-game-B.png',full_page=True)
        await B.click('#react [data-e="😂"]'); await asyncio.sleep(.8)
        await A.screenshot(path='04-emoji.png')
        played=0
        for k in range(60):
            for pg in (A,B):
                if await turn(pg): played+=1
            await asyncio.sleep(.5)
            if k==6: await A.screenshot(path='05-mid.png',full_page=True)
            if await A.evaluate("()=>!document.getElementById('win').classList.contains('hide')"): break
        print('turns played by humans',played)
        # selection state screenshot: wait for my turn and select a card without finishing
        for _ in range(30):
            pg=None
            for x in (A,B):
                if await x.evaluate("()=>!!document.querySelector('.status.me')"): pg=x
            if pg:
                cards=await pg.query_selector_all('.hc.live:not(.dead)')
                if cards:
                    await cards[0].click(); await asyncio.sleep(.4)
                    await pg.screenshot(path='06-select.png',full_page=True); break
            await asyncio.sleep(.5)
        # chat sheet
        await B.click('#chatBtn'); await B.click('#phrases button'); await asyncio.sleep(.8)
        await B.screenshot(path='07-chat.png')
        await B.click('#chatSheet',position={'x':10,'y':10})
        # timeout -> bot replaces
        import urllib.request; urllib.request.urlopen('http://localhost:8787/mockfn')
        await asyncio.sleep(3)
        await A.screenshot(path='08-after-timeout.png',full_page=True)
        st=await A.evaluate("()=>JSON.stringify(document.querySelector('#status').innerText)")
        print('status A', st)
        await b.close()
    print('ERRORS', len(errors)); [print(e) for e in errors[:20]]
asyncio.run(main())
