// node mk.js stills t1,t2 dir | eval expr | video f0 f1 out.mp4   (run from the build dir; loads only the photos its scenes need)
const fs=require('fs'),path=require('path'),{spawn}=require('child_process'),{chromium}=require('playwright');
const f64=(f,m)=>`data:${m};base64,`+fs.readFileSync(f).toString('base64');let css='';const J=x=>fs.readFileSync(x,'utf8'),HERE=__dirname;
const U={arabic:'U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFC,U+200C-200E',latin:'U+0000-00FF,U+2013,U+2026,U+2066-2069'};
for(const s in U){for(const w of[500,700])css+=`@font-face{font-family:Kufi;font-weight:${w};src:url(${f64(`reem-kufi-${s}-${w}-normal.woff2`,'font/woff2')});unicode-range:${U[s]}}`;for(const w of[700,900])css+=`@font-face{font-family:Cairo;font-weight:${w};src:url(${f64(`cairo-${s}-${w}-normal.woff2`,'font/woff2')});unicode-range:${U[s]}}`}
const code=J(path.join(HERE,'lib.js'))+J(path.join(HERE,'scenes.js')),IDX=JSON.parse(J('idx.json')),m=process.argv[2];
let ts=m=='stills'?process.argv[3].split(',').map(Number):m=='video'?[+process.argv[3]/25,+process.argv[4]/25]:m=='thumb'?[-9,-9]:[0,1e9];
// scene rows start with "[<phrase>,(t"
const Z=code.split('\n').filter(l=>/^\[\d+,\(t/.test(l)).map(l=>({s:IDX[+l.match(/^\[(\d+)/)[1]][0]-.18,l}));Z[0].s=0;Z.forEach((z,i)=>z.e=i+1<Z.length?Z[i+1].s:1e9);
const want=Z.filter(z=>m=='stills'?ts.some(t=>t>=z.s-.4&&t<=z.e+.4):z.e>=ts[0]-.5&&z.s<=ts[1]+.5).map(z=>z.l).join('\n');
const all=[...fs.readdirSync('g').map(x=>[x.slice(0,-4),'g/'+x,'image/jpeg']),...['kid1','kid2','kid3','kid4','kid5','young','smoke'].map(n=>[n,(n=='smoke'?n:n+'d')+'.png','image/png'])];
const need=all.filter(([n])=>n=='smoke'||(m=='thumb'&&/^(kid.|blank|road)$/.test(n))||want.includes(`'${n}'`)||(/^kid/.test(n)&&/kids\(/.test(want))||(/^clk/.test(n)&&/time\('/.test(want)));
const imgs=need.map(([n,p,k])=>`<img id="i_${n}" src="${f64(p,k)}" style="display:none">`).join(''),pg0=`page${process.pid}.html`;
fs.writeFileSync(pg0,`<meta charset=utf8><style>${css}</style>${imgs}<canvas id=v width=1920 height=1080></canvas><script>const IDX=${J('idx.json')},ENV=${J('env.json')},SUBS=${J('subs.json')},CRD=${J('credits.json')};${code}</script>`);
(async()=>{const br=await chromium.launch(),pg=await br.newPage();pg.on('pageerror',e=>console.error('ERR',e.message));await pg.goto('file://'+process.cwd()+'/'+pg0);fs.unlinkSync(pg0);await pg.evaluate('init()');
if(m=='stills'){const d=process.argv[4]||'st';fs.mkdirSync(d,{recursive:true});const t0=Date.now();for(const t of ts)try{fs.writeFileSync(`${d}/${t.toFixed(2).padStart(6,'0')}.jpg`,Buffer.from(await pg.evaluate(t=>shot(t,.88),t),'base64'))}catch(e){console.log('FAIL',t,e.message.slice(0,160))}console.log(need.length,'imgs',(Date.now()-t0)/ts.length,'ms/frame')}
else if(m=='thumb')fs.writeFileSync(process.argv[3],Buffer.from(await pg.evaluate('thumb()'),'base64'));
else if(m=='eval')console.log(JSON.stringify(await pg.evaluate(process.argv[3])));
else{const a=+process.argv[3],z=+process.argv[4],o=process.argv[5],ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','25','-c:v','mjpeg','-i','-','-vf','hqdn3d=2:1.5:5:5,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','23','-maxrate','9M','-bufsize','18M','-g','250','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-threads','1',o],{stdio:['pipe','inherit','inherit']});
const t0=Date.now();for(let f=a;f<z;f++){if(!ff.stdin.write(Buffer.from(await pg.evaluate(t=>shot(t,.92),f/25),'base64')))await new Promise(r=>ff.stdin.once('drain',r))}ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log(o,z-a,'frames',((Date.now()-t0)/1000).toFixed(0)+'s')}
await br.close()})()
