import asyncio,re
src=open('/home/claude/jk/v2/domino-ui.js').read()
start=src.index('const L=48'); end=src.index('function drawBoard')
dm=open('/home/claude/jk/v2/dom.js').read()
html="""<html><body style="margin:0;background:#222"><svg id="s" viewBox="0 0 400 280" width="800" height="560"></svg><script>"""+dm+"\nconst D=window.DM;\n"+src[start:end]+"""
function build(nl,nr){let line=[[6,6]],all=D.set().filter(t=>!(t[0]==6&&t[1]==6)),L=0;
 for(let k=0;k<60&&(L<nl||line.length-1-L<nr);k++){const side=(L<nl&&(k%2||line.length-1-L>=nr))?'L':'R';let t=all.find(t=>D.sides(line,t).includes(side)),sd=side;if(!t){t=all.find(t=>D.sides(line,t).length);if(!t)break;sd=D.sides(line,t)[0];}all.splice(all.indexOf(t),1);if(sd==='L')L++;line=D.place(line,t,sd);}
 return [line,L];}
const [line,left]=build(XNLX,XNRX);let h='<defs><linearGradient id="dmIvory"><stop offset="0" stop-color="#fffdf6"/></linearGradient></defs><rect width="400" height="280" fill="#1d4a30"/>';
layout(line,left).forEach((p,i)=>h+=tileSVG(p.cx,p.cy,p.v,p.p,p.q));document.getElementById('s').innerHTML=h;document.title=line.length+' '+left;
</script></body></html>"""
async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b=await p.chromium.launch(); P=await b.new_page(viewport={'width':800,'height':560})
        for nl,nr,f in [(6,6,'g1'),(10,14,'g2'),(2,22,'g3')]:
            P=await b.new_page(viewport={'width':800,'height':560}); await P.set_content(html.replace('XNLX',str(nl)).replace('XNRX',str(nr))); P.on('pageerror',lambda e:print('ERR',e)) if f=='g1' else None; print(f,await P.title()); await P.screenshot(path=f+'.png')
asyncio.run(main())
