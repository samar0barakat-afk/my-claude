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
        await A.fill('#name','samar'); await A.click('#botsBtn'); await asyncio.sleep(2)
        last=None; same=0
        for step in range(1500):
            st=await A.evaluate("""()=>{const w=document.getElementById('win');if(!w.classList.contains('hide'))return 'WIN';
              const live=[...document.querySelectorAll('#hand .hc.live:not(.dead)')];
              const opt=document.querySelector('#opts button:not(.cancel)');if(opt){opt.click();return 'opt'}
              const pk=document.querySelector('#svg .mb.pick');if(pk){pk.dispatchEvent(new MouseEvent('click',{bubbles:true}));return 'pick'}
              if(live.length){live[Math.floor(Math.random()*live.length)].click();return 'card'}
              return 'wait:'+document.getElementById('status').innerText.slice(0,60)}""")
            if st=='WIN': print('finished at',step); break
            if st==last and st.startswith('wait'): same+=1
            else: same=0
            last=st
            if same>60:
                print('STUCK',st); await A.screenshot(path='stuck.png'); break
            await asyncio.sleep(.25)
        print('errors',errors[:5])
        await b.close()
asyncio.run(main())
