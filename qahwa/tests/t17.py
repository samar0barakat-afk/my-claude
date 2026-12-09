import asyncio
from playwright.async_api import async_playwright
SB='https://igjqmkvhjvmbnpneuwnw.supabase.co'
MOCK=open('/home/claude/e2e/supabase-mock.js').read(); errors=[]
async def page(b,tag):
    ctx=await b.new_context(permissions=['microphone'],viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
    P=await ctx.new_page()
    P.on('pageerror',lambda e: errors.append(tag+': '+str(e)))
    P.on('console',lambda m: errors.append(tag+': '+m.text) if m.type=='error' else None)
    P.on('dialog',lambda d: asyncio.ensure_future(d.accept()))
    async def sb_route(route):
        r=await route.fetch(url=route.request.url.replace(SB,'http://localhost:8787')); await route.fulfill(response=r)
    await P.route(SB+'/**',sb_route)
    await P.route('https://cdn.jsdelivr.net/**',lambda r: r.fulfill(status=200,content_type='text/javascript',body=MOCK))
    await P.route('https://fonts.googleapis.com/**',lambda r: r.fulfill(status=200,content_type='text/css',body=''))
    await P.goto('http://localhost:8787/'); await asyncio.sleep(.6)
    return P
async def register(P,u):
    await P.click('[data-open-auth]'); await P.click('[data-tab=register]'); await P.fill('#authUser',u); await P.fill('#authPass','secret1'); await P.fill('#authName',u); await P.click('#authBtn'); await asyncio.sleep(.6)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'])
        A=await page(b,'A'); B=await page(b,'B')
        await register(A,'samar'); await register(B,'omar')
        await A.click('.tabbar [data-nav=home]'); await asyncio.sleep(.4)
        await A.screenshot(path='80-home.png')
        await A.click('#quickBtn'); await asyncio.sleep(1.2)
        await B.click('.tabbar [data-nav=home]'); await B.click('#quickBtn'); await asyncio.sleep(1.5)
        await A.screenshot(path='81-quick-lobby.png')
        await B.click('#teams .seat[data-seat="0"]'); await asyncio.sleep(.5)
        await B.screenshot(path='82-player-lobby.png')
        await B.click('#playerSheet [data-close]'); await asyncio.sleep(.3)
        await asyncio.sleep(19)
        await A.screenshot(path='83-game.png')
        print('A in game:', await A.is_visible('#game'), 'B in game:', await B.is_visible('#game'))
        await A.click('#voiceBtn'); await asyncio.sleep(.5); await B.click('#voiceBtn'); await asyncio.sleep(6)
        await A.screenshot(path='88-voice.png')
        print('voice A', await A.evaluate("document.getElementById('voiceN').textContent"), await A.evaluate("document.getElementById('av2').classList.contains('talking')"))
        print('voice B', await B.evaluate("document.getElementById('voiceN').textContent"))
        await A.click('#voiceBtn'); await asyncio.sleep(.3); print('A btn', await A.evaluate("document.getElementById('voiceBtn').className"))
        print('errors', errors)
        await b.close()
asyncio.run(main())
