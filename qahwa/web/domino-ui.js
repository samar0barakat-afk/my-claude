{
// Domino table: picked from the game picker on the home page, then its own page with the board.
const A=window.APP,D=window.DM,$=id=>document.getElementById(id),esc=A.esc,face=A.face;
const FN='https://igjqmkvhjvmbnpneuwnw.supabase.co/functions/v1/'+(window.DOMINO_FN||'domino'),KEY='sb_publishable_o8ElhqMlRUXer2Y9HToCUg_TFpf8qBl';
const LSget=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch{return d;}};
const LSset=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function api(body){
  const r=await fetch(FN,{method:'POST',headers:{'Content-Type':'application/json',apikey:KEY},body:JSON.stringify(body)});
  const d=await r.json().catch(()=>({error:'السيرفر مردّش، جرّب تاني.'}));
  if(!r.ok||d.error)throw new Error(d.error||'حصلت مشكلة.');return d;}

// ---------- home: 2 or 4 players, and the home buttons open domino tables ----------
let players=LSget('jk_dom_n',4);
const opt=document.createElement('div');opt.className='domopt modes';opt.id='domOpt';
const pick=$('gamePick');pick.parentNode.insertBefore(opt,pick.nextSibling);
function paintOpt(){const on=LSget('jk_game','jackaroo')==='domino';opt.classList.toggle('hide',!on);
  opt.innerHTML=[[4,'٤ لاعيبة','فريقين، إنت وشريكك قصاد بعض'],[2,'٢ لاعيبة','واحد قصاد واحد، وفيه سحب']].map(([n,t,d])=>`<button data-n="${n}" class="${n===players?'on':''}">${t}<small>${d}</small></button>`).join('');
  if(on)$('botsBtn').firstChild.textContent='🤖 دومينو ضد البوتات';}
opt.onclick=e=>{const b=e.target.closest('[data-n]');if(!b)return;players=+b.dataset.n;LSset('jk_dom_n',players);paintOpt();};
pick.addEventListener('click',()=>setTimeout(paintOpt,0));paintOpt();
document.addEventListener('click',e=>{
  if(LSget('jk_game','jackaroo')!=='domino')return;
  const b=e.target.closest('#quickBtn,#botsBtn,#createBtn,#joinBtn');if(!b)return;
  e.stopPropagation();e.preventDefault();start(b.id,b);},true);
function who(){const P=A.acct?.profile;if(P)return{session:A.acct.session};
  const n=$('name').value.trim();if(!n){$('homeErr').textContent='اكتب اسمك الأول.';$('name').focus();return null;}
  return{name:n,avatar:LSget('jk_profile',{}).avatar};}
async function start(id,btn){
  const w=who();if(!w)return;$('homeErr').textContent='';
  const code=$('codeIn').value.trim().toUpperCase();
  if(id==='joinBtn'&&code.length!==5){$('homeErr').textContent='الكود ٥ حروف.';return;}
  btn.disabled=true;
  try{const d=await api(id==='joinBtn'?{...w,action:'join',code}:{...w,action:id==='quickBtn'?'quick':'create',n:players,bots:id==='botsBtn'});
    await enter(d);}catch(err){$('homeErr').textContent=err.message;}
  btn.disabled=false;}

// ---------- page ----------
const sec=document.createElement('section');sec.id='domino';sec.className='hide';
sec.innerHTML=`<div class="bar"><button class="ib" id="dmLeave" aria-label="خروج">✕</button><span class="room" id="dmCode"></span><button class="ib" id="dmRules" aria-label="القوانين">؟</button></div>
<div class="dmscore" id="dmScore"></div>
<div class="dmothers" id="dmOthers"></div>
<div class="dmboard"><svg id="dmSvg" viewBox="0 0 400 280" aria-label="ترابيزة دومينو"></svg><div class="dmstock hide" id="dmStock"></div></div>
<div class="status" id="dmStatus"></div>
<div class="dmsides hide" id="dmSides"></div>
<div class="twp me" id="dmMe"></div>
<div class="dmhand" id="dmHand"></div>
<div class="twbtns"><button class="btn alt hide" id="dmBack">✋ رجّعني للعب</button></div>
<div class="twlobby hide" id="dmLobby"><div class="panel"><p class="label" id="dmLobbyTitle">كود الترابيزة</p><div class="code" id="dmLobbyCode"></div><div class="dmseats" id="dmSeats"></div><p class="label" id="dmLobbyNote"></p>
 <button class="btn" id="dmStart">▶ ابدأ (والكراسي الفاضية للبوتات)</button><button class="btn alt" id="dmShare">📨 ابعت الدعوة</button></div></div>
<div class="win hide" id="dmRound"><div class="box"><h2 id="dmRoundT"></h2><p id="dmRoundP"></p><div class="dmreveal" id="dmReveal"></div><button class="btn" id="dmRoundOk">يلا نكمّل</button></div></div>
<div class="win hide" id="dmWin"><div class="box"><h2 id="dmWinT"></h2><p id="dmWinP"></p><p class="reward hide" id="dmWinR"></p><button class="btn" id="dmAgain">ماتش جديد</button><button class="btn ghost" id="dmHome">الصفحة الرئيسية</button></div></div>`;
document.querySelector('.wrap').appendChild(sec);
const rules=document.createElement('div');rules.className='sheet-bg hide';rules.id='dmRulesSheet';
rules.innerHTML=`<div class="sheet rules" role="dialog" aria-label="قوانين الدومينو"><h3>إزاي تلعب دومينو</h3><ul>
<li>الطقم ٢٨ حتة من دبش لـ ٦‑٦. كل لاعب بياخد ٧.</li>
<li>في الـ٤ لاعيبة: إنت وشريكك اللي قصادك فريق. الورق كله بيتوزّع ومفيش سحب.</li>
<li>في الـ٢ لاعيبة: الـ١٤ الباقيين في البنك، ولو مالكش لعب بتسحب لحد ما يطلعلك.</li>
<li>أول دور بيبدأ باللي معاه أكبر دبش (٦‑٦). بعد كده اللي كسب الدور هو اللي يفتح.</li>
<li>بتحط حتة رقمها زي رقم طرف من الطرفين. لو مالكش لعب بتعدّي لوحدك.</li>
<li>اللي يخلّص حتته الأول فريقه بياخد نقط الحتت اللي فاضلة في إيد الفريق التاني.</li>
<li>لو اتقفلت ومحدش عارف يلعب، الفريق اللي نقطه أقل بياخد نقط الفريق التاني.</li>
<li>أول فريق يوصل ١٠٠ يكسب الماتش.</li></ul><button class="btn ghost" data-close>تمام</button></div>`;
document.body.appendChild(rules);
rules.addEventListener('click',e=>{if(e.target===rules||e.target.closest('[data-close]'))rules.classList.add('hide');});
$('dmRules').onclick=()=>rules.classList.remove('hide');

let me=null,room=null,view=null,hand=[],chan=null,poll=null,busy=false,anim=false,asked=0,shownWin='',seenSeq=0,queue=Promise.resolve(),choice=null,fresh=null;
function showPage(on){
  document.querySelectorAll('.wrap > section').forEach(s=>s.classList.toggle('hide',s!==sec||!on));
  $('tabbar').classList.toggle('hide',on);document.body.classList.toggle('withtabs',!on);
  if(!on)A.show('home');window.scrollTo(0,0);}
async function enter(d){
  me={code:d.code,token:d.token,seat:d.seat};LSset('jk_domino',me);room=null;view=null;hand=[];shownWin='';seenSeq=0;choice=null;
  $('dmCode').innerHTML='دومينو · <bdi>'+esc(me.code)+'</bdi>';$('dmLobbyCode').textContent=me.code;
  if(chan)A.sb.removeChannel(chan);
  chan=A.sb.channel('domino-'+me.code).on('postgres_changes',{event:'UPDATE',schema:'public',table:'domino_rooms',filter:'code=eq.'+me.code},p=>enqueue(p.new)).subscribe();
  clearInterval(poll);poll=setInterval(refresh,4000);
  showPage(true);await refresh();}
async function refresh(){if(!me)return;
  const{data,error}=await A.sb.from('domino_rooms').select('*').eq('code',me.code).maybeSingle();
  if(error)return;if(!data){exit();$('homeErr').textContent='الترابيزة اتقفلت.';return;}enqueue(data);}
const enqueue=r=>{queue=queue.then(()=>onRoom(r)).catch(e=>console.error(e));};
function exit(){LSset('jk_domino',null);me=null;room=null;view=null;if(chan)A.sb.removeChannel(chan);chan=null;clearInterval(poll);
  for(const id of['dmWin','dmRound'])$(id).classList.add('hide');showPage(false);}
const N=()=>room?.n||4,rel=s=>(s-me.seat+N())%N(),myTeam=()=>N()===4?me.seat%2:me.seat;

async function onRoom(r){
  if(!me||(room&&r.version<room.version))return;
  const newer=!room||r.version>room.version;room=r;
  if(r.status==='lobby'){view=null;render();return;}
  if(!newer&&view){render();return;}
  try{hand=(await api({action:'hand',code:me.code,token:me.token})).hand;}catch(e){if(/مش قاعد/.test(e.message)){exit();return;}}
  const S=r.state;choice=null;
  // play the events we have not seen yet, one by one
  const steps=(S.frames||[]).filter(f=>f.ev?.seq>seenSeq);
  if(view&&steps.length&&seenSeq){anim=true;
    for(const f of steps){view={...view,...f};fresh=f.ev;render();
      if(f.ev.k==='play')A.sfx.card();else if(f.ev.k==='pass'||f.ev.k==='draw')A.sfx.chat();
      if(f.ev.k==='end'&&S.result){await roundSheet(S.result);}else await sleep(f.ev.s===me.seat&&f.ev.k==='play'?250:650);}
    anim=false;}
  else if(!view&&S.result&&!S.over&&S.frames?.some(f=>f.ev?.k==='end'))roundSheet(S.result);
  if(!me)return; // left the table while the moves were playing
  const last=(S.frames||[]).reduce((m,f)=>Math.max(m,f.ev?.seq||0),0);seenSeq=Math.max(seenSeq,last,S.ev?.seq||0);
  fresh=null;const was=view&&view.cur===me.seat;view=S;render();
  if(myTurn()&&!was){A.sfx.turn();try{navigator.vibrate?.(60)}catch{}}}
const myTurn=()=>!!(view&&room&&!view.over&&!anim&&!busy&&view.cur===me.seat&&!room.seats[me.seat]?.bot);

// ---------- drawing ----------
const L=48,S=24,PIPS={0:[],1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]};
// one tile: a = value on the left/top half, b = right/bottom; vertical when v
function tileSVG(cx,cy,v,a,b,cls='',k=1){
  const w=(v?S:L)*k,h=(v?L:S)*k,x=cx-w/2,y=cy-h/2,hs=S*k,pr=.095*S*k,g=.23*S*k;
  const half=(qx,qy,n)=>PIPS[n].map(([i,j])=>`<circle cx="${qx+i*g}" cy="${qy+j*g}" r="${pr}" fill="#2a1a0e"/>`).join('');
  const c1=v?[cx,y+hs/2]:[x+hs/2,cy],c2=v?[cx,y+h-hs/2]:[x+w-hs/2,cy];
  return`<g class="${cls}"><rect x="${x+.8*k}" y="${y+1.6*k}" width="${w}" height="${h}" rx="${3.2*k}" fill="rgba(0,0,0,.45)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${3.2*k}" fill="url(#dmIvory)" stroke="#b49a6a" stroke-width="${.8*k}"/>
  ${v?`<line x1="${x+3*k}" y1="${cy}" x2="${x+w-3*k}" y2="${cy}" stroke="#8a6a3a" stroke-width="${.9*k}"/>`:`<line x1="${cx}" y1="${y+3*k}" x2="${cx}" y2="${y+h-3*k}" stroke="#8a6a3a" stroke-width="${.9*k}"/>`}
  <circle cx="${cx}" cy="${cy}" r="${1.3*k}" fill="#c9973f"/>${half(c1[0],c1[1],a)}${half(c2[0],c2[1],b)}</g>`;}
// Lay the line out as a snake: the opening tile in the middle, the right side runs right then turns down,
// the left side runs left then turns up.
function layout(line,left){
  const out=[];if(!line.length)return out;const a=Math.min(left||0,line.length-1),CX=200,CY=140,M=10;
  out[a]={cx:CX,cy:CY,v:false,p:line[a][0],q:line[a][1]};
  for(const side of[1,-1]){
    let dir=side,x=CX+side*L/2,y=CY,vy=side;  // right chain turns down, left chain turns up
    for(let i=a+side;i>=0&&i<line.length;i+=side){
      const near=side>0?line[i][0]:line[i][1],far=side>0?line[i][1]:line[i][0];
      if(x+dir*L>400-M&&dir>0||x+dir*L<M&&dir<0){
        // turn: a vertical tile hanging from the end of the row
        const cx=x+dir*S/2,cy=y+vy*(L/2-S/2);out[i]={cx,cy,v:true,p:vy>0?near:far,q:vy>0?far:near};
        y=y+vy*(L-S);dir=-dir;continue;}
      const cx=x+dir*L/2;out[i]={cx,cy:y,v:false,p:dir>0?near:far,q:dir>0?far:near};x+=dir*L;}}
  return out;}
function drawBoard(st){
  let h=`<defs><radialGradient id="dmFelt" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#2f6b46"/><stop offset=".7" stop-color="#1d4a30"/><stop offset="1" stop-color="#0f2a1b"/></radialGradient>
   <linearGradient id="dmRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8f5a32"/><stop offset=".5" stop-color="#5e3519"/><stop offset="1" stop-color="#2e180a"/></linearGradient>
   <linearGradient id="dmIvory" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf6"/><stop offset="1" stop-color="#ecdfc4"/></linearGradient></defs>
   <rect x="0" y="0" width="400" height="280" rx="18" fill="url(#dmRim)"/><rect x="7" y="7" width="386" height="266" rx="13" fill="url(#dmFelt)" stroke="#c9973f" stroke-opacity=".5"/>
   <text x="200" y="264" text-anchor="middle" font-family="Lalezar,Tajawal,sans-serif" font-size="15" fill="#f6dfb4" opacity=".28">القهوة</text>`;
  const pos=layout(st.line,st.left),newKey=fresh?.k==='play'?D.tkey(fresh.t):'';
  pos.forEach((p,i)=>{const t=st.line[i],nk=D.tkey([Math.min(t[0],t[1]),Math.max(t[0],t[1])]);h+=tileSVG(p.cx,p.cy,p.v,p.p,p.q,nk===newKey?'dmnew':'');});
  if(!st.line.length&&!st.over)h+=`<text x="200" y="146" text-anchor="middle" font-size="14" fill="#f6dfb4" opacity=".7">${st.must?`اللي معاه ${st.must.split('-').join('‑')} بيفتح`:'مستنيين أول حتة'}</text>`;
  // where the chosen tile can go
  if(choice){const e=D.ends(st.line);for(const sd of choice.sides){const i=sd==='L'?0:st.line.length-1,p=pos[i];
    h+=`<g class="dmend" data-side="${sd}"><circle cx="${p.cx}" cy="${p.cy}" r="${S}" fill="rgba(255,211,77,.22)" stroke="#ffd34d" stroke-width="2.4"/><text x="${p.cx}" y="${p.cy+5}" text-anchor="middle" font-size="14" font-weight="800" fill="#ffd34d">${sd==='L'?e[0]:e[1]}</text></g>`;}}
  $('dmSvg').innerHTML=h;}

function render(){
  if(!me||!room)return;
  const lobby=room.status==='lobby',st=view;
  $('dmLobby').classList.toggle('hide',!lobby);
  for(const id of['dmScore','dmOthers','dmStatus','dmMe','dmHand'])$(id).classList.toggle('hide',lobby);
  $('dmSvg').parentNode.classList.toggle('hide',lobby);
  if(lobby)return renderLobby();
  if(!st)return;
  const n=N(),T=myTeam();
  $('dmScore').innerHTML=n===4?`<span class="us">إحنا <b>${st.scores[T]}</b></span><span class="lim">الدور ${st.round} · لحد ${st.target}</span><span class="them">هُمّا <b>${st.scores[1-T]}</b></span>`
    :`<span class="us">إنت <b>${st.scores[T]}</b></span><span class="lim">الدور ${st.round} · لحد ${st.target}</span><span class="them">هو <b>${st.scores[1-T]}</b></span>`;
  // the other players, next one first
  let o='';for(let k=1;k<n;k++){const s=(me.seat+k)%n,p=room.seats[s]||{},turn=st.cur===s&&!st.over,mate=n===4&&k===2;
    const said=fresh&&fresh.s===s&&(fresh.k==='pass'||fresh.k==='draw')?`<span class="dmsay">${fresh.k==='pass'?'عدّى 🙅':'سحب ✋'}</span>`:'';
    o+=`<div class="dmp${turn?' turn':''}${mate?' mate':''}" data-s="${s}"><span class="mini-av" data-fr="${esc(p.frame||'none')}">${face(p)}</span><b>${esc(p.name||'')}${p.bot&&!p.away?' 🤖':''}</b>
     <small>${mate?'🤝 شريكك · ':''}${st.counts[s]} حتت${p.away?' · بوت مكانه':''}</small><i class="dmbacks">${'<span></span>'.repeat(Math.min(st.counts[s],7))}</i>${said}</div>`;}
  $('dmOthers').innerHTML=o;$('dmOthers').dataset.n=n;
  $('dmStock').classList.toggle('hide',n!==2);$('dmStock').textContent=`📦 البنك: ${st.stock}`;
  drawBoard(st);
  // me
  const mp=room.seats[me.seat]||{},mt=st.cur===me.seat&&!st.over;
  $('dmMe').innerHTML=`<span class="mini-av" data-fr="${esc(mp.frame||'none')}">${face(mp)}</span><div class="grow"><b>إنت</b><small>${hand.length} حتت · ${D.pips(hand)} نقطة في إيدك</small></div>${mt?'<span class="turnchip">دورك</span>':''}`;
  $('dmMe').classList.toggle('turn',mt);
  const mine=myTurn(),G={line:st.line,must:st.must,hands:{[me.seat]:hand}},opts=mine?D.legal(G,me.seat):[],ok=new Set(opts.map(x=>D.tkey(x.t)));
  $('dmHand').innerHTML=hand.map(t=>{const k=D.tkey(t),can=ok.has(k);
    return`<button class="dmt${can?' live':''}${mine&&!can?' dead':''}${choice&&choice.key===k?' sel':''}" data-t="${k}" ${can?'':'disabled'} aria-label="${t[0]} و ${t[1]}"><svg viewBox="0 0 24 46">${tileSVG(12,23,true,t[0],t[1],'',44/L)}</svg></button>`;}).join('');
  $('dmSides').classList.toggle('hide',!choice);
  if(choice){const e=D.ends(st.line);$('dmSides').innerHTML=choice.sides.map(sd=>`<button class="btn alt" data-side="${sd}">حطّها على الـ${sd==='L'?e[0]:e[1]} ${sd==='L'?'(الطرف ده ◀)':'(▶ الطرف ده)'}</button>`).join('')+'<button class="btn ghost" data-side="">إلغاء</button>';}
  $('dmBack').classList.toggle('hide',!mp.away);
  let txt='';
  if(st.over)txt=st.winner===T?'كسبتوا الماتش! 🏆':'خسرتوا الماتش المرة دي.';
  else if(busy)txt='بيتبعت...';
  else if(mine){const e=D.ends(st.line);
    txt=choice?'اختار الطرف اللي هتحط عليه:':st.must?`دورك: افتح بالـ${st.must.split('-').join('‑')}.`:e?`دورك: حط حتة فيها ${e[0]===e[1]?e[0]:e[0]+' أو '+e[1]}.`:'دورك: اختار حتة من اللي بتنوّر.';}
  else if(st.cur===me.seat&&mp.away)txt='بوت بيلعب مكانك.';
  else if(st.cur===me.seat)txt='دورك…';
  else txt=`مستنيين ${esc(room.seats[st.cur]?.name||'')}...`;
  $('dmStatus').innerHTML=txt;$('dmStatus').classList.toggle('me',mine);
  if(st.over&&!anim&&shownWin!==room.id+':'+room.version)showWin();}

function renderLobby(){
  const S=room.seats,n=room.n,pub=!!room.public,host=me.seat===0&&!pub;
  $('dmLobbyTitle').textContent=pub?(n===4?'⚡ دومينو أونلاين · ٤ لاعيبة':'⚡ دومينو أونلاين · ٢ لاعيبة'):'كود الترابيزة';
  $('dmLobbyCode').classList.toggle('hide',pub);$('dmShare').classList.toggle('hide',pub);$('dmStart').classList.toggle('hide',!host||n===2);
  $('dmSeats').innerHTML=S.map((s,i)=>`<div class="seat${s?'':' empty'}"><span class="f">${s?face(s):'⏳'}</span><div><b>${s?esc(s.name)+(i===me.seat?' (إنت)':''):'كرسي فاضي'}</b><small>${n===4?(i%2===me.seat%2?'فريقك':'الفريق التاني'):''}</small></div></div>`).join('');
  if(pub){const left=Math.max(0,Math.ceil((new Date(room.starts_at).getTime()-Date.now())/1000));
    $('dmLobbyNote').textContent=left?`بندوّر على لاعيبة… اللعب هيبدأ بعد ${left} ثانية والكراسي الفاضية هيقعد فيها بوتات`:'بنبدأ…';
    if(!left&&asked!==room.version){asked=room.version;setTimeout(()=>{if(me&&room?.status==='lobby')api({action:'autostart',code:me.code,token:me.token}).catch(()=>{asked=0;});},me.seat*300);}}
  else $('dmLobbyNote').textContent=n===2?'ابعت الكود لصاحبك، واللعب هيبدأ أول ما يدخل.':host?'ابعت الكود لصحابك، ولما تجهزوا دوس ابدأ.':'مستنيين صاحب الترابيزة يبدأ.';}

$('dmHand').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b||!myTurn())return;
  const key=b.dataset.t,G={line:view.line,must:view.must,hands:{[me.seat]:hand}},opts=D.legal(G,me.seat).filter(x=>D.tkey(x.t)===key);
  if(!opts.length)return;if(opts.length===1)return send(key,opts[0].side);
  choice=choice?.key===key?null:{key,sides:opts.map(x=>x.side)};render();});
$('dmSides').addEventListener('click',e=>{const b=e.target.closest('[data-side]');if(!b)return;if(!b.dataset.side||!choice){choice=null;render();return;}send(choice.key,b.dataset.side);});
$('dmSvg').addEventListener('click',e=>{const g=e.target.closest('[data-side]');if(g&&choice)send(choice.key,g.dataset.side);});
async function send(tile,side){
  // show it on the table right away, then let the server confirm
  const t=tile.split('-').map(Number);choice=null;busy=true;
  view={...view,line:D.place(view.line,t,side),left:(view.left||0)+(side==='L'&&view.line.length?1:0),must:null};hand=hand.filter(x=>D.tkey(x)!==tile);fresh={k:'play',t,s:me.seat};A.sfx.card();render();
  try{await api({action:'play',code:me.code,token:me.token,tile,side});}catch(err){$('dmStatus').textContent=err.message;view=null;}
  busy=false;fresh=null;await refresh();}

function roundSheet(r){return new Promise(res=>{
  const n=N(),T=myTeam(),names=s=>s===me.seat?'إنت':esc(room.seats[s]?.name||'');
  const won=r.win===T;
  $('dmRoundT').textContent=r.win==null?'اتقفلت… تعادل 🤝':won?(n===4?'الدور ليكم! 🎉':'الدور ليك! 🎉'):(n===4?'الدور ليهم 😅':'الدور ليه 😅');
  $('dmRoundP').innerHTML=(r.kind==='out'?`${names(r.who)} خلّص حتته.`:'اتقفلت ومحدش عارف يلعب.')+(r.win==null?' محدش أخد نقط.':` +${r.pts} نقطة`)+`<br>النتيجة: ${n===4?'إحنا':'إنت'} ${r.scores[T]} · ${n===4?'هُمّا':'هو'} ${r.scores[1-T]}`;
  $('dmReveal').innerHTML=r.hands.map((h,s)=>`<div><b>${names(s)}</b><span>${h.length?h.map(t=>`<svg viewBox="0 0 46 24">${tileSVG(23,12,false,t[0],t[1],'',44/L)}</svg>`).join(''):'خلّص ✓'}</span><small>${D.pips(h)}</small></div>`).join('');
  $('dmRound').classList.remove('hide');r.win===T?A.sfx.win():A.sfx.lose();
  const done=()=>{clearTimeout(tm);$('dmRound').classList.add('hide');$('dmRoundOk').onclick=null;res();};
  const tm=setTimeout(done,5500);$('dmRoundOk').onclick=done;});}
function showWin(){const st=view;shownWin=room.id+':'+room.version;const won=st.winner===myTeam(),rw=st.rewards?.[me.seat];
  $('dmWinT').textContent=won?'كسبتوا! 🏆':'خسرتوا 😅';if(N()===2)$('dmWinT').textContent=won?'كسبت! 🏆':'خسرت 😅';
  $('dmWinP').textContent=`النتيجة ${st.scores[myTeam()]} قصاد ${st.scores[1-myTeam()]}`;
  $('dmWinR').classList.toggle('hide',!rw);if(rw)$('dmWinR').innerHTML=`+${rw.coins} 🪙 · +${rw.xp} XP`;
  $('dmAgain').classList.toggle('hide',!!room.seats[me.seat]?.away);
  $('dmWin').classList.remove('hide');if(A.acct)A.refreshAcct();}
$('dmAgain').onclick=async()=>{try{await api({action:'rematch',code:me.code,token:me.token});$('dmWin').classList.add('hide');}catch(err){$('dmWinP').textContent=err.message;}};
$('dmHome').onclick=()=>{if(me)api({action:'leave',code:me.code,token:me.token}).catch(()=>{});exit();};
$('dmLeave').onclick=()=>{if(!confirm(room?.status==='playing'?'تخرج؟ بوت هيلعب مكانك.':'تخرج من الترابيزة؟'))return;if(me)api({action:'leave',code:me.code,token:me.token}).catch(()=>{});exit();};
$('dmBack').onclick=async()=>{try{await api({action:'back',code:me.code,token:me.token});}catch(err){$('dmStatus').textContent=err.message;}};
$('dmStart').onclick=async()=>{$('dmStart').disabled=true;try{await api({action:'start',code:me.code,token:me.token});}catch(err){$('dmLobbyNote').textContent=err.message;}$('dmStart').disabled=false;};
$('dmShare').onclick=async()=>{const text=`تعالى نلعب دومينو على القهوة ☕ كود الترابيزة: ${me.code}`;
  try{if(navigator.share)await navigator.share({title:'القهوة',text,url:location.origin+'/'});else{await navigator.clipboard.writeText(text);$('dmShare').textContent='✓ اتنسخ';}}catch{}};

// turn clock, and asking the server to let a bot play for someone who ran out of time
setInterval(()=>{if(!me||!room)return;if(room.status==='lobby'){if(room.public)renderLobby();return;}
  const st=view;if(!st||st.over||!st.deadline)return;
  const left=st.deadline-Date.now(),host=st.cur===me.seat?$('dmMe'):sec.querySelector(`.dmp[data-s="${st.cur}"]`);
  window.FEEL.clock(sec,host,st.deadline,25000,st.cur===me.seat&&!room.seats[me.seat]?.bot);
  if(left<-1500&&asked!==st.deadline){asked=st.deadline;api({action:'timeout',code:me.code,token:me.token}).catch(()=>{asked=0;});}},250);

// come back to a table after a reload
const saved=LSget('jk_domino',null);
if(saved&&!LSget('jk_session',null)&&!LSget('jk_tawla',null))setTimeout(()=>enter(saved).catch(()=>LSset('jk_domino',null)),350);
}
