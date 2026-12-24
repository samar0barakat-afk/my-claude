const fs=require('fs'),{spawn}=require('child_process'),{chromium}=require('playwright');
const b=f=>'data:font/woff2;base64,'+fs.readFileSync(f).toString('base64');
let css='';for(const w of[700,900]){css+=`@font-face{font-family:Cairo;font-weight:${w};src:url(${b(`cairo-arabic-${w}-normal.woff2`)});unicode-range:U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFC,U+200C-200E}@font-face{font-family:Cairo;font-weight:${w};src:url(${b(`cairo-latin-${w}-normal.woff2`)});unicode-range:U+0000-00FF,U+2026}`}
const html=`<style>${css}</style><canvas id=v width=1920 height=1080></canvas><script>${fs.readFileSync('scenes.js','utf8')}</script>`;
(async()=>{const br=await chromium.launch(),pg=await br.newPage();pg.on('pageerror',e=>console.error('ERR',e.message));await pg.setContent(html);await pg.evaluate('init()');
const m=process.argv[2];
if(m=='stills'){fs.mkdirSync('st',{recursive:true});const ts=process.argv[3].split(',').map(Number);let i=0;for(const t of ts)fs.writeFileSync(`st/${String(i++).padStart(3,'0')}.jpg`,Buffer.from(await pg.evaluate(t=>shot(t,.85),t),'base64'))}
else if(m=='thumb')fs.writeFileSync('thumb.png',Buffer.from(await pg.evaluate('tshot()'),'base64'));
else{const a=+process.argv[3],z=+process.argv[4],o=process.argv[5],ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','25','-c:v','mjpeg','-i','-','-vf','format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','18','-threads','1',o],{stdio:['pipe','inherit','inherit']});
const t0=Date.now();for(let f=a;f<z;f++){const ok=ff.stdin.write(Buffer.from(await pg.evaluate(t=>shot(t,.93),f/25),'base64'));if(!ok)await new Promise(r=>ff.stdin.once('drain',r))}
ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log(o,((Date.now()-t0)/1000).toFixed(0)+'s')}
await br.close()})()
