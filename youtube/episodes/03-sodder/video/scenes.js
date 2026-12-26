// Sodder episode. Every scene starts from a spoken phrase (IDX = start/end of each phrase), so a re-cut of the voice moves the picture with it.
const I=(n,o=0)=>IDX[n][0]+o,IE=n=>IDX[n][1],END=604.5;
const FL=t=>.72+.14*Math.sin(t*9.1)+.09*Math.sin(t*17.3+1)+.06*Math.sin(t*29.7+2);
function use(n){if(used.indexOf(n)<0)used.push(n)}
function snow(t,n=150,a=.9,wind=40){for(let i=0;i<n;i++){const z=rnd(i+.3),v=70+190*z,x=((rnd(i)*2300+t*wind*(.5+z)+Math.sin(t*(.5+z)+i)*38)%2300+2300)%2300-190,y=(rnd(i+500)*1200+t*v)%1200-60,r=2+7*z*z;A(a*(.35+.6*z),()=>c.drawImage(G.flake,x-r*1.6,y-r*1.6,r*3.2,r*3.2))}}
function smoke(t,a,col='W',v=60,o={}){const im=G['smoke'+col];A(a,()=>{for(const[s,vx,q]of[[1.15,14,0],[1.85,-24,700]]){const w=2000*s,h=1200*s,x=((t*vx+q)%w+w)%w-w,y=((-t*v*s+q)%h+h)%h-h;for(let X=x;X<W;X+=w)for(let Y=y;Y<H;Y+=h)c.drawImage(im,X,Y,w,h)}})}
function glow(t,x,y,r,a=.7,col='#ff6a12'){rg(x,y,r,col,a*FL(t),'screen')}
function embers(t,n=60,a=.9,x0=0,x1=W){for(let i=0;i<n;i++){const v=120+220*rnd(i+7),l=1250/v,p=((t+rnd(i)*l)%l)/l,x=x0+(x1-x0)*rnd(i+31)+Math.sin(t*(1+rnd(i+2))+i)*50*p+60*p,y=1130-1250*p,r=1.2+2.6*rnd(i+3);rg(x,y,r*5,'#ff7a1c',a*.5*(1-p),'screen');A(a*(1-p)*(.6+.4*Math.sin(t*13+i)),()=>{c.fillStyle='#ffd08a';c.beginPath();c.arc(x,y,r,0,7);c.fill()})}}
// a real fire photo laid over a dark one (black adds nothing)
function fire(n,t,x,y,s,a=1){use(n);c.save();c.globalCompositeOperation='screen';c.globalAlpha*=a*FL(t);c.translate(x,y+Math.sin(t*7)*3);c.scale(s,s*(1+.02*Math.sin(t*11)));c.drawImage(G[n+'soft'],-1056,-594);c.restore()}
function dark(k,col='#1a2436'){R(0,0,W,H,DK);rg(960,420,1250,col,.9)}
function pic(n,x,y,h,o={}){const im=G[n],w=h*im.width/im.height;c.save();c.translate(x,y);c.rotate(o.r||0);c.globalAlpha*=o.a??1;c.shadowColor='rgba(0,0,0,.9)';c.shadowBlur=46;c.shadowOffsetY=16;c.drawImage(im,-w/2,-h/2,w,h);c.shadowColor='transparent';if(o.d)R(-w/2,-h/2,w,h,`rgba(3,5,10,${o.d})`);c.restore()}
const NM=['موريس','مارثا','لويس','جيني','بيتي'];
function kids(t,y,h,o={}){for(let i=0;i<5;i++){const x=1660-i*350,a=o.at?pr(t,o.at+i*.22):1;A(a,()=>{pic('kid'+(i+1),x,y+Math.sin(t*.7+i)*3,h,{r:(rnd(i+4)-.5)*.07,d:o.off==i?.8:(o.d||0)});if(o.names)T(NM[i],x,y+h/2+58,58,{k:a})})}}
function big1(n,k,x,o={}){dark();rg(x,520,900,'#5b6b88',.5);pic(n,x,470,lerp(o.h||820,(o.h||820)*1.09,k),{r:lerp(-.025,.01,k)});}
function split(t,a,b,L,Rr,la,lb,k){for(const[im,x,tx,at,sh]of[[Rr,960,la,a,0],[L,0,lb,b,0]]){c.save();c.beginPath();c.rect(x,0,960,H);c.clip();c.translate(x+480-960,0);P(im,k,{z:[1.02,1.12]});c.restore();R(x,0,960,H,`rgba(3,5,10,${lerp(.82,.30,pr(t,at,.5))})`);const g=c.createLinearGradient(0,330,0,760);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.5,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');R(x,330,960,430,g);T(tx,x+480,540,104,{k:pr(t,at,.4),col:x?OR:CR})}R(957,0,6,H,'rgba(244,234,214,.55)')}
function trio(t,Q,k,o={}){R(0,0,W,H,DK);Q.forEach(([im,sh,lab,at],i)=>{const x=1280-i*640,q=pr(t,at,.5);c.save();c.beginPath();c.rect(x+6,0,628,H);c.clip();c.translate(x+320-960+sh,0);P(im,k,{z:[1.0,1.08]});c.restore();R(x+6,0,628,H,`rgba(4,6,11,${lerp(.9,.15,q)})`);const g=c.createLinearGradient(0,520,0,900);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.88)');R(x+6,520,628,560,g);T(lab[0],x+320,700,92,{k:q,col:OR});T(lab[1],x+320,806,58,{k:cl(q*1.5-.5),w:500})})}
function list(t,title,items,col,mark){const g=c.createLinearGradient(700,0,1920,0);g.addColorStop(0,'rgba(3,5,10,0)');g.addColorStop(.45,'rgba(3,5,10,.80)');g.addColorStop(1,'rgba(3,5,10,.90)');R(500,0,1420,H,g);T(title,1800,140,84,{al:'right',col});R(1800-430,206,430,4,'rgba(244,234,214,.8)');items.forEach(([s,n],i)=>{const k=pr(t,I(n),.4);T(s,1700,300+i*118,64,{al:'right',k});A(k,()=>{const y=300+i*118;c.save();c.lineWidth=9;c.lineCap='round';c.strokeStyle=col;c.beginPath();if(mark){c.moveTo(1748,y);c.lineTo(1764,y+17);c.lineTo(1796,y-20)}else{c.moveTo(1756,y);c.lineTo(1792,y)}c.stroke();c.restore()})})}
function time(s,u,k,o={}){P('clk'+s.replace(':',''),k,{z:[1.05,1.25],x:[-230,-260],d:.22});T(s,1470,330,230,{f:'Cairo',w:900,col:OR,k:pr(u,.1,.4)});if(o.s)T(o.s,1470,500,64,{k:pr(u,.4),w:500})}
function ball(t,t0,x0,y0,x1,y1,d=1.1){const p=(t-t0)/d;if(p<0)return;if(p<1){for(let j=9;j>=0;j--){const q=cl(p-j*.022),x=lerp(x0,x1,q),y=lerp(y0,y1,q)-330*Math.sin(Math.PI*q);rg(x,y,(60-j*4),'#ff7a1c',.9*(1-j/11),'screen')}const x=lerp(x0,x1,p),y=lerp(y0,y1,p)-330*Math.sin(Math.PI*p);rg(x,y,170,'#ff8a2a',.5,'screen');c.fillStyle='#ffe9b8';c.beginPath();c.arc(x,y,13,0,7);c.fill()}else{const q=t-t0-d;rg(x1,y1,lerp(120,430,cl(q*1.6)),'#ff7416',.95*FL(t),'screen');rg(x1,y1,120,'#ffe2a0',.8*FL(t),'screen')}}
function redact(x,y,w,h){R(x,y,w,h,'#050505')}
function paper(x,y,w,h,r,a){A(a,()=>{c.save();c.translate(x,y);c.rotate(r);c.shadowColor='rgba(0,0,0,.9)';c.shadowBlur=34;c.shadowOffsetY=12;const g=c.createLinearGradient(-w/2,-h/2,w/2,h/2);g.addColorStop(0,'#cdbf9c');g.addColorStop(1,'#9c8e6e');R(-w/2,-h/2,w,h,g);c.shadowColor='transparent';c.strokeStyle='rgba(50,36,20,.55)';c.lineWidth=3;c.strokeRect(-w/2+14,-h/2+14,w-28,h-28);T('شهادة وفاة',0,-h/2+72,46,{col:'#3a2413',sh:0});for(let i=0;i<7;i++)R(-w/2+40,-h/2+135+i*42,(w-80)*(.65+.35*rnd(i+x)),4,'rgba(50,36,20,.38)');T('1945',0,h/2-52,40,{col:'#7a1f14',f:'Cairo',sh:0});c.restore()})}
const winglow=(t,a)=>{for(const[x,y]of[[640,430],[1000,430],[1290,440]])rg(x,y,240,'#ff7a20',a*FL(t+x),'screen')};
const Z=[
[0,(t,u,k)=>{P('road',k,{z:[1.02,1.2],y:[0,40]});smoke(t,.10,'W',5);rg(1010,1040,900,'#ffdf9e',.10+.16*k,'screen');HD('ويست فيرجينيا','أمريكا',pr(t,I(1)))}],
[2,(t,u,k)=>{P('billw',k,{z:[1,1.14],x:[0,-50],y:[0,40]});smoke(t,.10,'W',5);T('أكتر من 30 سنة',520,330,104,{col:OR,k:pr(t,I(3))})},1],
[4,(t,u,k)=>{P('bill',k,{z:[1.62,1.62],x:[-420,360],y:[395,395]})},1],
[7,(t,u,k)=>{P('bill',k,{z:[1.1,1.24],y:[0,-10],d:.76*pr(t,I(8,-.2))});BIG('مصيرهم كان إيه؟',pr(t,I(8)),{size:190})},1],
[9,(t,u,k)=>{big1('kid2',k,600);BIG('اتخطفوا؟',pr(u,.1,.3),{x:1360,size:170})},1],
[10,(t,u,k)=>{big1('kid4',k,600);BIG('اتقتلوا؟',pr(u,.1,.3),{x:1360,size:170})},1],
[11,(t,u,k)=>{big1('kid5',k,600);BIG('لسه عايشين؟',pr(u,.1,.3),{x:1360,size:150,col:CR})},1],
[12,(t,u,k)=>{P('farm2',k,{z:[1.03,1.16],x:[30,-30]});HD('أبوهم وأمهم','هما اللي حطوا اللوحة',pr(u,.5))}],
[13,(t,u,k)=>{P('f1',k,{z:[1.05,1.2]});A(.5+.5*Math.sin(t*5),()=>P('f2',k,{z:[1.05,1.2]}));embers(t,40,.8);HD('كلام الحكومة','ماتوا في حريقة',pr(u,.5))}],
[14,(t,u,k)=>{P('win1',k,{z:[1.05,1.18]});T('عمرهم ما صدقوا',960,400,130,{col:OR,k:pr(t,I(14,.9))})}],
[15,(t,u,k)=>{P('fd2',k,{z:[1.04,1.2],x:[-40,40]});smoke(t,.22,'W',40);BIG('ولا هيكل',pr(t,I(17),.3),{size:210,y:400})}],
[18,(t,u,k)=>{P('hallw',k,{z:[1.25,1.05],d:.25});BIG('ورا البيبان',pr(u,.2),{size:210,y:440});R(960-260*pr(u,.5),580,520*pr(u,.5),4,CR);T('نحكي... وبعدين نفحص',960,650,64,{k:pr(u,.9),w:500})}],
[19,(t,u,k)=>{P('knobw',k,{z:[1.03,1.25],x:[0,30],y:[0,20]})}],
[20,(t,u,k)=>{P('xh',k,{z:[1.03,1.14],y:[0,-15]});glow(t,960,1000,1100,.45*pr(u,.2,1.5));snow(t,150);BIG('1945',pr(t,I(21),.3),{x:1420,y:290,size:240})}],
[22,(t,u,k)=>{dark();kids(t,400,400,{at:I(22),names:1});BIG('راحوا فين؟',pr(t,I(23),.3),{y:800,size:130})},1],
[24,(t,u,k)=>{split(t,I(25),I(26,.2),'sroad2','f3','ماتوا في النار؟','خرجوا عايشين؟',k)}],
[27,(t,u,k)=>{P('sar',k,{z:[1.03,1.13],x:[-30,30]});HD('جورج سودر','اتولد في سردينيا، إيطاليا',pr(t,I(28)))}],
[30,(t,u,k)=>{P('ell',k,{z:[1.03,1.15],x:[40,-40]});HD('13 سنة','سنه لما هاجر لأمريكا',pr(u,.6))}],
[31,(t,u,k)=>{P('coal',k,{z:[1.03,1.15],x:[-30,30]});HD('نقل الفحم','شغل جورج',pr(u,1.2))}],
[32,(t,u,k)=>{P('farm',k,{z:[1.03,1.14]});HD('بيت خشب من دورين','صورة لبيت شبهه من نفس الولاية',pr(u,.4),{size:88})}],
[33,(t,u,k)=>{P('fay',k,{z:[1.03,1.13]});HD('فايتفيل','صورة حديثة للبلد',pr(t,I(33,1.6)),{x:1500})}],
[34,(t,u,k)=>{P('bunk',k,{z:[1.03,1.14],x:[30,-30]});HD('جيني سودر','10 أطفال',pr(u,.3))}],
[37,(t,u,k)=>{P('gorge',k,{z:[1.03,1.14],x:[-30,30]});smoke(t,.12,'W',6);HD('قبل الكريسماس','بكام أسبوع',pr(u,.3))}],
[39,(t,u,k)=>{P('manhat',k,{z:[1.03,1.16]});HD('راجل غريب','بيسأل على شغل',pr(u,.4))}],
[40,(t,u,k)=>{const o={z:[1.05,1.14]};torch('fuse1',k,t,t=>[960+430*Math.sin(u*1.5-1),540+130*Math.sin(u*2.3),420],o)}],
[41,(t,u,k)=>{P('fuse3',k,{z:[1.08,1.22],d:.2});const f=rnd(Math.floor(t*14))>.72?1:0;rg(960,520,420,'#9fd0ff',.8*f,'screen');T('«هيعمل حريقة',960,330,130,{col:OR,k:pr(u,.2)});T('في يوم من الأيام»',960,500,110,{col:CR,k:pr(u,.8)})}],
[42,(t,u,k)=>{P('man2',k,{z:[1.03,1.16],x:[20,-30]});HD('راجل التأمين','جه بعده بيبيع تأمين',pr(u,.6))}],
[43,(t,u,k)=>{P('knob',k,{z:[1.05,1.2]});HD('جورج رفض','الحكاية دي على كلام العيلة',pr(u,.5))}],
[45,(t,u,k)=>{P('farmn',k,{z:[1.05,1.2]});glow(t,960,900,1300,.6*ez(u/1.6));smoke(t,.5*ez(u/2),'D',90);smoke(t,.22*ez(u/2),'O',90);T('«بيتك هيطلع دخان»',960,380,150,{col:OR,k:pr(u,.1,.3)})},1],
[46,(t,u,k)=>{P('muss',k,{z:[1.02,1.12]});HD('موسوليني','جورج كان بيكرهه',pr(t,I(46,1.4)))}],
[48,(t,u,k)=>{P('fay2',k,{z:[1.03,1.13],x:[-30,30]});HD('الجالية الإيطالية','كلام جورج زعل ناس كتير',pr(u,.5),{size:88})}],
[49,(t,u,k)=>{P('xh',k,{z:[1.16,1.03]});snow(t,170);BIG('ليلة الكريسماس',pr(u,.15),{size:160,y:230,col:CR})}],
[50,(t,u,k)=>{P('xtree',k,{z:[1.03,1.14],y:[0,20]});HD('ماريون','17 سنة، البنت الكبيرة',pr(u,.3))}],
[52,(t,u,k)=>{P('toy',k,{z:[1.03,1.18]});HD('لعب جديدة','لإخواتها الصغيرين',pr(u,.6))}],
[53,(t,u,k)=>{P('xroom',k,{z:[1.03,1.14],x:[-20,20]});HD('عايزين يسهروا','',pr(t,I(54)))}],
[55,(t,u,k)=>{P('snowq',k,{z:[1.03,1.14],x:[30,-10]});snow(t,120,.7);HD('موريس ولويس','ياكلوا الفراخ ويدخلوا البقر',pr(t,I(56)),{x:1240})}],
[58,(t,u,k)=>{P('stair',k,{z:[1.03,1.2]});HD('جيني طلعت تنام','ومعاها سيلفيا، سنتين',pr(u,.4))}],
[60,(t,u,k)=>{time('12:30',u,k,{s:'بعد نص الليل'})}],
[61,(t,u,k)=>{const r=(t-I(61))%1.0<.62&&t>I(61)?1:0;P('phone',k,{z:[1.06,1.2],x:[Math.sin(t*71)*7*r,Math.sin(t*71)*7*r],y:[Math.sin(t*83)*5*r,Math.sin(t*83)*5*r],r:Math.sin(t*59)*.004*r})}],
[62,(t,u,k)=>{P('hall',k,{z:[1.05,1.22],y:[0,30]})}],
[63,(t,u,k)=>{P('ph1',k,{z:[1.03,1.16],x:[-20,30],d:.15});HD('صوت ست','أول مرة تسمعه',pr(u,.2));wave(780,190,t,.9)}],
[66,(t,u,k)=>{P('phonec',k,{z:[1.06,1.25],d:.35});for(let i=0;i<5;i++){const x=300+i*330,q=.5+.5*Math.sin(t*(2+i*.4)+i);rg(x+60*Math.sin(t*.4+i),300+60*Math.sin(t*.6+i*2),260,'#ffb04a',.20*q,'screen')}HD('ضحك... وكاسات','في الخلفية',pr(t,I(67)));wave(780,300,t,.8,OR)}],
[68,(t,u,k)=>{P('phone',k,{z:[1.2,1.05]});HD('«النمرة غلط»','وقفلت',pr(t,I(68,.7)))}],
[69,(t,u,k)=>{trio(t,[['light',0,['النور','لسه والع'],I(70,.6)],['cur',0,['الستاير','مفتوحة'],I(71)],['knobt',0,['الباب','مش مقفول'],I(72)]],k)}],
[73,(t,u,k)=>{P('xroom',k,{z:[1.2,1.08],d:.45});HD('ماريون','نايمة على الكنبة',pr(u,.2))}],
[74,(t,u,k)=>{P('stair',k,{z:[1.2,1.32],y:[20,60]});HD('افتكرت إنهم ناموا','باقي الأطفال فوق',pr(u,.5),{size:92})}],
[75,(t,u,k)=>{P('cur',k,{z:[1.05,1.12]});const d=.42*pr(t,I(75,.35),.12)+.25*pr(t,I(75,1.2),.3)+.2*pr(t,I(75,2.2),.3);R(0,0,W,H,`rgba(3,5,12,${d})`);rg(960,400,900,'#4a669c',.35*pr(t,I(75,.5)),'screen')}],
[76,(t,u,k)=>{time('1:00',u,k)}],
[77,(t,u,k)=>{const q=t-I(77,.55),s=q>0?Math.exp(-q*5)*Math.sin(q*70):0;P('sroof',k,{z:[1.05,1.14],x:[s*16,s*16],y:[-s*20,-s*20]});snow(t,90,.8);HD('خبطة على السقف','',pr(t,I(77,.6),.25))},0,1],
[78,(t,u,k)=>{P('sroof',k,{z:[1.3,1.34],x:[-190,200],y:[60,90],r:lerp(-.02,.03,k)});snow(t,90,.8);HD('حاجة بتتدحرج','',pr(t,I(78,.5)))}],
[79,(t,u,k)=>{P('bedk',k,{z:[1.03,1.1],d:.35})}],
[80,(t,u,k)=>{time('1:30',u,k)}],
[81,(t,u,k)=>{P('bedk',k,{z:[1.06,1.16],d:.15});smoke(t,.55*ez(u/1.8),'W',80);HD('ريحة دخان','',pr(u,.5))}],
[82,(t,u,k)=>{P('hallw',k,{z:[1.04,1.2],d:.25});glow(t,960,430,900,.95);fire('f3',t,960,330,.42,.8*ez(u/1.2));smoke(t,.45,'D',110);embers(t,50);HD('أوضة المكتب','خط التليفون وصندوق الكهربا',pr(u,.6))},1],
[83,(t,u,k)=>{P('snowh',k,{z:[1.03,1.13],x:[30,-20]});glow(t,500,300,1300,.8);snow(t,120,.8);smoke(t,.2,'O',90);[['جورج وجيني',83],['ماريون وسيلفيا',83],['جون وجورج الصغير',85]].forEach((q,i)=>T(q[0],1500,230+i*120,76,{k:pr(t,I(q[1],i==1?1:.1))}));T('طلعوا بره',1500,620,120,{col:OR,k:pr(t,I(86))})},1],
[87,(t,u,k)=>{P('farmn',k,{z:[1.1,1.28],y:[60,110]});winglow(t,.75);glow(t,960,1050,1300,.6);smoke(t,.35,'D',120);embers(t,50);HD('بتنادي عليهم','الأطفال كانوا فوق',pr(u,.4))},1],
[88,(t,u,k)=>{P('farmn',k,{z:[1.45,1.6],y:[150,190],d:.2});winglow(t,.5);smoke(t,.45,'D',120);BIG('محدش رد',pr(u,.2,.3),{size:210,y:430})},1],
[89,(t,u,k)=>{P('stairw',k,{z:[1.05,1.2],d:.2});glow(t,960,900,1200,.9);fire('f3',t,960,760,.75,.75);smoke(t,.45,'D',130);embers(t,70);HD('السلم من جوه والع','',pr(u,.3),{size:92})},1],
[90,(t,u,k)=>{P('bw3',k,{z:[1.03,1.16]});glow(t,960,540,800,.55);smoke(t,.2,'O',90);flash(t,I(91,.25),.3);HD('كسر الشباك بإيده','واتعور',pr(t,I(91,.3)),{size:92})}],
[92,(t,u,k)=>{P('ladw',k,{z:[1.03,1.12],y:[-20,20]});HD('السلم الخشب','دايمًا مسنود على الحيطة',pr(u,.7))}],
[93,(t,u,k)=>{P('farmn',k,{z:[1.7,1.85],x:[330,380],y:[-160,-190]});glow(t,300,900,900,.5);snow(t,90,.7);BIG('مش في مكانه',pr(t,I(93,.4),.3),{size:190,y:430})}],
[94,(t,u,k)=>{P('truck',k,{z:[1.05,1.14],x:[-30,30]});snow(t,100,.7);HD('عربيات الفحم','يقرب واحدة من الشباك',pr(u,.4))}],
[95,(t,u,k)=>{P('truck2',k,{z:[1.35,1.5],x:[-120,-160],y:[-40,-60]});snow(t,100,.7);BIG('ولا واحدة دارت',pr(t,I(96),.3),{size:160,y:330})}],
[97,(t,u,k)=>{P('barrel',k,{z:[1.05,1.22]});snow(t,110,.7);HD('برميل المية','',pr(u,.3));BIG('متلجة',pr(t,I(98,.3),.3),{size:220,y:560,col:'#bcd8ff'})}],
[99,(t,u,k)=>{P('sroad2',k,{z:[1.03,1.16]});snow(t,220,.9,90);HD('ماريون جريت','على الجيران يكلموا المطافي',pr(u,.4))}],
[100,(t,u,k)=>{P('sb1',k,{z:[1.03,1.15],x:[-20,30],d:.1});HD('السنترال','محدش رد',pr(u,.5))}],
[101,(t,u,k)=>{P('sroad',k,{z:[1.03,1.18]});snow(t,200,.9,80);HD('واحد معدي','حاول يكلمهم من بار قريب',pr(u,.4));T('ونفس الحكاية',400,360,84,{col:OR,k:pr(t,I(102))})}],
[103,(t,u,k)=>{P('roads',k,{z:[1.03,1.2],y:[0,-20]});snow(t,200,.9,60);HD('راح له بنفسه','لحد رئيس المطافي في البلد',pr(t,I(104)))}],
[105,(t,u,k)=>{P('fayn',k,{z:[1.03,1.13]});snow(t,140,.8);HD('2.5 ميل','المسافة بين المطافي والبيت',pr(t,I(105,.9)))}],
[106,(t,u,k)=>{P('gorge',k,{z:[1.05,1.13],d:.6-.3*k});const q=ez((t-I(106,.3))/2.4);R(1560-1200*q,560,1200*q,5,OR);for(const[x,z]of[[1560,1],[360,q>.98?1:0]])A(z,()=>{c.fillStyle=CR;c.beginPath();c.arc(x,562,16,0,7);c.fill()});T('1:00 – 1:30',1560,440,96,{f:'Cairo'});T('الحريقة',1560,650,62,{w:500});T('8:00',360,440,120,{f:'Cairo',k:pr(t,I(106,2.5))});T('عربية المطافي',360,650,62,{w:500,k:pr(t,I(106,2.5))});T('حوالي 7 ساعات',960,300,130,{col:OR,k:pr(t,I(109))})}],
[110,(t,u,k)=>{P('fd2',k,{z:[1.3,1.12],x:[60,-20]});smoke(t,.3,'W',45);BIG('رماد',pr(t,I(111),.3),{size:260,y:430})}],
[112,(t,u,k)=>{const o={z:[1.05,1.14]};torch('ash1',k,t,t=>[960+520*Math.sin(u*1.1),560+140*Math.sin(u*1.9),430],o);HD('رئيس المطافي','دور في الرماد',pr(u,.3))}],
[114,(t,u,k)=>{P('ash1',k,{z:[1.25,1.4],d:.35});BIG('ولا عضمة',pr(t,I(115,-.1),.3),{size:220,y:430})}],
[116,(t,u,k)=>{P('f3',k,{z:[1.03,1.18]});embers(t,80);HD('تفسيره','النار حرقت الجثث خالص',pr(u,1.0))}],
[117,(t,u,k)=>{P('type',k,{z:[1.03,1.12],d:.55});for(let i=0;i<5;i++){const q=pr(t,I(118)+i*.26,.3);paper(1620-i*330,lerp(300,440,q),300,440,(rnd(i+2)-.5)*.12,q)}},1],
[119,(t,u,k)=>{P('typec',k,{z:[1.05,1.2],d:.4});T('«من النار',960,340,150,{col:OR,k:pr(t,I(119,.4))});T('أو من الخنقة»',960,530,130,{k:pr(t,I(119,1.1))})}],
[120,(t,u,k)=>{P('fuse3',k,{z:[1.03,1.2]});const f=rnd(Math.floor(t*14))>.75?1:0;rg(960,520,420,'#9fd0ff',.7*f,'screen');HD('التحقيق الرسمي','',pr(u,.2));stamp('ماس كهربا',t,I(122),960,560)}],
[123,(t,u,k)=>{P('mist',k,{z:[1.03,1.16],x:[-40,40]});smoke(t,.14,'W',6);HD('التفاصيل الغريبة','واحدة ورا التانية',pr(u,1.0))}],
[125,(t,u,k)=>{P('lad2',k,{z:[1.3,1.42],r:.35,d:.1});BIG('25 متر',pr(t,I(126,.7),.3),{x:1420,y:330,size:180});T('بعيد عن البيت، تحت منحدر',1420,480,58,{k:pr(t,I(127)),w:500})}],
[128,(t,u,k)=>{P('pole2',k,{z:[1.03,1.12],x:[-20,20]});const z=pr(t,I(129),.18);HD('خط التليفون',z>.5?'':'ما اتحرقش',pr(u,.8));if(z>0)BIG('اتقطع',z,{y:590,size:230})}],
[130,(t,u,k)=>{P('pole1',k,{z:[1.05,1.2],y:[-40,40]});HD('طلع على العمود','وقطع السلك من فوق',pr(t,I(131)))}],
[132,(t,u,k)=>{P('manhat',k,{z:[1.2,1.05],x:[-40,40]});HD('حرامي','كان بيسرق عدة من أرض العيلة',pr(u,.3))}],
[133,(t,u,k)=>{P('pole2',k,{z:[1.3,1.42],x:[260,300],y:[-60,-90]});HD('اعترف','«افتكرته سلك كهربا»',pr(u,.2))}],
[135,(t,u,k)=>{P('manhat',k,{z:[1.22,1.08],d:.15});HD('وأنكر','أي علاقة بالحريقة',pr(u,.2))}],
[136,(t,u,k)=>{P('fuse1',k,{z:[1.05,1.16],d:.4});BIG('؟',pr(u,.4),{size:440,y:440})}],
[137,(t,u,k)=>{P('xhc',k,{z:[1.03,1.16]});snow(t,120);HD('سؤال العيلة','',pr(u,.2),{x:1240})}],
[139,(t,u,k)=>{P('xh',k,{z:[1.05,1.15]});glow(t,960,150,1200,.75);smoke(t,.35,'D',120);snow(t,120);embers(t,40);T('النور فضل منور إزاي؟',960,250,120,{col:OR,k:pr(u,.7)})},1],
[140,(t,u,k)=>{P('sroad',k,{z:[1.05,1.24],y:[0,-30]});snow(t,200,.9,80);HD('سواق أتوبيس','كان معدي وشاف حاجة',pr(u,.4))}],
[142,(t,u,k)=>{P('farmn',k,{z:[1.03,1.1]});snow(t,130,.8);[[0,-60,900,760,250],[.55,2000,820,1130,235],[1.15,-60,980,560,275],[1.6,2000,900,960,240]].forEach(q=>ball(t,I(142)+q[0],q[1],q[2],q[3],q[4]));HD('كور نار؟','دي شهادة، من غير دليل',pr(u,1.5),{y:560,x:1840,size:80})},1],
[143,(t,u,k)=>{P('ash1',k,{z:[1.1,1.24],d:.25});const x=lerp(820,870,k),y=690,r=118;A(pr(t,I(145),.6),()=>{shadow(x+20,y+84,220,54,.95);const g=c.createRadialGradient(x-40,y-52,4,x-8,y-6,r*1.05);g.addColorStop(0,'#4d6349');g.addColorStop(.3,'#233826');g.addColorStop(.8,'#0a140c');g.addColorStop(1,'#040705');c.save();c.beginPath();c.ellipse(x,y,r*1.06,r*.94,-.2,0,7);c.clip();R(x-200,y-200,400,400,g);c.globalCompositeOperation='overlay';c.globalAlpha=.75;c.drawImage(G.ash1,700,300,300,300,x-150,y-150,300,300);c.restore();c.save();c.globalAlpha=.9;c.beginPath();c.ellipse(x+6,y+r*.98,r*1.25,r*.34,0,0,7);c.clip();P('ash1',k,{z:[1.1,1.24],d:.38});c.restore()});HD('سيلفيا لقتها','كورة خضرا غامقة، شبه الكاوتش',pr(t,I(146)))},1],
[147,(t,u,k)=>{P('gren',k,{z:[1.03,1.16]});HD('شبه قنبلة حارقة','ده رأي جورج',pr(u,.7))}],
[148,(t,u,k)=>{P('walk',k,{z:[1.03,1.15],x:[-30,30]});HD('تحري خاص','اشتغل مع العيلة',pr(u,.3))}],
[150,(t,u,k)=>{P('man2',k,{z:[1.06,1.22],x:[-30,20]});HD('راجل التأمين','اللي قال: بيتك هيطلع دخان',pr(u,.4))}],
[153,(t,u,k)=>{P('alt',k,{z:[1.03,1.13]});T('في لجنة التحقيق!',960,330,150,{col:OR,k:pr(u,.4,.3)});T('ده كلام التحري',960,480,62,{k:pr(t,I(153,1.8)),w:500})}],
[154,(t,u,k)=>{P('f2',k,{z:[1.12,1.02],x:[-40,20]});embers(t,40);HD('ست بتتفرج','على الحريقة',pr(u,.3))}],
[156,(t,u,k)=>{P('roads',k,{z:[1.05,1.3],y:[0,-40]});snow(t,180,.9,60);const s=lerp(1,.35,k),x=930,y=lerp(800,690,k);for(const q of[-1,1])rg(x+q*62*s,y,80*s,'#ff2210',.95,'screen');HD('أطفال جوه عربية','معدية وقت الحريقة',pr(u,.4))},1],
[157,(t,u,k)=>{P('roadw',k,{z:[1.03,1.16],x:[30,-30]});HD('استراحة على الطريق','فطار لأطفال شبههم',pr(u,.5),{size:92})}],
[162,(t,u,k)=>{P('roadw',k,{z:[1.3,1.4],x:[-60,-90],y:[-90,-120],d:.35});A(pr(t,I(162,1.4)),()=>{c.save();c.translate(960,430);c.rotate(-.03);c.shadowColor='#000';c.shadowBlur=40;c.fillStyle='#c9bd98';c.beginPath();c.roundRect(-380,-125,760,250,26);c.fill();c.shadowColor='transparent';c.strokeStyle='#6d1a12';c.lineWidth=9;c.beginPath();c.roundRect(-362,-107,724,214,18);c.stroke();c.direction='ltr';T('FLORIDA',0,6,132,{f:'Cairo',w:900,col:'#6d1a12',sh:0});c.restore()})},1],
[163,(t,u,k)=>{P('altn',k,{z:[1.03,1.15],x:[-30,20]});HD('تشارلستون','صاحبة فندق هناك',pr(u,.5))}],
[164,(t,u,k)=>{dark();kids(t,430,430,{off:u<.9?-1:Math.floor((u-.9)*1.7)%5});BIG('4 من 5',pr(t,I(164,1.0),.3),{y:790,size:150});},1],
[166,(t,u,k)=>{P('news',k,{z:[1.03,1.14]});HD('بعد سنتين','لما شافت صورهم في الجرايد',pr(u,.4))}],
[168,(t,u,k)=>{P('fd3',k,{z:[1.03,1.15]});BIG('1949',pr(u,.2,.3),{x:1420,y:290,size:230})}],
[169,(t,u,k)=>{P('ash1',k,{z:[1.03,1.18],x:[-40,40]});HD('د. أوسكار هانتر','بيحفر في مكان البيت',pr(u,.8))}],
[171,(t,u,k)=>{P('coin',k,{z:[1.05,1.15]});HD('عملات','',pr(u,.1))}],
[172,(t,u,k)=>{P('book2',k,{z:[1.03,1.15]});HD('قاموس أطفال','محروق نصه',pr(u,.2))}],
[173,(t,u,k)=>{P('vert',k,{z:[1.03,1.15]});HD('كام حتة عضم','صغيرين',pr(u,.2))}],
[174,(t,u,k)=>{P('smi1',k,{z:[1.03,1.15],y:[-20,20]});HD('سميثسونيان','المتحف اللي في واشنطن',pr(u,.5))}],
[176,(t,u,k)=>{P('vert',k,{z:[1.2,1.32],d:.25});BIG('4 فقرات',pr(u,.3,.3),{size:210,y:380});T('من ضهر شخص واحد',960,560,76,{k:pr(t,I(176,1.4))})}],
[177,(t,u,k)=>{P('smi2',k,{z:[1.03,1.12],d:.5});BIG('16 – 22 سنة',pr(t,I(177,.9)),{size:190,y:400});T('عمر صاحب العضم',960,580,70,{k:pr(u,.3),w:500})}],
[179,(t,u,k)=>{big1('kid1',k,560);T('موريس، أكبر واحد فيهم',1340,300,66,{k:pr(t,I(179,1.2)),w:500});BIG('14 سنة',pr(t,I(180,.4),.3),{x:1340,y:470,size:200})},1],
[181,(t,u,k)=>{P('vert',k,{z:[1.36,1.5],d:.4});BIG('مفيش أثر للنار',pr(t,I(183,-.1),.3),{size:180,y:430})}],
[184,(t,u,k)=>{P('smi2',k,{z:[1.05,1.16],x:[-30,30],d:.15});HD('الخبير','«غريب جدًا إن دي بس اللي اتلقت»',pr(u,.4))}],
[185,(t,u,k)=>{P('f5',k,{z:[1.03,1.14]});embers(t,60);HD('5 أطفال','هياكلهم المفروض كانت تفضل',pr(u,.6))}],
[188,(t,u,k)=>{P('ash1',k,{z:[1.3,1.16],x:[80,-20]});smoke(t,.12,'W',8);HD('تراب الردم','الأغلب إن الفقرات جت معاه',pr(t,I(189)))}],
[190,(t,u,k)=>{P('billw',k,{z:[1.03,1.16],x:[0,-50],y:[0,30]});smoke(t,.08,'W',5);BIG('1952',pr(u,.2,.3),{x:500,y:360,size:230})},1],
[193,(t,u,k)=>{P('bill',k,{z:[1.62,1.62],x:[360,-420],y:[395,395]})},1],
[195,(t,u,k)=>{P('bill',k,{z:[1.5,1.58],y:[-330,-360],d:.76});BIG(t<I(196,.5)?'5,000 دولار':'10,000 دولار',pr(u,.4,.3),{size:200,y:420})},1],
[197,(t,u,k)=>{P('roadw',k,{z:[1.03,1.22],y:[0,40]});HD('ورا أي خبر','من ولاية لولاية',pr(u,.4))}],
[199,(t,u,k)=>{P('mist',k,{z:[1.05,1.16],x:[40,-40]});T('إيده فاضية',960,400,150,{col:OR,k:pr(t,I(200))})}],
[201,(t,u,k)=>{P('env2',k,{z:[1.03,1.14]});HD('ظرف','في آخر الستينات',pr(t,I(202,.6)))}],
[203,(t,u,k)=>{P('env3',k,{z:[1.25,1.4],x:[60,90],y:[30,50],d:.2});HD('كنتاكي','من غير عنوان راجع',pr(u,.6))}],
[205,(t,u,k)=>{big1('young',k,600);HD('شاب','في نص العشرينات',pr(t,I(205,.6)))},1],
[206,(t,u,k)=>{dark();c.save();c.translate(960,440);c.rotate(-.03);const z=lerp(1,1.05,k);c.scale(z,z);c.shadowColor='#000';c.shadowBlur=60;const g=c.createLinearGradient(-600,-330,600,330);g.addColorStop(0,'#cbbd98');g.addColorStop(1,'#8f8161');R(-560,-330,1120,660,g);c.shadowColor='transparent';T('«لويس سودر»',0,-10,170,{col:'#2b2118',w:500,sh:0,k:pr(t,I(207,-.1),.5)});c.restore()},1],
[208,(t,u,k)=>{dark();rg(700,500,900,'#5b6b88',.5);const q=ez((t-I(210,-.2))/1.8);pic('kid3',620,470,lerp(800,850,k),{a:1-q});pic('young',620,470,lerp(800,850,k),{a:q});HD('لويس','واحد من الخمسة',pr(u,.1)*(1-pr(t,I(210,-.3),.3)));HD('لو عايش','كان هيبقى في السن ده',pr(t,I(210)))},1],
[212,(t,u,k)=>{P('walk',k,{z:[1.05,1.2],x:[20,-20]});HD('تحري خاص','راح يدور في كنتاكي',pr(u,.4))}],
[214,(t,u,k)=>{P('sroad2',k,{z:[1.05,1.25]});snow(t,220,.9,90);T('ومحدش سمع منه تاني',960,380,124,{col:OR,k:pr(t,I(215))})}],
[216,(t,u,k)=>{P('bill',k,{z:[1.12,1.2]});A(pr(u,.6,.4),()=>pic('young',1480,700,360,{r:.05}))},1],
[217,(t,u,k)=>{P('env2',k,{z:[1.3,1.42],d:.35});T('اسم المدينة',960,300,92,{k:pr(u,.3)});A(pr(u,.7,.25),()=>{redact(560,390,800,150)});T('عشان محدش يأذيه',960,660,76,{col:OR,k:pr(t,I(219,-.2))})}],
[220,(t,u,k)=>{P('cabin',k,{z:[1.05,1.2],x:[-30,20]});HD('جورج','مات 1969، وهو لسه بيدور',pr(u,.2))}],
[222,(t,u,k)=>{P('curn',k,{z:[1.03,1.14]});HD('جيني','ماتت 1989',pr(u,.3))}],
[223,(t,u,k)=>{P('bill',k,{z:[1.1,1.16]});A(ez((t-I(223,.5))/1.1),()=>P('blank',k,{z:[1.1,1.16]}))},1],
[224,(t,u,k)=>{P('xtree',k,{z:[1.2,1.32],y:[60,90],d:.2});HD('سيلفيا','أصغر واحدة نجت',pr(u,.2))}],
[226,(t,u,k)=>{P('xhn',k,{z:[1.05,1.16]});snow(t,150);HD('2021','ماتت وهي مصدقة إنهم ما ماتوش في النار',pr(u,.5),{size:130})}],
[229,(t,u,k)=>{const q=pr(t,I(230,-.1),.5);P('hall',k,{z:[1.1,1.2]});A(q,()=>P('hallw',k,{z:[1.1,1.2]}));BIG('نفحص بقى',q,{size:210,y:430})}],
[231,(t,u,k)=>{P('f2',k,{z:[1.05,1.12],x:[-300,-300]});list(t,'ثابت على الورق',L1,OR,1)}],
[233,(t,u,k)=>{P('bill',k,{z:[1.62,1.66],x:[330,280],y:[395,395],d:.1});list(t,'ثابت على الورق',L1,OR,1)},1],
[235,(t,u,k)=>{P('fayn',k,{z:[1.1,1.18],x:[-60,-90]});snow(t,130,.8);list(t,'ثابت على الورق',L1,OR,1)}],
[236,(t,u,k)=>{P('lad2',k,{z:[1.05,1.12],x:[-260,-260]});list(t,'ثابت على الورق',L1,OR,1)}],
[237,(t,u,k)=>{P('vert',k,{z:[1.05,1.14],x:[-330,-330]});list(t,'ثابت على الورق',L1,OR,1)}],
[240,(t,u,k)=>{P('env3',k,{z:[1.05,1.13],x:[-160,-190]});list(t,'كلام وشهادات',L2,AM,0)}],
[242,(t,u,k)=>{P('roads',k,{z:[1.05,1.13],x:[-60,-60]});list(t,'كلام وشهادات',L2,AM,0)}],
[243,(t,u,k)=>{P('altn',k,{z:[1.05,1.12],x:[-100,-100]});list(t,'كلام وشهادات',L2,AM,0)}],
[244,(t,u,k)=>{P('farmn',k,{z:[1.05,1.1],x:[-100,-100]});glow(t,420,300,560,.8);list(t,'كلام وشهادات',L2,AM,0)}],
[245,(t,u,k)=>{dark();pic('young',420,470,760,{r:-.02});list(t,'كلام وشهادات',L2,AM,0)},1],
[246,(t,u,k)=>{const q=ez((t-I(247,.2))/1.6);P('knob',k,{z:[1.03,1.18]});A(q,()=>P('knobw',k,{z:[1.03,1.18]}));rg(960,460,1200,'#ffcf8a',.35*q,'screen');BIG('الباب التاني',pr(t,I(247,.7)),{size:180,y:400})}],
[248,(t,u,k)=>{P('f5',k,{z:[1.14,1.03],x:[-30,30]});embers(t,60);HD('خبراء حرايق','شايفين إنهم ماتوا في الحريقة',pr(u,.4))}],
[251,(t,u,k)=>{P('bedw',k,{z:[1.05,1.18]});smoke(t,.35*ez(u/3),'W',70);glow(t,960,1100,1000,.4);HD('بيستخبوا','تحت السراير وفي الدواليب',pr(t,I(251,1.6)))}],
[252,(t,u,k)=>{P('bw4',k,{z:[1.1,1.02]});glow(t,960,560,900,.6);smoke(t,.3,'D',90)}],
[253,(t,u,k)=>{P('f1',k,{z:[1.1,1.24]});A(.5+.5*Math.sin(t*5),()=>P('f2',k,{z:[1.1,1.24]}));embers(t,50);BIG('7 ساعات نار',pr(u,.5,.3),{size:170,y:300,x:1240})}],
[254,(t,u,k)=>{const o={z:[1.05,1.14]};torch('ash1',k,t,t=>[960+520*Math.sin(u*1.2+1),600+140*Math.sin(u*2),420],o);T('التدوير: ساعتين بس',960,300,120,{col:OR,k:pr(t,I(254,1.0))})}],
[256,(t,u,k)=>{P('hollow',k,{z:[1.03,1.14]});snow(t,90,.7);HD('جورج نفسه','ردم المكان بالتراب',pr(u,.9))}],
[258,(t,u,k)=>{P('truck',k,{z:[1.05,1.12]});HD('والعربيات؟','',pr(u,.1))}],
[260,(t,u,k)=>{P('truck2',k,{z:[1.3,1.46],x:[-120,-150],y:[-40,-60]});snow(t,90,.7);HD('غرقت بنزين؟','احتمال قاله حد من العيلة',pr(u,.8))}],
[261,(t,u,k)=>{P('sb3',k,{z:[1.03,1.12]});HD('والست اللي اتصلت؟','',pr(u,.1),{size:92})}],
[262,(t,u,k)=>{P('phone',k,{z:[1.05,1.16]});HD('طلعت غلطة فعلًا','البوليس وصل لها',pr(u,.7),{size:92})}],
[263,(t,u,k)=>{P('hall',k,{z:[1.05,1.14]});BIG('السؤال',pr(u,.2),{size:200,y:420})}],
[264,(t,u,k)=>{P('fd2',k,{z:[1.1,1.22]});smoke(t,.25,'W',40);BIG('فين عضمهم؟',pr(t,I(265),.3),{size:200,y:420})}],
[266,(t,u,k)=>{dark();kids(t,410,420,{d:.25*k});BIG('مين يخطف خمسة؟',pr(t,I(267,.2)),{y:790,size:130})},1],
[268,(t,u,k)=>{P('billw',k,{z:[1.05,1.16],x:[0,-60],y:[0,30]});[['من غير فدية',268,.3],['ومحدش رجع',269,.4],['ومحدش اتصل',270,.1]].forEach((q,i)=>T(q[0],500,270+i*150,96,{col:i==2?OR:CR,k:pr(t,I(q[1],q[2]))}))},1],
[271,(t,u,k)=>{split(t,I(272,.6),I(273),'sroad2','f3','ماتوا في الحريقة','خرجوا عايشين',k);T('اكتبولي في الكومنتات',960,190,84,{k:pr(u,.1)})}],
[274,(t,u,k)=>{P('hallw',k,{z:[1.05,1.2],d:.25});BIG('ورا البيبان',pr(u,.2),{size:200,y:380});A(pr(t,I(275)),()=>{c.fillStyle='#c22f17';c.beginPath();c.roundRect(735,560,450,120,60);c.fill();T('اشتركوا',960,618,72,{col:'#fff',sh:0})});T('وفعلوا الجرس',960,760,60,{k:pr(t,I(276)),w:500})}],
[277,(t,u,k)=>{P('knob',k,{z:[1.03,1.45],x:[0,60],y:[0,60]});T('متأكدين إنه مقفول؟',960,300,120,{col:OR,k:pr(t,I(279))})}],
[280,(t,u,k)=>{P('hall',k,{z:[1.08,1.2],y:[20,40],d:.2});T('تصبحوا على خير',960,430,130,{k:pr(u,.1)*(1-pr(t,IE(280)-.05,.3))});A(pr(t,IE(280),.45),()=>R(0,0,W,H,'#000'))}],
];
const L1=[['البيت ولع',232],['الخمسة ما ظهروش تاني',233],['المطافي وصلت بعد حوالي 7 ساعات',235],['السلم اتلقى بعيد',236],['العضم مش بتاع الأطفال',238],['ومش محروق',239]];
const L2=[['تهديد راجل التأمين',241],['الأطفال اللي في العربية',242],['الفندق',243],['كور النار',244],['الصورة اللي في الظرف',245]];
const S=Z.map(([n,f,tg,hd])=>[n?I(n,-.18):0,f,tg?tag:'',hd]);
function shadow(x,y,rx,ry,a=.7){c.save();c.translate(x,y);c.scale(1,ry/rx);rg(0,0,rx,'#000',a);c.restore()}
function draw(i,t){NOW=t;const en=i+1<S.length?S[i+1][0]:END,u=t-S[i][0];used=[];c.save();S[i][1](t,u,cl(u/(en-S[i][0]+.3)));c.restore();return used.slice()}
function credit(us,lab){const s=[...new Set(us.flatMap(n=>CRD.src[n]||[]))].filter(Boolean);if(!s.length)return lab;if(s.length>2)return(lab?lab+' | ':'')+'المصادر في الوصف';return(lab||'صورة توضيحية')+' | '+s.map(x=>'\u2066'+CRD.cr[x][0]+', '+CRD.cr[x][1]+'\u2069').join(' + ')}
function frame(t){c.globalAlpha=1;c.globalCompositeOperation='source-over';let i=S.length-1;while(i>0&&S[i][0]>t)i--;const D=.3,u=t-S[i][0];R(0,0,W,H,DK);let us,gb=1;const hb=a=>a.includes('bill')&&!window.SHORTS?1:0;   // darker foot under the burned-in subtitles; the Shorts have none
 if(i>0&&u<D&&!S[i][3]){gb=hb(draw(i-1,t));const kc=c;c=OFF.getContext('2d');c.globalAlpha=1;R(0,0,W,H,DK);us=draw(i,t);c=kc;c.save();c.globalAlpha=ez(u/D);c.drawImage(OFF,0,0);c.restore();gb=lerp(gb,hb(us),ez(u/D))}else{us=draw(i,t);gb=hb(us)}
 for(let k=0;k<30;k++){const x=(rnd(k)*W+t*(6+rnd(k+3)*14)+Math.sin(t*.6+k)*24)%W,y=(rnd(k+50)*H+t*(9+rnd(k+8)*14))%H,r=1+rnd(k+4)*2.2;A(.08+.22*rnd(k+6),()=>{c.fillStyle='#ffe9c8';c.beginPath();c.arc(x,y,r,0,7);c.fill()})}
 c.drawImage(VG,0,0);A(.075,()=>{c.globalCompositeOperation='overlay';const f=Math.floor(t*25);c.globalAlpha=.24;c.drawImage(NZ[f%4],-Math.floor(rnd(f)*300),-Math.floor(rnd(f+9)*300))});
 if(gb>.003){c.save();c.globalAlpha=gb;const g=c.createLinearGradient(0,800,0,1080);g.addColorStop(0,'rgba(3,5,9,0)');g.addColorStop(.55,'rgba(3,5,9,.82)');g.addColorStop(1,'rgba(3,5,9,.92)');R(0,800,W,280,g);c.restore()}
 const out=1-pr(t,IE(280),.45);A(.75*out,()=>T(credit(us,S[i][2]),44,44,24,{al:'left',w:700,f:'Cairo'}));
 for(const[a,b,s]of SUBS)if(t>=a&&t<b){const k=cl((t-a)/.12)*cl((b-t)/.12);let L=[s],sz=54;if(s.length>44){const m=s.length/2,sp=[...s.matchAll(/ /g)].map(x=>x.index).sort((p,q)=>Math.abs(p-m)-Math.abs(q-m))[0];L=[s.slice(0,sp),s.slice(sp+1)]}L.forEach((q,j)=>{c.save();c.globalAlpha=k;c.direction='rtl';c.textAlign='center';c.textBaseline='middle';c.font=`700 ${sz}px Cairo`;c.lineJoin='round';c.strokeStyle='rgba(0,0,0,.9)';c.lineWidth=9;const y=1000-(L.length-1-j)*70;c.strokeText(q,960,y);c.fillStyle='#fff';c.fillText(q,960,y);c.restore()})}
 if(t<.5)A(1-t/.5,()=>R(0,0,W,H,'#000'))}
let VG;
async function init(){c=document.getElementById('v').getContext('2d',{alpha:false});OFF=new OffscreenCanvas(W,H);OF2=new OffscreenCanvas(W,H);
 for(const e of document.querySelectorAll('img')){await e.decode();G[e.id.slice(2)]=await createImageBitmap(e);e.remove()}
 for(const[n,col]of[['W','#9aa3b0'],['D','#07080b'],['O','#ff7a22']]){const o=new OffscreenCanvas(2000,1200),x=o.getContext('2d');x.drawImage(G.smoke,0,0);x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,2000,1200);G['smoke'+n]=o}
 if(G.f3){const o=new OffscreenCanvas(2112,1188),x=o.getContext('2d');x.drawImage(G.f3,0,0);x.globalCompositeOperation='destination-in';x.translate(1056,594);x.scale(1056,594);const g=x.createRadialGradient(0,0,.25,0,0,1);g.addColorStop(0,'#000');g.addColorStop(.55,'rgba(0,0,0,.75)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(-1,-1,2,2);G.f3soft=o}
 G.flake=new OffscreenCanvas(64,64);{const x=G.flake.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.4,'rgba(240,246,255,.7)');g.addColorStop(1,'rgba(240,246,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}
 VG=new OffscreenCanvas(W,H);let x=VG.getContext('2d'),g=x.createRadialGradient(960,520,480,960,540,1180);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.58)');x.fillStyle=g;x.fillRect(0,0,W,H);g=x.createLinearGradient(0,820,0,1080);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.6)');x.fillStyle=g;x.fillRect(0,820,W,260);
 for(let q=0;q<4;q++){const n=new OffscreenCanvas(W+300,H+300),y=n.getContext('2d'),d=y.createImageData(n.width,n.height);let s=q*7919+88172645;for(let i=0;i<d.data.length;i+=4){s^=s<<13;s^=s>>>17;s^=s<<5;const v=128+(((s>>>8)&255)+((s>>>16)&255)-255)*.42;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}y.putImageData(d,0,0);NZ.push(n)}
 await Promise.all(['700 80px Kufi','500 80px Kufi','700 80px Cairo','900 80px Cairo'].map(f=>document.fonts.load(f,'ورا A1')));await document.fonts.ready}
async function shot(t,q){frame(t);const b=await new Promise(r=>document.getElementById('v').toBlob(r,'image/jpeg',q));const a=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode.apply(null,a.subarray(i,i+32768));return btoa(s)}

// thumbnail: the lit board alone in the dark woods, five faded faces, two words
function thumb(){NOW=0;c.globalAlpha=1;P('road',.5,{z:[1.05,1.05],y:[-60,-60],d:.45});rg(960,430,1150,'#8fb4e6',.34,'screen');
 const x0=130,y0=70,w=1660,h=800;c.save();c.translate(960,470);c.rotate(-.018);c.translate(-960,-470);R(420,y0+h,34,300,'#0b0d10');R(1466,y0+h,34,300,'#0b0d10');shadow(960,y0+h+40,900,70,.7);R(x0-22,y0-22,w+44,h+44,'#0c0e12');R(x0-10,y0-10,w+20,h+20,'#2a2d31');
 c.save();c.beginPath();c.rect(x0,y0,w,h);c.clip();c.filter='saturate(.35) brightness(1.55)';c.drawImage(G.blank,330,120,1400,780,x0,y0,w,h);c.filter='none';R(x0,y0,w,h,'rgba(214,200,168,.38)');
 const pw=292,ph=380,g=(w-5*pw)/6;for(let i=0;i<5;i++){const x=x0+g+i*(pw+g),y=y0+40;R(x-8,y-8,pw+16,ph+16,'#d9cfb6');c.filter='contrast(1.2) brightness(1.55)';c.drawImage(G['kid'+(i+1)],20,20,560,729,x,y,pw,ph);c.filter='none'}
 c.save();c.globalCompositeOperation='multiply';c.globalAlpha=.22;c.drawImage(G.blank,330,120,1400,780,x0,y0,w,h);c.restore();
 const v=c.createRadialGradient(960,430,480,960,470,1150);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(2,4,9,.7)');R(x0,y0,w,h,v);c.restore();
 c.direction='rtl';c.textAlign='center';c.textBaseline='middle';c.font='700 325px Kufi';c.wordSpacing='70px';c.lineJoin='round';c.shadowColor='rgba(0,0,0,.9)';c.shadowBlur=30;c.lineWidth=34;c.strokeStyle='#120503';c.strokeText('راحوا فين؟',960,690);c.shadowBlur=0;c.fillStyle='#ff5a26';c.fillText('راحوا فين؟',960,690);c.wordSpacing='0px';c.restore();
 c.drawImage(VG,0,0);const o=new OffscreenCanvas(1280,720);o.getContext('2d').drawImage(document.getElementById('v'),0,0,1280,720);return o.convertToBlob({type:'image/jpeg',quality:.93}).then(b=>b.arrayBuffer()).then(b=>{let r='';for(const q of new Uint8Array(b))r+=String.fromCharCode(q);return btoa(r)})}
