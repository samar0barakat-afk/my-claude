import asyncio,sys
sys.path.insert(0,'/home/claude/e2e')
from t21 import page, errors
async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b=await p.chromium.launch(); A=await page(b,'A')
        await A.fill('#name','samar'); await A.click('[data-g=hand]'); await A.click('#botsBtn'); await asyncio.sleep(3)
        await A.screenshot(path='k-hand0.png')
        for i in range(60):
            ids=await A.evaluate("[...document.querySelectorAll('#cdActs [data-id]')].map(b=>b.dataset.id)")
            if 'down' in ids: await A.click('#cdActs [data-id=down]')
            elif 'draw' in ids: await A.click('#cdActs [data-id=draw]')
            else:
                if await A.query_selector('.hc2.live'):
                    try: await A.click('.hc2.live',timeout=1500)
                    except Exception: continue
                    await asyncio.sleep(.3)
                    if i==5: await A.screenshot(path='k-hand-choice.png')
                    ids=await A.evaluate("[...document.querySelectorAll('#cdActs [data-id]')].map(b=>b.dataset.id)")
                    pick=[x for x in ids if x.startswith('add')] or [x for x in ids if x.startswith('d:')]
                    if pick:
                        try: await A.click(f'#cdActs [data-id="{pick[0]}"]',timeout=1500)
                        except Exception: pass
            await asyncio.sleep(1.2)
        await A.screenshot(path='k-hand1.png'); print(errors)
asyncio.run(main())
