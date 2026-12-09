import asyncio
from playwright.async_api import async_playwright
SB='https://igjqmkvhjvmbnpneuwnw.supabase.co'
MOCK=open('/home/claude/e2e/supabase-mock.js').read(); errors=[]
FACE=open('/home/claude/e2e/face.jpg','rb').read()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
        A=await ctx.new_page()
        A.on('pageerror',lambda e: errors.append(str(e)))
        A.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
        async def sb_route(route):
            r=await route.fetch(url=route.request.url.replace(SB,'http://localhost:8787')); await route.fulfill(response=r)
        await A.route(SB+'/**',sb_route)
        await A.route('https://x.supabase.co/**',lambda r: r.fulfill(status=200,content_type='image/jpeg',body=FACE))
        await A.route('https://cdn.jsdelivr.net/**',lambda r: r.fulfill(status=200,content_type='text/javascript',body=MOCK))
        await A.route('https://fonts.googleapis.com/**',lambda r: r.fulfill(status=200,content_type='text/css',body=''))
        await A.goto('http://localhost:8787/'); await asyncio.sleep(.6)
        await A.screenshot(path='50-home.png')
        await A.click('#openAuth'); await A.click('[data-tab=register]'); await A.fill('#authUser','samar'); await A.fill('#authPass','secret1'); await A.fill('#authName','سمر'); await A.click('#authBtn'); await asyncio.sleep(.6)
        await A.click('#acctAv'); await asyncio.sleep(.3)
        await A.set_input_files('#photoIn','/home/claude/e2e/face.jpg'); await asyncio.sleep(1)
        await A.screenshot(path='51-photo.png')
        await A.click('#acctAv'); await asyncio.sleep(.2)
        await A.click('[data-md=complex]')
        await A.click('#botsBtn'); await asyncio.sleep(3)
        await A.screenshot(path='52-game.png')
        # play some turns to catch a bot bubble
        got=False
        for k in range(120):
            if await A.evaluate("()=>[...document.querySelectorAll('.bub.show')].some(b=>!b.classList.contains('big'))"):
                await A.screenshot(path='53-say.png'); got=True; break
            if await A.evaluate("()=>!!document.querySelector('.status.me')"):
                c=await A.query_selector_all('.hc.live:not(.dead)')
                if c:
                    await c[0].click(); await asyncio.sleep(.2)
                    for _ in range(5):
                        o=await A.query_selector_all('#opts button:not(.cancel)')
                        if o: await o[0].click(); await asyncio.sleep(.2); continue
                        pk=await A.query_selector_all('.mb.pick')
                        if pk: await pk[0].dispatch_event('click'); await asyncio.sleep(.2); continue
                        break
            await asyncio.sleep(.3)
        print('bubble seen',got,'errors',errors[:5]); await b.close()
asyncio.run(main())
