import asyncio
from playwright.async_api import async_playwright
SB='https://igjqmkvhjvmbnpneuwnw.supabase.co'
MOCK=open('/home/claude/e2e/supabase-mock.js').read(); errors=[]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
        A=await ctx.new_page()
        A.on('pageerror',lambda e: errors.append(str(e)))
        async def sb_route(route):
            r=await route.fetch(url=route.request.url.replace(SB,'http://localhost:8787')); await route.fulfill(response=r)
        await A.route(SB+'/**',sb_route)
        await A.route('https://cdn.jsdelivr.net/**',lambda r: r.fulfill(status=200,content_type='text/javascript',body=MOCK))
        await A.route('https://fonts.googleapis.com/**',lambda r: r.fulfill(status=200,content_type='text/css',body=''))
        await A.goto('http://localhost:8787/'); await asyncio.sleep(.6)
        await A.fill('#name','سمر'); await A.click('#botsBtn'); await asyncio.sleep(3)
        print('dbg', await A.evaluate('''()=>[scrollY, document.querySelector(".bar").getBoundingClientRect().top, [...document.querySelectorAll(".bar > *")].map(e=>e.tagName+"."+e.className+":"+e.getBoundingClientRect().height+":"+getComputedStyle(e).display+":"+getComputedStyle(e).position), document.querySelector("#game").getBoundingClientRect().top]'''))
        await A.screenshot(path='54-game.png'); print(errors); await b.close()
asyncio.run(main())
