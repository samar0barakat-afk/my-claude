import asyncio
from run import setup, errors
async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
        A=await setup(ctx,'A')
        await A.goto('http://localhost:8787/'); await asyncio.sleep(.5)
        await A.fill('#name','سمر'); await A.click('#botsBtn'); await asyncio.sleep(2.5)
        got_sel=got_anim=False
        for k in range(200):
            if await A.evaluate("()=>!!document.querySelector('.status.me')"):
                cards=await A.query_selector_all('.hc.live:not(.dead)')
                if cards:
                    await cards[0].click(); await asyncio.sleep(.35)
                    if not got_sel and await A.query_selector('.mb.pick'):
                        await A.screenshot(path='10-select.png',full_page=True); got_sel=True
                    for _ in range(4):
                        o=await A.query_selector_all('#opts button:not(.cancel)')
                        if o: await o[0].click(); await asyncio.sleep(.2); continue
                        pk=await A.query_selector_all('.mb.pick')
                        if pk: await pk[0].dispatch_event('click'); await asyncio.sleep(.2); continue
                        break
                    if not got_anim:
                        await asyncio.sleep(.9); await A.screenshot(path='11-anim.png'); got_anim=True
            if await A.evaluate("()=>!document.getElementById('win').classList.contains('hide')"):
                await asyncio.sleep(.8); await A.screenshot(path='12-win.png'); print('game over at loop',k); break
            await asyncio.sleep(.4)
        await A.click('#react [data-e="🔥"]'); await asyncio.sleep(.5)
        await A.screenshot(path='13-emoji.png')
        print('ERRORS',len(errors)); [print(e) for e in errors[:10]]
        await b.close()
asyncio.run(main())
