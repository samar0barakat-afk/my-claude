const W=1920,H=1080;let NOW=0,c,G={},OFF,OF2,NZ=[];
const OR='#f0592b',CR='#f4ead6',AM='#ffb861',DK='#05070c';
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ez=x=>{x=cl(x);return x*x*(3-2*x)},pr=(t,a,d=.6)=>ez((t-a)/d),lerp=(a,b,k)=>a+(b-a)*k;
const wd=(t,a,b,d=.5)=>pr(t,a,d)*(1-pr(t,b-d,d));
const rnd=i=>{const s=Math.sin(i*127.1+311.7)*43758.5453;return s-Math.floor(s)};
function A(a,fn){if(a<=0.003)return;c.save();c.globalAlpha*=cl(a);fn();c.restore()}
function R(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
function rg(x,y,r,col,a=1,op){c.save();if(op)c.globalCompositeOperation=op;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.globalAlpha*=a;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()}
// photo with camera move: z from->to, pan in px
let used=[];
function P(n,k,o={}){const{z=[1,1.1],x=[0,0],y=[0,0],d=0,r=0}=o,s=lerp(z[0],z[1],k),im=G[n];if(used.indexOf(n)<0)used.push(n);c.save();c.translate(960+lerp(x[0],x[1],k),540+lerp(y[0],y[1],k));if(r)c.rotate(r);c.scale(s,s);c.drawImage(im,-1056,-594,2112,1188);c.restore();if(d)R(0,0,W,H,`rgba(3,5,10,${d})`)}
function T(s,x,y,size,o={}){const{col=CR,k=1,al='center',f='Kufi',w=700,sh=1}=o;if(k<=0.003)return;c.save();c.globalAlpha*=cl(k);c.direction='rtl';c.textAlign=al;c.textBaseline='middle';c.font=`${w} ${size}px ${f}`;if(sh){c.shadowColor='rgba(0,0,0,.85)';c.shadowBlur=size*.3;c.shadowOffsetY=3}c.fillStyle=col;c.fillText(s,x,y+(1-cl(k))*16);c.restore()}
// lower-third style heading: big kufi, thin line, small second line. right aligned
function HD(a,b,k,o={}){const{x=1800,y=250,size=104,col=OR}=o;if(k<=0)return;c.save();c.translate(x-300,y+50);c.scale(1,.42);rg(0,0,760,'rgba(3,5,10,.85)',cl(k));c.restore();T(a,x,y,size,{col,k,al:'right'});c.save();c.globalAlpha*=cl(k);R(x-420*k,y+size*.68,420*k,4,'rgba(244,234,214,.85)');c.restore();if(b)T(b,x,y+size*.68+52,50,{k:cl(k*1.6-.6),al:'right',w:500})}
function BIG(s,k,o={}){T(s,o.x||960,o.y||470,o.size||170,{col:o.col||OR,k})}
function spr(n,x,y,h,o={}){const im=G[n],w=h*im.width/im.height;c.save();c.translate(x,y);c.rotate(o.r||0);if(o.flip)c.scale(-1,1);c.globalAlpha*=o.a??1;c.drawImage(im,-w/2,-h,w,h);c.restore()}
function shadow(x,y,rx,ry,a=.7){c.save();c.translate(x,y);c.scale(1,ry/rx);rg(0,0,rx,'#000',a);c.restore()}
// chair set: textured wall + floor + pool of light
function set(k,cx,o={}){const w=o.warm,z=lerp(1,o.z||1.08,k),wall=G[w?'wallw':'wall'];used.push('wall');used.push('_chair');c.save();c.translate(960,700);c.scale(z,z);c.translate(-960,-700);
 c.drawImage(wall,-96,-300,2112,1188);const g=c.createLinearGradient(0,770,0,1080);g.addColorStop(0,w?'#1d150c':'#0b1019');g.addColorStop(1,w?'#3b2b18':'#1b2536');R(-96,770,2112,420,g);c.save();c.globalAlpha=.5;c.globalCompositeOperation='overlay';c.drawImage(wall,-96,770,2112,420);c.restore();
 R(-96,735,2112,38,w?'#1a120a':'#0a0e16');R(-96,733,2112,3,w?'rgba(255,214,150,.16)':'rgba(160,190,240,.14)');
 const lx=o.lx??960;rg(lx,430,760,w?'#8a5a24':'#4d668f',.6,'screen');c.save();c.translate(lx,935);c.scale(1,.24);rg(0,0,820,w?'#b87f3c':'#5877a8',.6,'screen');c.restore();
 const y=960;shadow(cx+10,y-22,330,60,.9);shadow(cx+190,y-38,330,40,.45);spr(w?'chairW':'chairN',cx,y,o.h||610,{r:o.r||0});c.restore()}
// shadow thrown on the wall: soft, multiplied, breathing with the lamp
function cast(n,x,y,h,o={}){used.push('_'+n);const a=o.a??.82,k=1+.006*Math.sin(NOW*1.7),d=Math.sin(NOW*1.1)*4;c.save();c.globalCompositeOperation='multiply';spr(n+'S',x+14+d*1.6,y+10,h*1.05*k,{...o,a:a*.45});spr(n,x+d,y,h*k,{...o,a});c.restore()}
// girl seen from behind, dark, with a thin rim of light
function braids(x,y,h,o={}){used.push('_braids');const d=Math.sin(NOW*.9)*3;spr(o.warm?'braidsW':'braidsN',x+d,y+Math.sin(NOW*1.3)*2.5,h,o)}
const tag='مشهد تخيلي';
function flash(t,at,d=.45){if(t>=at&&t<at+d)A(1-(t-at)/d,()=>R(0,0,W,H,'#fff'))}
function env(t){return ENV[Math.floor(t*100)]||0}
function wave(y,amp,t,a=1,col=AM){A(a,()=>{const n=120,w=1500/n;c.fillStyle=col;for(let i=0;i<n;i++){const e=env(t-Math.abs(i-60)*.012),h=4+amp*e*(.55+.45*Math.sin(i*2.3+t*9))*Math.exp(-(((i-60)/42)**2));c.fillRect(210+i*w,y-h/2,w*.5,h)}})}
function torch(n,k,t,path,o={}){P(n,k,{...o,d:.86});const[x,y,r]=path(t);const x2=OF2.getContext('2d');const keep=c;c=x2;c.globalCompositeOperation='source-over';c.clearRect(0,0,W,H);if(o.draw)o.draw();else P(n,k,o);c.globalCompositeOperation='destination-in';const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#000');g.addColorStop(.55,'rgba(0,0,0,.85)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over';c=keep;c.drawImage(OF2,0,0);rg(x,y,r*.9,'#ffe6b8',.16,'screen')}
function rec(t,k,o={}){used.push('_rec');const s=lerp(o.z0||1.18,o.z1||1.3,k),x=o.x??960,y=o.y??640;c.save();c.translate(x,y);c.scale(s,s);c.translate(-960,-560);c.drawImage(G.rec,0,0);const a=t*1.9;for(const[n,px,py]of[['reelL',612,440],['reelR',1309,436]]){c.save();c.translate(px,py);c.rotate(a);c.drawImage(G[n],-G[n].width/2,-G[n].height/2);c.restore();c.save();c.globalCompositeOperation='screen';for(const q of[-.6,2.54]){const g=c.createConicGradient(q,px,py);g.addColorStop(0,'rgba(255,240,210,.22)');g.addColorStop(.07,'rgba(0,0,0,0)');g.addColorStop(.93,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(255,240,210,.22)');c.fillStyle=g;c.beginPath();c.arc(px,py,328,0,7);c.fill()}c.restore()}c.restore();rg(960,300,1300,'#ffcf8a',.12,'screen');R(0,0,W,H,`rgba(4,4,8,${o.d??.28})`)}
const PN=[['الكرسي',(x)=>0],['الصورة','camf'],['الصوت','uher2c'],['بيل','bedw']];
function panels(t,at,o={}){R(0,0,W,H,DK);for(let i=0;i<4;i++){const x=1440-i*480,k=pr(t,at[i],.55),on=o.on==null||o.on==i;c.save();c.beginPath();c.rect(x+6,0,468,H);c.clip();c.translate(x+240,540);const z=.86+.0045*(t-(o.t0||t));c.scale(z,z);if(i==0){c.save();c.translate(-960,-540);set(0,950,{warm:o.warm,h:560});c.restore()}else{const nm=PN[i][1],sh=[0,-20,150,560][i];used.push(nm);c.drawImage(G[nm],-1056+sh,-640,2112,1320)}c.restore();R(x+6,0,468,H,`rgba(4,6,11,${lerp(.93,on?.18:.82,k)})`);const g=c.createLinearGradient(0,560,0,900);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.85)');R(x+6,560,468,520,g);T(PN[i][0],x+240,770,86,{k:k*(on?1:.45),col:o.on==i?OR:CR});R(x+240-70*k,835,140*k,4,OR)}}
function stamp(s,t,at,x=1420,y=330){const k=(t-at)/.22;if(k<=0)return;A(k*2,()=>{c.save();c.translate(x,y);c.rotate(-.09);const z=lerp(1.9,1,ez(k));c.scale(z,z);c.font='700 118px Kufi';const w=c.measureText(s).width+100;c.fillStyle='rgba(5,7,12,.72)';c.fillRect(-w/2,-95,w,190);c.strokeStyle=OR;c.lineWidth=9;c.strokeRect(-w/2,-95,w,190);T(s,0,2,118,{col:OR,sh:0});c.restore()})}
function vf(t){c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=5;for(const[x,y,a,b]of[[110,100,1,1],[1810,100,-1,1],[110,880,1,-1],[1810,880,-1,-1]]){c.beginPath();c.moveTo(x,y+b*90);c.lineTo(x,y);c.lineTo(x+a*130,y);c.stroke()}if(t%1<.6)rg(175,165,17,'#ff2a1a',1),c.fillStyle='#ff3b2a',c.beginPath(),c.arc(175,165,13,0,7),c.fill();c.save();c.direction='ltr';T('REC',250,167,44,{f:'Cairo',sh:0});c.restore();for(let y=0;y<H;y+=4)R(0,y,W,1,'rgba(0,0,0,.16)')}
function kn(t){let s=0;for(const q of KN){const d=t-q;if(d>=0&&d<.35)s=Math.max(s,Math.exp(-d*14))}return s}
const KN=[102.9,103.4,103.9,105.7,106.05,106.4,108.1,108.45,108.8,113.6,114.0,118.9,119.05,120.9,122.3,122.7,123.0];
function lev(t,k,o={}){P(o.n||'bedw',k,{z:[1.25,1.33],x:[230,250],y:[-60,-70],...(o.m||{})});rg(1080,330,820,o.n?'#8fb4ff':'#ffd08a',.42,'screen');cast('float',(o.x||1090)-k*14,(o.y||640)-k*16,o.h||560,{r:-.10+.02*Math.sin(t*1.2),a:.86})}
function jump(t,i,x,y,r,at){A(pr(t,at,.25)*(i==2?1:.55),()=>cast('float',x,y,400,{r,a:i==2?.9:.7}))}
// [start, draw(t,u,k), extra label]
const S=[
[0,(t,u,k)=>{P('hall',k,{z:[1.02,1.2],y:[0,40]});HD('روح إنفيلد','الحكاية اللي اتعمل عنها The Conjuring 2',pr(t,.9,.9));wave(800,150,t,.75)}],
[4.7,(t,u,k)=>{P('alone',k,{z:[1.05,1.25],x:[0,-130],y:[0,-30]})}],
[8.95,(t,u,k)=>{P('hall1',k,{z:[1.05,1.16]});braids(900,1330,lerp(900,945,k));HD('11 سنة','',pr(u,1.6))},tag],
[13.0,(t,u,k)=>{P('win',k,{z:[2,1.8],x:[-150,-120],y:[420,380]});HD('جانيت','بنت من إنفيلد، لندن',pr(u,.2))}],
[14.85,(t,u,k)=>{P('type',k,{z:[1.02,1.14],x:[40,-40]});HD('تقرير الشرطة','اتكتب بعد اللي شافته',pr(u,1))}],
[18.4,(t,u,k)=>{set(k,lerp(760,1160,ez((u-.5)/1.7)));T('ومحدش جنبه',960,240,110,{col:OR,k:pr(t,20.9)})},tag],
[22.5,(t,u,k)=>{if(t<23.55){P('camf',u,{z:[1.15,1.25]})}else{lev(t,cl((t-23.55)/3));flash(t,23.55)}},tag],
[26.4,(t,u,k)=>{P('hallw',k,{z:[1.25,1.05],d:.25});BIG('ورا البيبان',pr(u,.2),{size:210,y:440});R(960-260*pr(u,.5),580,520*pr(u,.5),4,CR);T('نحكي... وبعدين نفحص',960,650,64,{k:pr(u,.9),w:500})}],
[28.8,(t,u,k)=>{P('proj',k,{z:[1.05,1.18]});A(.10+.06*Math.sin(t*37),()=>R(0,0,W,H,'#ffe2ad'));HD('The Conjuring 2','فيلم الرعب المأخوذ عن البيت ده',pr(t,30.4))}],
[32.6,(t,u,k)=>{panels(t,[36.9,37.8,38.6,39.5],{t0:32.6});T('أربع حاجات',960,190,120,{k:pr(u,.3),col:OR})}],
[42.0,(t,u,k)=>{panels(t,[0,0,0,0],{t0:32.6,warm:t>43.9});A(pr(t,43.9,.5)*.0,()=>0);T(t<43.9?'نحكي':'وبعدين نفحص',960,190,120,{k:t<43.9?pr(u,.1):pr(t,43.9),col:OR})}],
[46.3,(t,u,k)=>{P('moon',k,{z:[1,1.15],x:[0,-80]});T('خلوا رأيكم في بالكم',720,350,80,{k:pr(u,.2)});BIG('مصدقين، ولا لأ؟',pr(t,49.0),{x:720,y:520,size:140})}],
[51.6,(t,u,k)=>{P('lon77',k,{z:[1.02,1.14],x:[-40,40]});HD('لندن','أغسطس 1977',pr(u,.4))}],
[55.0,(t,u,k)=>{P('green',k,{z:[1.02,1.14],x:[50,-40]});HD('إنفيلد','جرين ستريت: الشارع الحقيقي، صورة حديثة',pr(u,.4))}],
[58.6,(t,u,k)=>{P('green',k,{z:[1.5,1.7],x:[330,400],y:[-120,-150]});HD('بيت رقم 284','دي صورة الشارع، مش البيت نفسه',pr(u,.3))}],
[61.6,(t,u,k)=>{P('bedrmw',k,{z:[1.02,1.12],d:.62});T('بيجي',960,235,130,{col:OR,k:pr(u,.05)});T('الأم',960,335,50,{k:pr(u,.4),w:500});[['مارجريت','13 سنة',66],['جانيت','11 سنة',67.8],['جوني','10 سنين',69.7],['بيلي','7 سنين',70.9]].forEach((q,i)=>{const x=1560-i*400,z=pr(t,q[2]);T(q[0],x,560,84,{k:z});R(x-90*z,622,180*z,4,OR);T(q[1],x,672,48,{k:z,w:500,col:AM})})}],
[73.2,(t,u,k)=>{const q=t>76.9&&t<80?1:0;P('bedrm',k,{z:[1.04,1.16],x:[Math.sin(t*51)*9*q,Math.sin(t*51)*9*q],y:[Math.sin(t*67)*7*q,Math.sin(t*67)*7*q],r:Math.sin(t*43)*.004*q});HD('السراير بتتهز','',pr(t,77.2))}],
[80.2,(t,u,k)=>{P('bed',k,{z:[1.16,1.04],x:[-60,20]})}],
[84.3,(t,u,k)=>{P('knob',k,{z:[1.05,1.3],x:[0,30],y:[0,20]});HD('تاني ليلة','',pr(u,.2))}],
[87.2,(t,u,k)=>{P('hall',k,{z:[1.1,1.35],y:[20,60]})}],
[90.7,(t,u,k)=>{const m=ez((t-91.1)/2.2);P('dress',m,{z:[1.1,1.16],x:[110,-60],y:[-20,-20]});HD('الكومدينو','ساب مكانه، ورايح ناحية الباب',pr(t,91.5),{x:1800})}],
[94.0,(t,u,k)=>{const a=ez((t-94.5)/.8),b=ez((t-95.9)/1.1);P('dress',k,{z:[1.2,1.24],x:[-60+170*a-190*b,-60+170*a-190*b],y:[-30,-30]});HD('اتحرك تاني','',pr(t,95.5))}],
[97.3,(t,u,k)=>{const j=t>99.1?Math.sin(t*39)*4:0;P('dress',k,{z:[1.35,1.55],x:[180+j,220+j],y:[-90,-130]});HD('حاجة بتزق','من الناحية التانية',pr(t,100.3))}],
[102.5,(t,u,k)=>{const q=kn(t);P('wall',k,{z:[1.05+q*.02,1.18+q*.02],x:[q*8,q*8],y:[-q*6,-q*6]});rg(960,460,760,'#7f9ccf',.18+.3*q,'screen');T('كأن فيه حد محبوس جواها',960,440,100,{col:OR,k:pr(t,106.2)})}],
[109.0,(t,u,k)=>{const b=Math.sin(t*11)*7;P('lonm',k,{z:[1.05,1.28],y:[b,b+30]})}],
[111.4,(t,u,k)=>{const o={z:[1.05,1.12]};torch('room1w',k,t,t=>[960+620*Math.sin((t-111.4)*1.05),560+130*Math.sin((t-111.4)*1.9),400],o);HD('ملقاش حد','',pr(t,116.4))}],
[117.7,(t,u,k)=>{const q=kn(t);P('wall',k,{z:[1.12,1.12],x:[90+q*8,-80+q*8]});rg(1000-300*k,450,700,'#7f9ccf',.15+.3*q,'screen');HD('في الحيطة','',pr(t,119.0))}],
[120.6,(t,u,k)=>{const q=kn(t);P('room3',k,{z:[1.3,1.36],y:[170-q*8,130-q*8]});HD('في السقف','',pr(u,.2),{y:560})}],
[123.5,(t,u,k)=>{P('pol',k,{z:[1.03,1.13],x:[30,-30],d:.2});const f=Math.max(0,Math.sin(t*8.5));rg(1050,120,1100,'#2f6bff',.55*f,'screen');HD('1 بالليل','',pr(t,124.7),{x:620,y:200})}],
[126.1,(t,u,k)=>{P('polc',k,{z:[1.03,1.14],x:[-30,20],d:.15});const f=Math.max(0,Math.sin(t*8.5+1));rg(300,60,1300,'#2f6bff',.5*f,'screen');HD('كارولين','من ظباط الشرطة',pr(t,127.8),{x:860})}],
[129.4,(t,u,k)=>{const x=lerp(700,1130,ez((t-132.75)/1.6));set(k,x,{z:1.12});HD('ومحدش جنبه','',pr(t,135.2),{y:220})},tag],
[137.1,(t,u,k)=>{const o={draw:()=>set(k,960,{h:720,z:1.1,warm:1})};set(k,960,{h:720,z:1.1});R(0,0,W,H,'rgba(2,3,8,.62)');const keep=used.slice();const x=960+190*Math.sin(u*1.35),y=600+210*Math.sin(u*.95+1);const x2=OF2.getContext('2d'),kc=c;c=x2;c.globalCompositeOperation='source-over';c.clearRect(0,0,W,H);set(k,960,{h:720,z:1.1,warm:1});c.globalCompositeOperation='destination-in';const g=c.createRadialGradient(x,y,0,x,y,330);g.addColorStop(0,'#000');g.addColorStop(.6,'rgba(0,0,0,.8)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over';c=kc;c.drawImage(OF2,0,0);T('سلك؟',1560,330,84,{k:pr(t,139.6)});T('خيط؟',1560,460,84,{k:pr(t,140.4)});T('ملقتش',380,400,130,{col:OR,k:pr(t,142.7)})},tag],
[144.0,(t,u,k)=>{P('typec',k,{z:[1.02,1.12],x:[-30,30]});HD('اتكتب في التقرير','',pr(u,.3))}],
[146.5,(t,u,k)=>{set(k,960,{z:1.22,warm:0});T('افتكروا الكرسي ده',960,210,110,{col:OR,k:pr(u,.2)})},tag],
[149.6,(t,u,k)=>{P('news',k,{z:[1.02,1.14]});HD('الجرايد','',pr(u,.4))}],
[151.8,(t,u,k)=>{P('cam',k,{z:[1.03,1.15],x:[-20,30]});HD('جراهام','مصور صحفي',pr(t,152.6));flash(t,155.0)}],
[154.0,(t,u,k)=>{P('marb2',k,{z:[1.5,1.15],x:[Math.sin(t*3)*50,Math.sin(t*3)*50],r:.12-.2*k});if(t>=155)flash(t,155.0);const h=t-156.6;if(h>0&&h<.5)R(0,0,W,H,`rgba(0,0,0,${.8*(1-h*2)})`);HD('لعب بتطير','',pr(t,154.5))}],
[159.0,(t,u,k)=>{P('camf',k,{z:[1.05,1.22]});flash(t,161.9)}],
[161.9,(t,u,k)=>{lev(t,k,{n:'bed'});flash(t,161.9,.6);T('مشهد تخيلي، مش الصورة الأصلية',1500,900,44,{k:pr(u,.6),w:500,col:AM})},tag],
[166.1,(t,u,k)=>{lev(166.1,k,{n:'bed',m:{z:[1.33,1.42]}});R(0,0,W,H,'rgba(3,5,12,.25)');T('لحظة... وبتعدي',520,300,100,{col:OR,k:pr(u,.3)})},tag],
[169.0,(t,u,k)=>{P('uher5',k,{z:[1.04,1.16],x:[-30,30]});HD('يسجل كل حاجة','',pr(t,170.6))}],
[172.8,(t,u,k)=>{P('uher1',k,{z:[1.04,1.18],x:[40,-40]});HD('موريس جروس','باحث في الحاجات الغريبة',pr(u,.4))}],
[178.1,(t,u,k)=>{P('typec',k,{z:[1.14,1.02],x:[30,-30]});HD('جاي بلايفير','كاتب',pr(t,179.8))}],
[181.4,(t,u,k)=>{P('night',k,{z:[1.03,1.16],y:[0,-20],d:.15});HD('حكاية موريس','بنته ماتت قبلها بسنة',pr(t,183.2),{size:96})}],
[187.1,(t,u,k)=>{P('hall3',k,{z:[1.05,1.25]});HD('صدف غريبة','',pr(t,187.9))}],
[191.4,(t,u,k)=>{P('cur',k,{z:[1.05,1.18],d:.45});BIG('جانيت',pr(t,193.05,.35),{size:230,y:450})}],
[195.7,(t,u,k)=>{P('uher2',k,{z:[1.03,1.15],d:.3});const n=Math.round(180*ez((t-196.9)/1.7));T('+'+n,1480,330,240,{col:OR,k:pr(t,196.9),f:'Cairo'});T('ساعة تسجيل',1480,500,74,{k:pr(t,198.7)})}],
[201.6,(t,u,k)=>{rec(t,k,{z0:1.1,z1:1.28});const w=t<205.2?'':t<207.6?'تصفير':t<210.8?'هوهوة':t<212.9?'زومة':'كلام';if(w)T(w,960,790,120,{col:OR,k:1})}],
[214.8,(t,u,k)=>{P('bedw',k,{z:[1.5,1.62],x:[-330,-350],y:[190,200]});rg(1120,380,900,'#ffb866',.4,'screen');cast('man',1180,1420,lerp(1120,1230,k),{a:.88*pr(u,.3,1.2)});braids(430,1300,860,{warm:1});HD('«اسمي بيل»','',pr(t,215.8),{x:1800,y:230})},tag],
[218.7,(t,u,k)=>{P('alone',k,{z:[1.08,1.42],x:[-60,-330],y:[0,-60]});[['نظري راح',218.85],['وجالي نزيف',219.95],['ونمت',221.8],['ومت على الكرسي',222.9]].forEach((q,i)=>T(q[0],560,230+i*130,i==3?104:80,{col:i==3?OR:CR,k:pr(t,q[1],.35)}))}],
[226.3,(t,u,k)=>{P('bedrm',k,{z:[1.08,1.2]});rg(1250,330,800,'#8fb4ff',.35,'screen');cast('man',1230,1520,1130,{a:.8});braids(480,1310,880);HD('مية... ولزق','عشان يتأكد إن الصوت مش منها',pr(t,228.6),{y:220})},tag],
[232.4,(t,u,k)=>{rec(t,k,{z0:1.3,z1:1.38,d:.45});wave(480,330,t,1);T('والصوت فضل يتكلم',960,230,100,{col:OR,k:pr(t,233.4)})}],
[235.8,(t,u,k)=>{P('radio',k,{z:[1.03,1.1]});HD('راديو في لندن','',pr(u,.5),{y:200,size:90})}],
[238.3,(t,u,k)=>{P('radioc',k,{z:[1.03,1.18],d:.35*pr(t,240)});BIG('«ده أبويا»',pr(t,240.25,.3),{size:210,y:430})}],
[242.2,(t,u,k)=>{P('bed',k,{z:[1.05,1.12],x:[-40,10]});HD('تيري ويلكنز','ابن بيل',pr(u,.2))}],
[244.2,(t,u,k)=>{P('wallw',k,{z:[1.04,1.14]});rg(760,420,1000,'#ffb866',.42,'screen');cast('man',lerp(700,740,k),1640,1470,{a:.88});HD('بيل ويلكنز','كان ساكن في البيت ده بجد',pr(t,245))},tag],
[249.4,(t,u,k)=>{P('bed63',k,{z:[1.03,1.18],x:[-60,60]});BIG('1963',pr(t,250.8,.3),{x:1420,y:300,size:230})}],
[253.4,(t,u,k)=>{P('green',k,{z:[1.1,1.16],d:.72});const q=ez((u-.3)/1.4);R(1560-1200*q,560,1200*q,5,OR);for(const[x,z]of[[1560,1],[360,q>.98?1:0]])A(z,()=>{c.fillStyle=CR;c.beginPath();c.arc(x,562,16,0,7);c.fill()});T('1963',1560,440,110,{f:'Cairo'});T('بيل مات',1560,650,58,{w:500});T('1977',360,440,110,{f:'Cairo',k:pr(u,1.7)});T('أول ليلة',360,650,58,{w:500,k:pr(u,1.7)});T('14 سنة',960,450,150,{col:OR,k:pr(u,1.1)})}],
[257.3,(t,u,k)=>{const q=pr(t,259.2,.8);P('hall',k,{z:[1.1,1.2]});A(q,()=>P('hallw',k,{z:[1.1,1.2]}));T('بنحكي...',960,360,150,{k:pr(u,.4)});T('وبعدين بنفحص',960,570,170,{col:OR,k:pr(t,259.3)})}],
[261.6,(t,u,k)=>{P('door',k,{z:[1.03,1.22]});HD('حاجة خبيتها عليكم','',pr(t,262.6),{size:92,y:180})}],
[265.6,(t,u,k)=>{P('bedrmw',k,{z:[1.05,1.1]});vf(t)}],
[269.7,(t,u,k)=>{P('bedrmw',k,{z:[1.25,1.32],x:[-120,-120]});braids(820,1330,900,{warm:1});vf(t);HD('بتتني المعالق بإيديها','والكاميرا شغالة',pr(t,271.2),{x:1690,y:230,size:78})},tag],
[276.2,(t,u,k)=>{P('cur',k,{z:[1.03,1.2],d:.35});T('جانيت اعترفت',960,270,140,{col:OR,k:pr(u,.2)});T('«فبركنا مرة ولا اتنين»',960,480,96,{k:pr(t,278.3)});T('وكانوا بيقفشوهم كل مرة',960,640,70,{k:pr(t,283.3),w:500,col:AM})}],
[286.3,(t,u,k)=>{P('wallw',k,{z:[1.03,1.12],d:.45});const q=pr(t,289.2,.7);c.lineWidth=46;c.strokeStyle='rgba(244,234,214,.22)';c.beginPath();c.arc(600,480,250,0,7);c.stroke();c.strokeStyle=OR;c.beginPath();c.arc(600,480,250,-Math.PI/2,-Math.PI/2+Math.PI*.04*q);c.stroke();T('2%',600,490,170,{f:'Cairo',k:q,col:OR});T('اتفبرك',1350,360,110,{k:q});T('والباقي حصل بجد',1350,560,84,{k:pr(t,291),col:AM});T('ده كلامها هي',1350,670,54,{k:pr(t,291.9),w:500})}],
[293.8,(t,u,k)=>{panels(t,[293.9,294.1,294.3,294.5],{t0:293.8,warm:1});T('نفحصهم واحدة واحدة',960,190,100,{k:pr(u,.3),col:OR})}],
[296.8,(t,u,k)=>{P('bedw',k,{z:[1.04,1.1],d:.3});HD('الصورة','نطة؟ ولا طيران؟',pr(u,.2));[[300,640,-.1],[520,520,-.25],[760,430,-.42],[1000,470,-.2],[1220,640,.05]].forEach((q,i)=>jump(t,i,q[0],q[1]+60,q[2],298.6+i*.4))},tag],
[304.2,(t,u,k)=>{P('cam',k,{z:[1.05,1.18],x:[40,-20]});HD('المصور','مرضيش يحكم',pr(u,.4),{y:200});stamp('مش دليل',t,310.6,1400,560)}],
[311.6,(t,u,k)=>{rec(t,k,{z0:1.15,z1:1.28,d:.4});wave(790,180,t,.9);HD('الصوت','أي حد يتمرن يقدر يعمله؟',pr(u,.2))}],
[318.1,(t,u,k)=>{P('knob',k,{z:[1.03,1.25],y:[0,30]});HD('ليه؟','محدش كان مسموحله يقعد معاها',pr(t,319.6));stamp('مش دليل',t,326.0,560,480)}],
[327.6,(t,u,k)=>{P('room1',k,{z:[1.14,1.04],x:[-30,40]});HD('بيل','راجل حقيقي، ومات هنا بجد',pr(u,.2))}],
[331.3,(t,u,k)=>{P('greenb',k,{z:[1.03,1.16],x:[-40,40],d:.15});HD('سمعوا حكايته؟','ده احتمال، ومفيش حاجة تأكده',pr(t,332.6),{size:92})}],
[338.3,(t,u,k)=>{P('bed63',k,{z:[1.1,1.18],d:.4});BIG('؟',pr(u,.4),{size:440,y:440})}],
[341.1,(t,u,k)=>{set(k,960,{warm:1,z:1.06});T('فاضل الكرسي',960,200,130,{col:OR,k:pr(u,.1)})},tag],
[343.6,(t,u,k)=>{P('polc',k,{z:[1.03,1.14],x:[30,-30],d:.15});HD('واحدة من بره العيلة','شغلتها تدور على الدليل',pr(u,.2),{size:86,x:980})}],
[347.1,(t,u,k)=>{set(k,960,{h:720,z:1.05});T('دورت... وملقتش',960,180,110,{col:OR,k:pr(u,.1)})},tag],
[349.1,(t,u,k)=>{P('type',k,{z:[1.03,1.14]});HD('كلام على الورق بس','من غير تصوير',pr(u,.5),{size:86})}],
[352.8,(t,u,k)=>{panels(t,[0,0,0,0],{t0:352.8,on:t>354.6?0:null,warm:1});T('هو ده اللي محيرني',960,190,120,{col:OR,k:pr(t,356.0,.3)})}],
[357.7,(t,u,k)=>{P('win',k,{z:[1.8,2],x:[-120,-150],y:[380,420],d:.55*pr(t,359.6,.8)});HD('أكتر من سنة','وبعدين هدي',pr(u,.3))}],
[360.8,(t,u,k)=>{P('proj',k,{z:[1.18,1.04],d:.15});A(.10+.06*Math.sin(t*37),()=>R(0,0,W,H,'#ffe2ad'));HD('The Conjuring 2','وغيروا في الحكاية كتير',pr(t,363.3))}],
[367.3,(t,u,k)=>{P('moon',k,{z:[1.05,1.12],d:.2});BIG('سؤالين',pr(u,.2),{size:200,y:430,x:900})}],
[370.4,(t,u,k)=>{P('bedrmw',k,{z:[1.05,1.15],d:.25});braids(640,1310,880,{warm:1});HD('لو بجد...','البنات فبركوا ليه؟',pr(u,.1),{size:120})},tag],
[374.3,(t,u,k)=>{set(k,lerp(560,700,ez((u-1.8)/1.4)),{z:1.06});HD('لو فبركة...','الكرسي اتحرك إزاي؟',pr(u,.1),{size:120})},tag],
[377.9,(t,u,k)=>{panels(t,[0,0,0,0],{t0:377.9});T('لسه على رأيكم؟',960,190,120,{col:OR,k:pr(u,.2)})}],
[382.0,(t,u,k)=>{P('hallw',k,{z:[1.05,1.12],d:.6});T('اكتبوا كلمة واحدة',960,220,84,{k:pr(u,.1)});for(const[s,x,a,col]of[['بجد',1380,383.3,OR],['فبركة',540,384.1,CR]])A(pr(t,a,.35),()=>{c.strokeStyle=col;c.lineWidth=6;c.strokeRect(x-300,370,600,280);R(x-300,370,600,280,'rgba(5,7,12,.55)');T(s,x,510,160,{col})})}],
[385.2,(t,u,k)=>{P('hallw',k,{z:[1.05,1.2],d:.25});BIG('ورا البيبان',pr(u,.2),{size:200,y:380});A(pr(u,.9),()=>{c.fillStyle='#c22f17';c.beginPath();c.roundRect(735,560,450,120,60);c.fill();T('اشتركوا',960,618,72,{col:'#fff',sh:0})})}],
[389.4,(t,u,k)=>{const o=pr(t,395.0,.18);P('alone',k,{z:[1.05,1.5],x:[0,-380],y:[0,-80]});T('تصبحوا على خير',620,300,100,{k:pr(u,.2)*(1-pr(t,393.4))});T('لو عرفتوا تناموا',620,450,80,{col:OR,k:pr(t,391.2)*(1-pr(t,393.4))});A(o,()=>R(0,0,W,H,'#000'))}],
];
const END=396.2;
function draw(i,t){NOW=t;const en=i+1<S.length?S[i+1][0]:END,u=t-S[i][0];used=[];c.save();S[i][1](t,u,cl(u/(en-S[i][0]+.3)));c.restore();return used.slice()}
function credit(us,lab){const m={_chair:'chair5',_braids:'j1',_man:'k1',_float:'h2',_rec:'uher3'},s=[...new Set(us.map(n=>m[n]||CRD.src[n]))].filter(Boolean);if(s.length>2&&s.length!=3)return'صور توضيحية: المصادر في الوصف';if(s.length==3)return(lab?lab+' | ':'')+'المصادر في الوصف';return(lab||'صورة توضيحية')+' | '+s.map(x=>'\u2066'+CRD.cr[x][0]+', '+CRD.cr[x][1]+'\u2069').join(' + ')}
function frame(t){c.globalAlpha=1;c.globalCompositeOperation='source-over';let i=S.length-1;while(i>0&&S[i][0]>t)i--;const D=.3,u=t-S[i][0];R(0,0,W,H,DK);let us;const hard=[161.9,166.1].includes(S[i][0]);
 if(i>0&&u<D&&!hard){draw(i-1,t);const kc=c;c=OFF.getContext('2d');c.globalAlpha=1;R(0,0,W,H,DK);us=draw(i,t);c=kc;c.save();c.globalAlpha=ez(u/D);c.drawImage(OFF,0,0);c.restore()}else us=draw(i,t);
 // finish: dust, vignette, grain, flicker
 for(let k=0;k<34;k++){const x=(rnd(k)*W+t*(6+rnd(k+3)*14)+Math.sin(t*.6+k)*24)%W,y=(rnd(k+50)*H+t*(9+rnd(k+8)*14))%H,r=1+rnd(k+4)*2.2;A(.08+.22*rnd(k+6),()=>{c.fillStyle='#ffe9c8';c.beginPath();c.arc(x,y,r,0,7);c.fill()})}
 c.drawImage(VG,0,0);A(.075,()=>{c.globalCompositeOperation='overlay';const f=Math.floor(t*25);c.globalAlpha=.24;c.drawImage(NZ[f%4],-Math.floor(rnd(f)*300),-Math.floor(rnd(f+9)*300))});
 A(.75*(1-pr(t,395,.18)),()=>T(credit(us,S[i][2]),44,44,24,{al:'left',w:700,f:'Cairo'}));
 for(const[a,b,s]of SUBS)if(t>=a&&t<b){const k=cl((t-a)/.12)*cl((b-t)/.12);let L=[s],sz=54;if(s.length>44){const m=s.length/2,sp=[...s.matchAll(/ /g)].map(x=>x.index).sort((p,q)=>Math.abs(p-m)-Math.abs(q-m))[0];L=[s.slice(0,sp),s.slice(sp+1)]}L.forEach((q,j)=>{c.save();c.globalAlpha=k;c.direction='rtl';c.textAlign='center';c.textBaseline='middle';c.font=`700 ${sz}px Cairo`;c.lineJoin='round';c.strokeStyle='rgba(0,0,0,.9)';c.lineWidth=9;const y=1000-(L.length-1-j)*70;c.strokeText(q,960,y);c.fillStyle='#fff';c.fillText(q,960,y);c.restore()})}
 if(t<.5)A(1-t/.5,()=>R(0,0,W,H,'#000'))}
let VG;function tint(im,rgb,b){const o=new OffscreenCanvas(im.width,im.height),x=o.getContext('2d');x.filter=b;x.drawImage(im,0,0);x.filter='none';x.globalCompositeOperation='source-atop';x.fillStyle=rgb;x.fillRect(0,0,im.width,im.height);const g=x.createLinearGradient(0,im.height*.35,0,im.height);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.5)');x.fillStyle=g;x.fillRect(0,0,im.width,im.height);return o}
async function init(){c=document.getElementById('v').getContext('2d',{alpha:false});OFF=new OffscreenCanvas(W,H);OF2=new OffscreenCanvas(W,H);
 for(const e of document.querySelectorAll('img')){await e.decode();G[e.id.slice(2)]=await createImageBitmap(e)}
 G.chairN=tint(G.chair,'rgba(40,60,100,.12)','saturate(.6) brightness(1.12)');G.chairW=tint(G.chair,'rgba(120,70,20,.14)','saturate(.8) brightness(.9)');
 for(const[n,col]of[['braidsN','#a9c4ff'],['braidsW','#ffc27a']]){const im=G.braids,o=new OffscreenCanvas(im.width,im.height),x=o.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-atop';x.fillStyle=col;x.fillRect(0,0,o.width,o.height);x.filter='blur(5px)';x.drawImage(im,5,11,im.width-10,im.height);x.filter='blur(26px)';x.globalAlpha=.78;x.drawImage(im,14,26,im.width-28,im.height);x.globalAlpha=1;x.filter='none';
 // a few hair strands and braid weave catching the light
 x.lineWidth=2.6;x.strokeStyle=col;const q=o.width/860;{const g=x.createRadialGradient(455*q,70*q,5,455*q,70*q,190*q);g.addColorStop(0,col+'2e');g.addColorStop(1,col+'00');x.fillStyle=g;x.fillRect(0,0,o.width,300*q)}x.filter='blur(1.5px)';
 for(const sx of[299,601])for(let y=262;y<430;y+=19){x.globalAlpha=.13;x.beginPath();x.moveTo((sx-13)*q,y*q);x.quadraticCurveTo(sx*q,(y+15)*q,(sx+13)*q,y*q);x.stroke()}x.globalAlpha=1;x.filter='none';G[n]=o}
 for(const n of['man','float']){const im=G[n],o=new OffscreenCanvas(im.width+80,im.height+80),x=o.getContext('2d');x.filter='blur(16px)';x.drawImage(im,40,40);G[n+'S']=o}
 VG=new OffscreenCanvas(W,H);let x=VG.getContext('2d'),g=x.createRadialGradient(960,520,480,960,540,1180);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.58)');x.fillStyle=g;x.fillRect(0,0,W,H);g=x.createLinearGradient(0,820,0,1080);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.6)');x.fillStyle=g;x.fillRect(0,820,W,260);
 for(let q=0;q<4;q++){const n=new OffscreenCanvas(W+300,H+300),y=n.getContext('2d'),d=y.createImageData(n.width,n.height);let s=q*7919+88172645;for(let i=0;i<d.data.length;i+=4){s^=s<<13;s^=s>>>17;s^=s<<5;const v=128+(((s>>>8)&255)+((s>>>16)&255)-255)*.42;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}y.putImageData(d,0,0);NZ.push(n)}
 await Promise.all(['700 80px Kufi','500 80px Kufi','700 80px Cairo','900 80px Cairo'].map(f=>document.fonts.load(f,'ورا A1')));await document.fonts.ready}
async function shot(t,q){frame(t);const b=await new Promise(r=>document.getElementById('v').toBlob(r,'image/jpeg',q));const a=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode.apply(null,a.subarray(i,i+32768));return btoa(s)}
function thumb(){NOW=0;c.globalAlpha=1;P('bedw',.5,{z:[1.75,1.75],x:[-430,-430],y:[330,330]});rg(1050,360,1150,'#ffa040',.62,'screen');cast('man',1330,1730,1690,{a:.95});c.drawImage(VG,0,0);rg(470,520,620,'#ffb050',.45,'screen');braids(480,1300,980,{warm:1});
 for(const ps of[0,1])for(const[q,x,y,z,col]of[['مين',1370,590,240,'#fff'],['بيتكلم؟',1370,905,265,'#ffc400']]){c.save();c.direction='rtl';c.textAlign='center';c.textBaseline='middle';c.font=`900 ${z}px Cairo`;c.lineJoin='round';c.strokeStyle='rgba(0,0,0,.92)';c.lineWidth=30;c.shadowColor='#000';c.shadowBlur=40;if(!ps)c.strokeText(q,x,y);else{c.shadowBlur=0;c.fillStyle=col;c.fillText(q,x,y)}c.restore()}return document.getElementById('v').toDataURL('image/png').split(',')[1]}
