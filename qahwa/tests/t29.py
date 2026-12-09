import asyncio,sys
sys.path.insert(0,'/home/claude/e2e')
from t21 import page, errors
async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b=await p.chromium.launch(); A=await page(b,'A')
        await A.fill('#name','samar'); await A.click('[data-g=tarneeb]'); await A.click('#botsBtn'); await asyncio.sleep(3)
        print(await A.evaluate("[...document.querySelectorAll('.dmsay')].map(e=>{const r=e.getBoundingClientRect();return [e.textContent,Math.round(r.x),Math.round(r.y),e.parentElement.className,e.closest('[id]').id]})"))
        await A.click('[data-g=basra]') if False else None
        await A.click('#cdLeave'); await asyncio.sleep(.8); await A.click('[data-g=basra]'); await A.click('#cardOpt [data-v="4"]'); await A.click('#botsBtn'); await asyncio.sleep(3)
        await A.screenshot(path='k-basra4.png')
        await A.click('#cdLeave'); await asyncio.sleep(.8); await A.click('[data-g=trix]'); await A.click('#cardOpt [data-v=trix]'); await A.click('#botsBtn'); await asyncio.sleep(2)
        for i in range(40):
            if await A.query_selector('#cdActs [data-id="k:trix"]'): await A.click('#cdActs [data-id="k:trix"]'); await asyncio.sleep(2); break
            await asyncio.sleep(.5)
        for i in range(12):
            l=await A.query_selector('.hc2.live')
            if l: await l.click()
            elif await A.query_selector('#cdActs [data-id=pass]'): await A.click('#cdActs [data-id=pass]')
            await asyncio.sleep(1)
        await A.screenshot(path='k-trixlayout.png'); print(errors)
asyncio.run(main())
