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
        A=await page(b,'A')
        await A.fill('#name','samar'); await A.click('[data-g=tawla]'); await asyncio.sleep(.3)
        await A.screenshot(path='b0-home.png')
        await A.click('#botsBtn'); await asyncio.sleep(2)
        await A.screenshot(path='b1-board.png')
        shot=False
        for step in range(3000):
            st=await A.evaluate("""()=>{if(!document.getElementById('twWin').classList.contains('hide'))return 'WIN';
              const d=document.querySelector('#twSvg .twdst');if(d){d.dispatchEvent(new MouseEvent('click',{bubbles:true}));return 'dst'}
              const s=document.querySelectorAll('#twSvg .twsrc');if(s.length){s[Math.floor(Math.random()*s.length)].dispatchEvent(new MouseEvent('click',{bubbles:true}));return 'src'}
              return 'wait'}""")
            if st=='src' and not shot:
                await asyncio.sleep(.2); await A.screenshot(path='b2-select.png'); shot=True
            if st=='WIN': print('finished', step); break
            await asyncio.sleep(.15)
        await A.screenshot(path='b3-end.png')
        print('errors',errors[:5])
        await b.close()
if __name__=="__main__": asyncio.run(main())
