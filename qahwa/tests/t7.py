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
        A.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
        async def sb_route(route):
            r=await route.fetch(url=route.request.url.replace(SB,'http://localhost:8787')); await route.fulfill(response=r)
        await A.route(SB+'/**',sb_route)
        await A.route('https://cdn.jsdelivr.net/**',lambda r: r.fulfill(status=200,content_type='text/javascript',body=MOCK))
        await A.route('https://fonts.googleapis.com/**',lambda r: r.fulfill(status=200,content_type='text/css',body=''))
        await A.goto('http://localhost:8787/'); await asyncio.sleep(.6)
        await A.click('#openAuth'); await asyncio.sleep(.4)
        await A.screenshot(path='40-auth.png')
        await A.click('#mailBtn'); await A.fill('#otpTo','Samar.B@gmail.com'); await A.click('#otpSend'); await asyncio.sleep(.3)
        await A.fill('#otpCode','111111'); await A.click('#otpVerify'); await asyncio.sleep(.3)
        await A.screenshot(path='41-otp-bad.png')
        await A.fill('#otpCode','123456'); await A.click('#otpVerify'); await asyncio.sleep(.8)
        await A.screenshot(path='42-home-linked.png')
        print('home msg', await A.inner_text('#homeErr'))
        # logout, register with password, then link phone
        await A.click('#logoutBtn'); await asyncio.sleep(.3)
        await A.click('#openAuth'); await A.click('[data-tab=register]'); await A.fill('#authUser','omar'); await A.fill('#authPass','secret1'); await A.click('#authBtn'); await asyncio.sleep(.6)
        await A.screenshot(path='43-unlinked.png')
        await A.click('#linkBtn'); await asyncio.sleep(.3); await A.screenshot(path='44-linksheet.png')
        await A.click('#phoneBtn'); await A.fill('#otpTo','01001234567'); await A.click('#otpSend'); await asyncio.sleep(.3)
        print('sent to', await A.evaluate('JSON.stringify(window.__otp)'))
        await A.fill('#otpCode','123456'); await A.click('#otpVerify'); await asyncio.sleep(.8)
        await A.screenshot(path='45-linked.png')
        print('home msg', await A.inner_text('#homeErr'), '| linkline', await A.inner_text('.linkline'))
        print('errors',errors[:5]); await b.close()
asyncio.run(main())
