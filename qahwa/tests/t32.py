import asyncio,sys,json,urllib.request
sys.path.insert(0,'/home/claude/e2e')
import t21
from t21 import errors
def api(fn,body):
    r=urllib.request.Request('http://localhost:8787/functions/v1/'+fn,data=json.dumps(body).encode(),headers={'Content-Type':'application/json'});return json.load(urllib.request.urlopen(r))
sa=api('game',{'action':'register','username':'samar','password':'secret1','name':'سمر'})['session']
sb=api('game',{'action':'register','username':'mona','password':'secret1','name':'منى'})['session']
api('meta',{'action':'friend_add','username':'mona','session':sa});api('meta',{'action':'friend_add','username':'samar','session':sb})
urllib.request.urlopen('http://localhost:8787/mockrole?u=samar&r=admin')
async def login(P,u):
    await P.click('[data-open-auth]');await P.fill('#authUser',u);await P.fill('#authPass','secret1');await P.click('#authBtn');await asyncio.sleep(1)
async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required'])
        t21.async_playwright=None
        A=await t21.page(b,'A');B=await t21.page(b,'B')
        for P in (A,B): await P.context.grant_permissions(['microphone'])
        await login(A,'samar');await login(B,'mona')
        # story from mona
        await B.click('[data-nav=profile]');await asyncio.sleep(1)
        await B.fill('#bioIn','بحب الطاولة ☕');await B.click('[data-pv=public]');await B.click('#bioSave');await asyncio.sleep(.5)
        async with B.expect_file_chooser() as fc: await B.click('#storyNew')
        ch=await fc.value; await ch.set_files('story.jpg'); await asyncio.sleep(1)
        await B.fill('#spCap','صباح القهوة');await B.screenshot(path='s1-storysheet.png');await B.click('#spSend');await asyncio.sleep(1.5)
        await B.screenshot(path='s2-myprofile.png')
        # samar reviews
        await A.click('[data-nav=profile]');await asyncio.sleep(1.2);await A.click('#modOpen');await asyncio.sleep(1.2);await A.screenshot(path='s3-mod.png')
        await A.click('[data-ok]');await asyncio.sleep(1)
        await A.click('#modSheet [data-close]')
        await A.click('[data-nav=friends]');await asyncio.sleep(1.5);await A.screenshot(path='s4-bar.png')
        await A.click('#storyBar [data-g]');await asyncio.sleep(1);await A.screenshot(path='s5-view.png');await A.click('#svClose')
        # profile sheet
        await A.click('#friendsBody .person');await asyncio.sleep(1.2);await A.screenshot(path='s6-user.png');await A.click('#userSheet [data-close]')
        # dm with image + voice
        await A.click('[data-chat=mona]');await asyncio.sleep(1)
        async with A.expect_file_chooser() as fc: await A.click('#dmAttach')
        ch=await fc.value; await ch.set_files('story.jpg'); await asyncio.sleep(2)
        await A.click('#dmMic');await asyncio.sleep(2.2);await A.click('#recGo');await asyncio.sleep(5)
        await A.screenshot(path='s7-dm.png')
        # call
        await A.click('#dmCall');await asyncio.sleep(2.5);await B.screenshot(path='s8-incoming.png')
        await B.click('[data-cb=accept]');await asyncio.sleep(4)
        await A.screenshot(path='s9-incall.png');print('A state',await A.text_content('#cbState'),'| B state',await B.text_content('#cbState'))
        await A.click('[data-cb=hang]');await asyncio.sleep(2);print('B after',await B.text_content('#cbState'),await B.is_visible('#callBox'))
        print('ERR',errors[:10])
asyncio.run(main())
