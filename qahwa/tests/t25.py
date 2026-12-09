import asyncio,sys
sys.path.insert(0,'/home/claude/e2e')
import t24
from t21 import page, errors
async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b=await p.chromium.launch()
        A=await page(b,'A')
        await A.fill('#name','samar'); await A.click('[data-g=domino]'); await A.click('#domOpt [data-n="2"]'); await A.click('#botsBtn'); await asyncio.sleep(2.5)
        for step in range(60):
            if await A.is_visible('#dmRound'): break
            if await A.is_visible('#dmSides [data-side=R]'): await A.click('#dmSides [data-side=R]')
            elif await A.query_selector('.dmt.live'): await A.click('.dmt.live')
            await asyncio.sleep(.5)
            if step==14: await A.screenshot(path='e1-mid.png')
        await A.screenshot(path='e2-late.png')
        await A.click('#dmLeave'); await asyncio.sleep(.6); await A.click('#domOpt [data-n="4"]'); await A.click('#createBtn'); await asyncio.sleep(1)
        await A.screenshot(path='e3-lobby.png'); print('ERR',errors)
asyncio.run(main())
