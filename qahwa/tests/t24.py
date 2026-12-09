import asyncio,sys
sys.path.insert(0,'/home/claude/e2e')
from t21 import page, errors
async def play_until(A, maxsteps, shots):
    rounds=0
    for step in range(maxsteps):
        st=await A.evaluate("""()=>{if(!document.getElementById('dmWin').classList.contains('hide'))return 'WIN';
          if(!document.getElementById('dmRound').classList.contains('hide'))return 'ROUND';
          if(!document.getElementById('dmSides').classList.contains('hide'))return 'SIDES';
          return document.querySelector('.dmt.live')?'LIVE':'WAIT';}""")
        if st=='WIN': return True
        if st=='ROUND':
            rounds+=1
            if rounds==1: await A.screenshot(path='d3-round.png')
            await A.click('#dmRoundOk'); await asyncio.sleep(.3); continue
        if st=='SIDES':
            if 'sides' not in shots: shots.add('sides'); await A.screenshot(path='d4-sides.png')
            await A.click('#dmSides [data-side=L]'); await asyncio.sleep(.4); continue
        if st=='LIVE':
            n=await A.evaluate("document.querySelectorAll('.dmt').length")
            if step>12 and 'mid' not in shots: shots.add('mid'); await A.screenshot(path='d2-mid.png')
            await A.click('.dmt.live'); await asyncio.sleep(.4); continue
        await asyncio.sleep(.4)
    return False
async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b=await p.chromium.launch()
        A=await page(b,'A')
        await A.fill('#name','samar'); await A.click('[data-g=domino]'); await asyncio.sleep(.3)
        await A.screenshot(path='d0-home.png')
        await A.click('#botsBtn'); await asyncio.sleep(2.5)
        await A.screenshot(path='d1-board.png')
        ok=await play_until(A,1500,set())
        await A.screenshot(path='d5-win.png'); print('4p finished',ok)
        await A.click('#dmHome'); await asyncio.sleep(.5)
        await A.click('#domOpt [data-n="2"]'); await A.click('#botsBtn'); await asyncio.sleep(2.5)
        await A.screenshot(path='d6-2p.png')
        ok=await play_until(A,1500,set()); print('2p finished',ok)
        await A.screenshot(path='d7-2p-end.png')
        await A.click('#dmHome'); await asyncio.sleep(.5)
        # friends 4p: A creates, B joins, A starts
        await A.click('#domOpt [data-n="4"]'); await A.click('#createBtn'); await asyncio.sleep(1)
        code=await A.text_content('#dmLobbyCode')
        B=await page(b,'B'); await B.fill('#name','friend'); await B.click('[data-g=domino]'); await B.fill('#codeIn',code); await B.click('#joinBtn'); await asyncio.sleep(1.5)
        await A.screenshot(path='d8-lobby.png')
        await A.click('#dmStart'); await asyncio.sleep(2.5)
        await B.screenshot(path='d9-friend.png')
        print('B on table', await B.is_visible('#dmHand'))
        print('ERRORS',errors[:10])
if __name__=="__main__": asyncio.run(main())
