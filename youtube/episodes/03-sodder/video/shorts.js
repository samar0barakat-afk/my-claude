// vertical Shorts from the episode's own scenes, drawn again without the burned-in subtitles.
// run from the build dir: node shorts.js stills ID t1,t2 DIR | video ID f0 f1 out.mp4 | used
const fs=require('fs'),path=require('path'),{spawn}=require('child_process'),{chromium}=require('playwright');
const f64=(f,m)=>`data:${m};base64,`+fs.readFileSync(f).toString('base64'),J=x=>fs.readFileSync(x,'utf8'),HERE=__dirname;let css='';
const U={arabic:'U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFC,U+200C-200E',latin:'U+0000-00FF,U+2013,U+2026,U+2066-2069'};
for(const s in U){for(const w of[500,700])css+=`@font-face{font-family:Kufi;font-weight:${w};src:url(${f64(`reem-kufi-${s}-${w}-normal.woff2`,'font/woff2')});unicode-range:${U[s]}}`;for(const w of[700,900])css+=`@font-face{font-family:Cairo;font-weight:${w};src:url(${f64(`cairo-${s}-${w}-normal.woff2`,'font/woff2')});unicode-range:${U[s]}}`}
const PL=JSON.parse(J(path.join(HERE,'shorts.json'))),IDX=JSON.parse(J('idx.json')),SB=JSON.parse(J('shorts_subs.json')),[,,m,id]=process.argv,want0=m=='used'?PL:PL.filter(p=>p.id==id);
const code=J(path.join(HERE,'lib.js'))+J(path.join(HERE,'scenes.js'));
const Z=code.split('\n').filter(l=>/^\[\d+,\(t/.test(l)).map(l=>({s:IDX[+l.match(/^\[(\d+)/)[1]][0]-.18,l}));Z[0].s=0;Z.forEach((z,i)=>z.e=i+1<Z.length?Z[i+1].s:1e9);
const want=Z.filter(z=>want0.some(p=>p.cuts.some(([a,b])=>z.e>a&&z.s<b+.3))).map(z=>z.l).join('\n');
const all=[...fs.readdirSync('g').map(x=>[x.slice(0,-4),'g/'+x,'image/jpeg']),...['kid1','kid2','kid3','kid4','kid5','young','smoke'].map(n=>[n,(n=='smoke'?n:n+'d')+'.png','image/png'])];
const imgs=all.filter(([n])=>n=='smoke'||want.includes(`'${n}'`)).map(([n,p,k])=>`<img id="i_${n}" src="${f64(p,k)}" style="display:none">`).join('');
const lay=`
let PS,CUR,VX,PV,BG,SC,ME=null;const VW=1080,VH=1920,Y0=600,SH=607.5;
credit=(u,l)=>{ME=[u,l];return ''};
const cr0=(us,lab)=>{const s=[...new Set(us.flatMap(n=>CRD.src[n]||[]))].filter(Boolean);return(lab||'صورة توضيحية')+(s.length?' | '+(s.length>2?'المصادر في الوصف':[...new Set(s.map(x=>'\\u2066'+CRD.cr[x][0]+', '+CRD.cr[x][1]+'\\u2069'))].join(' + ')):'')};
function setup(p){CUR=p;let at=0;PS=p.cuts.map(([a,b])=>{const q={a,b,at};at+=b-a;return q});p.len=Math.round(at*25)/25;
 for(const q of PS){let i=S.length-1;while(i>0&&S[i][0]>q.a)i--;S[i][3]=1}}                       // each cut opens clean, without the scene before it
function seg(T){let j=PS.length-1;while(j>0&&PS[j].at>T)j--;return j}
async function sinit(){await init();VX=document.getElementById('s').getContext('2d',{alpha:false});PV=new OffscreenCanvas(W,H);SC=new OffscreenCanvas(1080,608);BG=[new OffscreenCanvas(270,480),new OffscreenCanvas(270,480)]}
function vt(s,y,size,col,k,f,w,mx,o={}){if(k<=.003)return;const x=VX;x.save();x.globalAlpha=k;x.direction='rtl';x.textAlign='center';x.textBaseline='middle';x.font=w+' '+size+'px '+f;const q=x.measureText(s).width;if(q>mx){size*=mx/q;x.font=w+' '+size+'px '+f}x.lineJoin='round';
 if(o.st){x.strokeStyle='rgba(0,0,0,.92)';x.lineWidth=o.st;x.strokeText(s,540,y)}else{x.shadowColor='rgba(0,0,0,.9)';x.shadowBlur=size*.32;x.shadowOffsetY=4}x.fillStyle=col;x.fillText(s,540,y);x.restore()}
function lines(s,size,mx){if(s.includes('\\n'))return s.split('\\n');VX.font='700 '+size+'px Cairo';const w=q=>VX.measureText(q).width;if(w(s)<=mx)return[s];let best=null;for(const g of s.matchAll(/ /g)){const a=s.slice(0,g.index),b=s.slice(g.index+1),z=Math.max(w(a),w(b))+(/(^| )(ما|من|في|إن|اللي|أي|لو|على|كان|كانت|ولا|عن)$/.test(a)?260:0);if(!best||z<best[0])best=[z,a,b]}return best.slice(1)}
function sframe(T){const v=document.getElementById('v'),j=seg(T),q=PS[j],u=T-q.at,t=q.a+u,x=VX;let mix=0,m0=null;
 if(j>0&&u<.28){const p=PS[j-1];frame(p.b+u);m0=ME;PV.getContext('2d').drawImage(v,0,0);mix=1-ez(u/.28)}
 frame(t);const me=ME;if(mix>0){c.save();c.globalCompositeOperation='source-over';c.globalAlpha=mix;c.drawImage(PV,0,0);c.restore()}
 // backdrop: the same picture, enlarged, blurred and dark
 const b=BG[0].getContext('2d'),d=BG[1].getContext('2d');b.globalAlpha=1;b.drawImage(v,656,0,608,1080,0,0,270,480);d.filter='blur(16px)';d.drawImage(BG[0],-20,-36,310,552);d.filter='none';
 x.globalAlpha=1;x.imageSmoothingQuality='high';x.drawImage(BG[1],0,0,VW,VH);x.fillStyle='rgba(5,7,12,.70)';x.fillRect(0,0,VW,VH);
 let g=x.createLinearGradient(0,0,0,VH);g.addColorStop(0,'rgba(5,7,12,.75)');g.addColorStop(.3,'rgba(5,7,12,.15)');g.addColorStop(.66,'rgba(5,7,12,.25)');g.addColorStop(1,'rgba(5,7,12,.9)');x.fillStyle=g;x.fillRect(0,0,VW,VH);
 x.save();x.globalCompositeOperation='overlay';x.globalAlpha=.16;x.drawImage(NZ[0],0,0,1080,960,0,0,VW,960);x.drawImage(NZ[1],0,0,1080,960,0,960,VW,960);x.restore();   // still grain, keeps the dark backdrop from banding
 const s=SC.getContext('2d');s.globalCompositeOperation='source-over';s.imageSmoothingQuality='high';s.drawImage(v,0,0,1080,608);s.globalCompositeOperation='destination-in';g=s.createLinearGradient(0,0,0,608);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.035,'#000');g.addColorStop(.965,'#000');g.addColorStop(1,'rgba(0,0,0,0)');s.fillStyle=g;s.fillRect(0,0,1080,608);x.drawImage(SC,0,Y0);
 const lab=cr0(me[0],me[1]);x.save();x.globalAlpha=.78*(mix>0?1-mix:1);x.direction='rtl';x.textAlign='right';x.textBaseline='middle';x.font='700 25px Cairo';x.shadowColor='rgba(0,0,0,.9)';x.shadowBlur=8;x.fillStyle=CR;x.fillText(lab,1040,Y0-22);x.restore();
 // opening line for two seconds, closing line at the end
 const h=1-pr(T,2,.3),e=pr(t,CUR.endAt,.25)*(j==PS.length-1?1:0);vt(CUR.hook[0],330,104,CR,h,'Kufi',700,960);vt(CUR.hook[1],462,112,OR,h,'Kufi',700,960);vt(CUR.end,400,150,OR,e,'Kufi',700,960);
 for(const[a,z,w]of SUB[CUR.id])if(T>=a&&T<z){const k=cl((T-a)/.08+.2)*(z>=CUR.len-.05?1:cl((z-T)/.08)),L=lines(w,74,840);L.forEach((r,i)=>vt(r,1318+i*102-(L.length>1?0:-20),74,'#fff',k,'Cairo',700,860,{st:13}))}}
async function sshot(T,q){sframe(T);const b=await new Promise(r=>document.getElementById('s').toBlob(r,'image/jpeg',q)),a=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode.apply(null,a.subarray(i,i+32768));return btoa(s)}
function usedIn(p){setup(p);const o=new Set();for(let T=.02;T<p.len;T+=.2){const q=PS[seg(T)];frame(q.a+T-q.at);ME[0].forEach(n=>[].concat(CRD.src[n]||[]).forEach(x=>o.add(x)))}return[...o].filter(Boolean).map(x=>[x,...CRD.cr[x]])}
`;
const pg0=`spage${process.pid}.html`;
fs.writeFileSync(pg0,`<meta charset=utf8><style>${css}</style>${imgs}<canvas id=v width=1920 height=1080></canvas><canvas id=s width=1080 height=1920></canvas><script>window.SHORTS=1;const IDX=${J('idx.json')},ENV=${J('env.json')},SUBS=[],CRD=${J('credits.json')},SUB=${JSON.stringify(SB)},PLAN=${JSON.stringify(PL)};${code}${lay}</script>`);
(async()=>{const br=await chromium.launch(),pg=await br.newPage();pg.on('pageerror',e=>console.error('ERR',e.message));await pg.goto('file://'+process.cwd()+'/'+pg0);fs.unlinkSync(pg0);await pg.evaluate('sinit()');
if(m!='used')await pg.evaluate(id=>setup(PLAN.find(p=>p.id==id)),id);
if(m=='used')console.log(JSON.stringify(await pg.evaluate('Object.fromEntries(PLAN.map(p=>[p.id,usedIn(p)]))'),null,0));
else if(m=='stills'){const d=process.argv[5];fs.mkdirSync(d,{recursive:true});for(const t of process.argv[4].split(',').map(Number))fs.writeFileSync(`${d}/${id}_${t.toFixed(2).padStart(5,'0')}.jpg`,Buffer.from(await pg.evaluate(t=>sshot(t,.9),t),'base64'));console.log('missing',await pg.evaluate('[...MISS].join()'))}
else{const a=+process.argv[4],z=+process.argv[5],o=process.argv[6],ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','25','-c:v','mjpeg','-i','-','-vf','hqdn3d=2:1.5:5:5,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','20','-maxrate','9M','-bufsize','18M','-g','125','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-threads','1',o],{stdio:['pipe','inherit','inherit']}),t0=Date.now();
for(let f=a;f<z;f++){if(!ff.stdin.write(Buffer.from(await pg.evaluate(t=>sshot(t,.93),f/25),'base64')))await new Promise(r=>ff.stdin.once('drain',r))}ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log(o,z-a,'frames',((Date.now()-t0)/1000).toFixed(0)+'s')}
await br.close()})()
