{
// Backgammon table: a game picker on the home page, then its own page with the board.
const A=window.APP,T=window.TW,$=id=>document.getElementById(id),esc=A.esc,face=A.face;
const FN='https://igjqmkvhjvmbnpneuwnw.supabase.co/functions/v1/tawla',KEY='sb_publishable_o8ElhqMlRUXer2Y9HToCUg_TFpf8qBl';
const LSget=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch{return d;}};
const LSset=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
async function api(body){
  const r=await fetch(FN,{method:'POST',headers:{'Content-Type':'application/json',apikey:KEY},body:JSON.stringify(body)});
  const d=await r.json().catch(()=>({error:'السيرفر مردّش، جرّب تاني.'}));
  if(!r.ok||d.error)throw new Error(d.error||'حصلت مشكلة.');return d;}

// ---------- game picker on the home page ----------
let game=LSget('jk_game','jackaroo');
const pick=document.createElement('div');pick.className='gamepick';pick.id='gamePick';
pick.innerHTML='<button data-g="jackaroo">🎲 جاكارو</button><button data-g="tawla">🎯 طاولة</button><button data-g="domino">🔲 دومينو</button>';
const modesLabel=$('modeHome').previousElementSibling;
modesLabel.parentNode.insertBefore(pick,modesLabel);
function paintPick(){
  pick.querySelectorAll('[data-g]').forEach(b=>b.classList.toggle('on',b.dataset.g===game));
  const tw=game==='tawla',other=game!=='jackaroo';
  for(const el of[modesLabel,$('modeHome'),$('stakeWrap')])el.classList.toggle('tw-hide',other);
  $('botsBtn').firstChild.textContent=tw?'🤖 طاولة ضد البوت':game==='domino'?'🤖 دومينو ضد البوتات':'🤖 العب ضد البوتات';}
pick.onclick=e=>{const b=e.target.closest('[data-g]');if(!b)return;game=b.dataset.g;LSset('jk_game',game);paintPick();};
paintPick();
// when the picker says طاولة, the home buttons open backgammon tables instead
document.addEventListener('click',e=>{
  if(game!=='tawla')return;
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
  try{const d=await api(id==='joinBtn'?{...w,action:'join',code}:id==='quickBtn'?{...w,action:'quick'}:{...w,action:'create',bots:id==='botsBtn'});
    await enter(d);}catch(err){$('homeErr').textContent=err.message;}
  btn.disabled=false;}

// ---------- page ----------
const sec=document.createElement('section');sec.id='tawla';sec.className='hide';
sec.innerHTML=`<div class="bar"><button class="ib" id="twLeave" aria-label="خروج">✕</button><span class="room" id="twCode"></span><button class="ib" id="twRules" aria-label="القوانين">؟</button></div>
<div class="twp" id="twOpp"></div>
<div class="twboard"><svg id="twSvg" viewBox="0 0 400 330" aria-label="ترابيزة طاولة"></svg></div>
<div class="twp me" id="twMe"></div>
<div class="status" id="twStatus"></div>
<div class="twbtns"><button class="btn ghost hide" id="twUndo">↩︎ ارجع الحركة</button></div>
<div class="twlobby hide" id="twLobby"><div class="panel"><p class="label">كود الترابيزة</p><div class="code" id="twLobbyCode"></div><p class="label" id="twLobbyNote"></p><button class="btn alt" id="twShare">📨 ابعت الدعوة</button></div></div>
<div class="win hide" id="twWin"><div class="box"><h2 id="twWinT"></h2><p id="twWinP"></p><p class="reward hide" id="twWinR"></p><button class="btn" id="twAgain">ماتش جديد</button><button class="btn ghost" id="twHome">الصفحة الرئيسية</button></div></div>`;
document.querySelector('.wrap').appendChild(sec);
const rules=document.createElement('div');rules.className='sheet-bg hide';rules.id='twRulesSheet';
rules.innerHTML=`<div class="sheet rules" role="dialog" aria-label="قوانين الطاولة"><h3>إزاي تلعب طاولة</h3><ul>
<li>كل لاعب عنده ١٥ حجر. إنت بتمشي ناحية بيتك في الركن اللي تحت على اليمين، وأول واحد يطلّع حجارته الـ١٥ برة يكسب.</li>
<li>الزهر بيترمي لوحده في أول دورك. كل رقم حركة لحجر، والدوبل (زي ٤ و٤) بيتلعب ٤ مرات.</li>
<li>مينفعش تقف على خانة فيها حجرين أو أكتر للخصم. لو وقفت على حجر لوحده للخصم بتضربه ويروح البار.</li>
<li>لو عندك حجر في البار لازم تدخّله الأول في بيت الخصم.</li>
<li>لما حجارتك كلها تبقى في بيتك تبدأ تطلّعها برة بالزهر.</li>
<li>لازم تلعب كل الزهر لو تقدر، ولو تقدر تلعب رقم واحد بس يبقى الأكبر.</li>
<li>دوس على الحجر اللي عايز تحركه، والنقط الدهبي بتوريك هيروح فين.</li></ul><button class="btn ghost" data-close>تمام</button></div>`;
document.body.appendChild(rules);
rules.addEventListener('click',e=>{if(e.target===rules||e.target.closest('[data-close]'))rules.classList.add('hide');});
$('twRules').onclick=()=>rules.classList.remove('hide');

let rolled=false,me=null,room=null,chan=null,poll=null,made=[],sel=null,busy=false,asked=0,shownWin='';
function showPage(on){
  document.querySelectorAll('.wrap > section').forEach(s=>s.classList.toggle('hide',s!==sec||!on));
  $('tabbar').classList.toggle('hide',on);document.body.classList.toggle('withtabs',!on);
  if(!on)A.show('home');window.scrollTo(0,0);}
async function enter(d){
  me={code:d.code,token:d.token,seat:d.seat};LSset('jk_tawla',me);room=null;made=[];sel=null;shownWin='';
  $('twCode').innerHTML='طاولة · <bdi>'+esc(me.code)+'</bdi>';$('twLobbyCode').textContent=me.code;
  if(chan)A.sb.removeChannel(chan);
  chan=A.sb.channel('tawla-'+me.code).on('postgres_changes',{event:'UPDATE',schema:'public',table:'tawla_rooms',filter:'code=eq.'+me.code},p=>onRoom(p.new)).subscribe();
  clearInterval(poll);poll=setInterval(refresh,4000);
  showPage(true);await refresh();}
async function refresh(){if(!me)return;
  const{data,error}=await A.sb.from('tawla_rooms').select('*').eq('code',me.code).maybeSingle();
  if(error)return;if(!data){exit();$('homeErr').textContent='الترابيزة اتقفلت.';return;}onRoom(data);}
function exit(){LSset('jk_tawla',null);me=null;room=null;if(chan)A.sb.removeChannel(chan);chan=null;clearInterval(poll);$('twWin').classList.add('hide');showPage(false);}
function onRoom(r){
  if(!me||(room&&r.version<room.version))return;
  const fresh=!room||r.version>room.version;room=r;
  if(fresh){made=[];sel=null;
    const S=r.state;if(S&&!S.over&&S.cur===me.seat)A.sfx.turn();
    rolled=true;const lm=S?.log?.[S.log.length-1];
    if(lm&&lm.p!==me.seat&&lm.moves?.length)lm.moves.forEach((_,k)=>setTimeout(()=>A.sfx.step(),k*140));else if(S?.log?.length)A.sfx.card();}
  render();}

// ---------- board geometry ----------
const PW=26.5,RX0=200,LX0=10,OFFX=366;
const disp=i=>me.seat===0?i:23-i;
function ptX(d){if(d<6)return 354-(d+.5)*PW;if(d<12)return 174-((d-6)+.5)*PW;if(d<18)return 16+((d-12)+.5)*PW;return 196+((d-18)+.5)*PW;}
const bottom=d=>d<12;
function checkerXY(d,k,n){const step=Math.min(22,128/Math.max(n,1));const x=ptX(d);return bottom(d)?[x,308-k*step]:[x,22+k*step];}
const COL=[['#fff7e6','#d8c29a','#8a6a3a'],['#7a2416','#4a120a','#250704']];
function chk(x,y,p,extra=''){const c=COL[p];return`<g ${extra}><circle cx="${x}" cy="${y+1.5}" r="11.5" fill="rgba(0,0,0,.45)"/><circle cx="${x}" cy="${y}" r="11.5" fill="${c[1]}" stroke="${c[2]}" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="7.5" fill="none" stroke="${c[0]}" stroke-opacity=".55" stroke-width="1.4"/><circle cx="${x-3}" cy="${y-3.5}" r="3" fill="#fff" opacity="${p?0.18:0.5}"/></g>`;}
function die(x,y,v,used){const P={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]}[v];
  return`<g opacity="${used?.35:1}"><rect x="${x-13}" y="${y-13}" width="26" height="26" rx="6" fill="#fffaf0" stroke="#b08a50" stroke-width="1.2"/>${P.map(([a,b])=>`<circle cx="${x+a*7}" cy="${y+b*7}" r="2.6" fill="#3a2414"/>`).join('')}</g>`;}

// current board, including the moves already made this turn
function liveBoard(){const S=room.state;let b=S.b;for(const m of made)b=T.move(b,me.seat,m[0],m[1]);return b;}
function options(){const S=room.state;if(!S||S.over||S.cur!==me.seat||room.seats[me.seat]?.bot||busy)return[];
  return T.nextMoves(S.b,me.seat,S.dice,made);}

function render(){
  if(!me||!room)return;
  const S=room.state,lobby=room.status==='lobby';
  $('twLobby').classList.toggle('hide',!lobby);$('twSvg').parentNode.classList.toggle('hide',lobby);
  for(const id of['twOpp','twMe','twStatus'])$(id).classList.toggle('hide',lobby);
  if(lobby){$('twLobbyNote').textContent=room.public?'بندوّر على لاعب… لو محدش جه هتلعب ضد بوت':'ابعت الكود لصاحبك، واللعب هيبدأ أول ما يدخل.';
    if(room.public&&Date.now()>new Date(room.starts_at).getTime()&&asked!==room.version){asked=room.version;api({action:'autostart',code:me.code,token:me.token}).catch(()=>{asked=0;});}
    return;}
  const b=liveBoard(),opts=options(),srcs=new Set(opts.map(m=>m[0])),dests=sel==null?[]:opts.filter(m=>m[0]===sel);
  const opp=1-me.seat;
  const player=(p,el)=>{const s=room.seats[p]||{},turn=S.cur===p&&!S.over;
    $(el).innerHTML=`<span class="mini-av" data-fr="${esc(s.frame||'none')}">${face(s)}</span><div class="grow"><b>${esc(p===me.seat?'إنت':s.name)}${s.bot&&!s.away?' 🤖':''}</b><small>${T.pips(b,p)} خطوة فاضلة · ${b.off[p]}/15 برة${s.away?' · بوت مكانه':''}</small></div>${turn?'<span class="turnchip">دوره</span>':''}`;
    $(el).classList.toggle('turn',turn);};
  player(opp,'twOpp');player(me.seat,'twMe');
  // board
  let h=`<defs><radialGradient id="twWood" cx=".5" cy=".45" r=".8"><stop offset="0" stop-color="#8f5a32"/><stop offset=".6" stop-color="#5e3519"/><stop offset="1" stop-color="#2e180a"/></radialGradient>
    <linearGradient id="twBrass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6d58a"/><stop offset=".5" stop-color="#a8742c"/><stop offset="1" stop-color="#5a3812"/></linearGradient></defs>
    <rect x="0" y="0" width="400" height="330" rx="16" fill="url(#twBrass)"/><rect x="6" y="6" width="352" height="318" rx="10" fill="url(#twWood)"/>
    <rect x="174" y="6" width="22" height="318" fill="#2e180a" stroke="#c9973f" stroke-opacity=".5"/>
    <rect x="${OFFX-4}" y="6" width="38" height="318" rx="8" fill="#24120a" stroke="#c9973f" stroke-opacity=".5"/>`;
  for(let d=0;d<24;d++){const x=ptX(d),bt=bottom(d),y0=bt?320:10,y1=bt?185:145,col=d%2?'#e9d3a6':'#9b3b22';
    h+=`<path d="M${x-PW/2+1} ${y0} L${x} ${y1} L${x+PW/2-1} ${y0}Z" fill="${col}" opacity=".9"/>`;}
  // checkers
  for(let i=0;i<24;i++){const v=b.pts[i];if(!v)continue;const p=v>0?0:1,n=Math.abs(v),d=disp(i);
    for(let k=0;k<n;k++){const[x,y]=checkerXY(d,k,n);const top=k===n-1,can=top&&p===me.seat&&srcs.has(i);
      h+=chk(x,y,p,can?`class="twsrc${sel===i?' sel':''}" data-src="${i}"`:'');}
    if(n>5){const[x,y]=checkerXY(d,n-1,n);h+=`<text x="${x}" y="${y+4}" text-anchor="middle" font-size="11" font-weight="700" fill="${p?'#fff':'#3a2414'}">${n}</text>`;}}
  // bar: my checkers on the lower half, the opponent's on the upper half
  for(const p of[0,1]){const n=b.bar[p],mine=p===me.seat;for(let k=0;k<n;k++){const y=mine?200+k*20:130-k*20,can=mine&&k===n-1&&srcs.has(-1);
    h+=chk(185,y,p,can?`class="twsrc${sel===-1?' sel':''}" data-src="-1"`:'');}}
  // borne off
  for(const p of[0,1]){const n=b.off[p],mine=p===me.seat;for(let k=0;k<n;k++){const y=mine?314-k*8:16+k*8;h+=`<rect x="${OFFX+2}" y="${y-3}" width="26" height="6" rx="2" fill="${COL[p][1]}" stroke="${COL[p][2]}" stroke-width=".8"/>`;}}
  // the opponent's last move
  const lm=S.log?.[S.log.length-1];
  if(lm&&lm.p!==me.seat&&!made.length)for(const mv of lm.moves||[]){
    for(const [pt,on] of [[mv[0],0],[mv[1],1]]){if(pt<0)continue;const d=disp(pt),n=Math.abs(b.pts[pt]),[x,y]=checkerXY(d,Math.max(0,on?n-1:n),Math.max(n,1));
      h+=`<circle class="twlast" cx="${x}" cy="${y}" r="${on?14:9}" fill="none" stroke="#ffd34d" stroke-width="${on?2.4:1.4}" stroke-dasharray="${on?'':'3 3'}"/>`;}}
  // destinations
  for(const m of dests){if(m[1]===-1){h+=`<rect class="twdst" data-dst="-1" x="${OFFX-2}" y="${me.seat===0?190:10}" width="34" height="130" rx="8" fill="rgba(255,211,77,.25)" stroke="#ffd34d" stroke-width="2"/>`;continue;}
    const d=disp(m[1]),n=Math.max(0,b.pts[m[1]]*(me.seat?-1:1)),[x,y]=checkerXY(d,n,n+1);
    h+=`<g class="twdst" data-dst="${m[1]}"><circle cx="${x}" cy="${y}" r="13" fill="transparent"/><circle cx="${x}" cy="${y}" r="6" fill="#ffd34d" stroke="#7a4b00" stroke-width="1.2"/></g>`;}
  // dice in the middle of the player's right half
  if(S.dice&&!S.over){const dbl=S.dice[0]===S.dice[1],all=dbl?[S.dice[0],S.dice[0],S.dice[0],S.dice[0]]:S.dice.slice(),used=S.cur===me.seat?made.map(m=>m[2]):[];
    const marks=all.map(v=>{const k=used.indexOf(v);if(k>=0){used.splice(k,1);return true;}return false;});
    const cx=S.cur===me.seat?275:95;all.forEach((v,k)=>{h+=`<g class="${rolled?'twroll':''}">${die(cx+(k-(all.length-1)/2)*30,165,v,marks[k])}</g>`;});rolled=false;}
  $('twSvg').innerHTML=h;
  // status
  let st='';
  if(S.over)st=S.winner===me.seat?'كسبت! 🏆':'خسرت المرة دي.';
  else if(S.cur===me.seat&&!room.seats[me.seat]?.bot)st=opts.length?(sel==null?(liveBoard().bar[me.seat]?'دورك: لازم تدخّل الحجر المضروب الأول.':'دورك: دوس على حجر من الحجارة اللي بتلمع.'):'دوس على النقطة الدهبي.'):'بيتبعت...';
  else st=`مستنيين ${esc(room.seats[S.cur]?.name||'')}...`;
  const last=S.log?.[S.log.length-1];if(last&&!last.moves.length&&last.p!==me.seat)st=`${esc(room.seats[last.p]?.name||'')} مالوش حركة بالزهر ${last.dice.join(' و ')}. `+st;
  $('twStatus').innerHTML=st;$('twUndo').classList.toggle('hide',!made.length||S.cur!==me.seat);
  if(S.over&&shownWin!==room.id+S.log.length)showWin();}

$('twSvg').addEventListener('click',e=>{
  const s=e.target.closest('[data-src]'),d=e.target.closest('[data-dst]');
  if(d&&sel!=null){const to=+d.dataset.dst,m=options().find(x=>x[0]===sel&&x[1]===to);if(m)play(m);return;}
  if(s){const from=+s.dataset.src,opts=options().filter(m=>m[0]===from);
    const tos=[...new Set(opts.map(m=>m[1]))];
    if(tos.length===1){play(opts[0]);return;}
    sel=sel===from?null:from;render();return;}
  sel=null;render();});
async function play(m){
  made.push(m);sel=null;A.sfx.step();
  if(options().length){render();return;}
  busy=true;render();
  try{await api({action:'play',code:me.code,token:me.token,moves:made.map(x=>[x[0],x[1],x[2]])});}
  catch(err){made=[];$('twStatus').textContent=err.message;}
  busy=false;await refresh();}
$('twUndo').onclick=()=>{made=[];sel=null;render();};

// timer: if the player whose turn it is runs out of time, a bot plays for them
setInterval(()=>{const S=room?.state;if(!me||!S||S.over||!S.deadline)return;
  if(room.status!=='lobby')window.FEEL.clock(sec,$(S.cur===me.seat?'twMe':'twOpp'),S.deadline,40000,S.cur===me.seat&&!room.seats[me.seat]?.bot);
  if(Date.now()>S.deadline+1500&&asked!==S.deadline){asked=S.deadline;api({action:'timeout',code:me.code,token:me.token}).catch(()=>{asked=0;});}
  if(room.status==='lobby'&&Date.now()%1000<250)render();},250);

function showWin(){const S=room.state;shownWin=room.id+S.log.length;const won=S.winner===me.seat,rw=S.rewards?.[me.seat];
  $('twWinT').textContent=won?'كسبت! 🏆':'خسرت 😅';$('twWinP').textContent=won?'طلّعت حجارتك الـ١٥ الأول.':'الخصم سبقك المرة دي.';
  $('twWinR').classList.toggle('hide',!rw);if(rw)$('twWinR').innerHTML=`+${rw.coins} 🪙 · +${rw.xp} XP`;
  $('twWin').classList.remove('hide');won?A.sfx.win():A.sfx.lose();if(A.acct)A.refreshAcct();}
$('twAgain').onclick=async()=>{try{await api({action:'rematch',code:me.code,token:me.token});$('twWin').classList.add('hide');}catch(err){$('twWinP').textContent=err.message;}};
$('twHome').onclick=()=>{if(me)api({action:'leave',code:me.code,token:me.token}).catch(()=>{});exit();};
$('twLeave').onclick=()=>{if(!confirm(room?.status==='playing'?'تخرج؟ بوت هيلعب مكانك.':'تخرج من الترابيزة؟'))return;if(me)api({action:'leave',code:me.code,token:me.token}).catch(()=>{});exit();};
$('twShare').onclick=async()=>{const text=`تعالى نلعب طاولة على القهوة ☕ كود الترابيزة: ${me.code}`;
  try{if(navigator.share)await navigator.share({title:'القهوة',text,url:location.origin+'/'});else{await navigator.clipboard.writeText(text);$('twShare').textContent='✓ اتنسخ';}}catch{}};

// come back to a table after a reload
const saved=LSget('jk_tawla',null);
if(saved&&!LSget('jk_session',null))setTimeout(()=>enter(saved).catch(()=>LSset('jk_tawla',null)),300);
}
