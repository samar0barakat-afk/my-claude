import asyncio
from playwright.async_api import async_playwright
SB='https://igjqmkvhjvmbnpneuwnw.supabase.co'
MOCK=open('/home/claude/e2e/supabase-mock.js').read(); errors=[]
async def page(b,tag):
    ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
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
        b=await p.chromium.launch()
        A=await page(b,'A'); B=await page(b,'B')
        await A.screenshot(path='60-guest.png')
        await register(A,'samar'); await register(B,'omar')
        await A.screenshot(path='61-home.png')
        await A.click('.tabbar [data-nav=missions]'); await asyncio.sleep(.6); await A.screenshot(path='62-missions.png')
        await A.click('.tabbar [data-nav=shop]'); await asyncio.sleep(.6)
        await A.click('[data-buy="theme:blue"]'); await asyncio.sleep(.8); await A.screenshot(path='63-shop.png')
        await A.click('.tabbar [data-nav=friends]'); await asyncio.sleep(.5)
        await A.fill('#addIn','omar'); await A.click('#addForm button'); await asyncio.sleep(.6)
        await B.click('.tabbar [data-nav=friends]'); await asyncio.sleep(.6); await B.screenshot(path='64-request.png')
        await B.click('[data-accept]'); await asyncio.sleep(.6)
        await A.click('.tabbar [data-nav=friends]'); await asyncio.sleep(.6)
        await A.click('[data-chat]'); await asyncio.sleep(.5); await A.fill('#dmIn','يلا نلعب جاكارو؟'); await A.click('#dmForm button'); await asyncio.sleep(.5)
        await A.click('#dmSheet', position={'x':10,'y':10}); await asyncio.sleep(.3)
        await B.evaluate("window.onPage('friends')"); await asyncio.sleep(.6); await B.screenshot(path='65-friends-b.png')
        await B.click('[data-chat]'); await asyncio.sleep(.6); await B.screenshot(path='66-dm.png')
        await B.click('#dmSheet', position={'x':10,'y':10}); await asyncio.sleep(.3)
        # stake room + invite
        await A.click('.tabbar [data-nav=home]'); await asyncio.sleep(.4)
        await A.click('[data-st="100"]'); await A.click('[data-md=complex]'); await A.click('#createBtn'); await asyncio.sleep(1.2)
        await A.click('#inviteFriendsBtn'); await asyncio.sleep(.6); await A.click('[data-invite]'); await asyncio.sleep(.4)
        await A.screenshot(path='67-lobby-invite.png'); await A.click('#inviteSheet', position={'x':10,'y':10})
        await B.click('.tabbar [data-nav=home]'); await asyncio.sleep(.8); await B.screenshot(path='68-invite.png')
        await B.click('[data-join]'); await asyncio.sleep(1.2)
        await A.screenshot(path='69-lobby.png')
        await A.click('#startBtn'); await asyncio.sleep(3)
        await A.screenshot(path='70-game.png')
        await B.click('.bar [data-leave]'); await asyncio.sleep(.3); await B.click('#confirmYes'); await asyncio.sleep(.8); await B.click('.tabbar [data-nav=profile]'); await asyncio.sleep(.6); await B.screenshot(path='72-profile.png'); await B.screenshot(path='71-game-b.png')
        await A.evaluate("document.querySelector('[data-leave-now]')") 
        print('errors',errors[:8]); await b.close()
asyncio.run(main())
