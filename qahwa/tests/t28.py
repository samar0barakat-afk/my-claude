import asyncio,sys
sys.path.insert(0,'/home/claude/e2e')
from t21 import page, errors
async def play(A,tag,maxsteps=400):
    shots=0
    for step in range(maxsteps):
        if await A.is_visible('#cdWin'): return True
        acts=await A.query_selector_all('#cdActs [data-id]:not([data-id=""])')
        live=await A.query_selector('.hc2.live')
        if live and (not acts or step%2):
            await live.click(); await asyncio.sleep(.25)
            acts=await A.query_selector_all('#cdActs [data-id]:not([data-id=""])')
            if acts: await acts[-1].click()
        elif acts: await acts[0].click()
        await asyncio.sleep(.35)
        if step in (6,30) : await A.screenshot(path=f'k-{tag}-{step}.png')
    return False
async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b=await p.chromium.launch()
        A=await page(b,'A')
        await A.fill('#name','samar')
        await A.click('[data-g=trix]'); await asyncio.sleep(.3); await A.screenshot(path='k-home.png')
        for g,opt in [('trix','[data-v=trix]'),('tarneeb',None),('basra','[data-v="2"]'),('hand',None),('trix','[data-v=complex]')]:
            await A.click(f'[data-g={g}]'); await asyncio.sleep(.2)
            if opt: await A.click('#cardOpt '+opt)
            await A.click('#botsBtn'); await asyncio.sleep(2)
            r=await play(A,g+(opt or '')[-8:-1].replace('"','').replace('=',''),120)
            print(g,opt,'steps done, win shown',r)
            await A.evaluate("document.getElementById('cdWin').classList.add('hide')")
            await A.click('#cdLeave'); await asyncio.sleep(.8)
        print('ERRORS',errors[:8])
asyncio.run(main())
