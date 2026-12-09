{
// Tap a player at the table or in the lobby: add as friend, mute their chat, or report them.
const A=window.APP,$=id=>document.getElementById(id),esc=A.esc;
const REASONS=['شتيمة أو قلة أدب','غش أو تلاعب','اسم أو صورة مسيئة','سبام وإزعاج'];
const MKEY='jk_muted';
let muted=new Set();try{muted=new Set(JSON.parse(localStorage.getItem(MKEY)||'[]'));}catch{}
const keyOf=s=>s?(s.pid||('g:'+s.name)):'';
const saveMuted=()=>{try{localStorage.setItem(MKEY,JSON.stringify([...muted].slice(-200)));}catch{}};
window.isMuted=s=>!!s&&muted.has(keyOf(s));
let cur=null;

function render(){
  const room=A.room,me=A.me;if(!room||!me||cur==null)return;
  const s=room.seats[cur];if(!s){A.sheet('playerSheet',false);return;}
  const isBot=s.bot&&!s.away;
  $('pcard').innerHTML=`<span class="f" data-fr="${esc(s.frame||'none')}">${A.face(s)}</span><div><b>${esc(s.name)}</b><small>${isBot?'🤖 بوت':s.username?`<bdi dir="ltr">@${esc(s.username)}</bdi> · مستوى ${s.level||1}`:'ضيف من غير حساب'}${s.away?' · بوت بيلعب مكانه':''}</small></div>`;
  const acts=[];
  if(isBot)acts.push('<p class="note">ده بوت من شخصيات اللعبة، بيلعب ويهزّر بس 😄</p>');
  else{
    if(s.username&&A.acct&&s.username!==A.acct.profile?.username)acts.push(`<button class="btn alt" data-pa="friend">➕ ضيفه صاحب</button>`);
    acts.push(`<button class="btn ghost" data-pa="mute">${window.isMuted(s)?'🔊 رجّع الشات بتاعه':'🔇 اكتم الشات بتاعه'}</button>`);
    acts.push(`<button class="btn ghost danger" data-pa="report">🚩 بلّغ عنه</button>`);}
  $('pacts').innerHTML=acts.join('');
  $('reasonBtns').innerHTML=REASONS.map(r=>`<button class="btn ghost" data-reason="${esc(r)}">${esc(r)}</button>`).join('');
  $('reasons').classList.add('hide');$('playerErr').textContent='';}

function open(seat){
  const room=A.room,me=A.me;if(!room||!me||seat===me.seat||!room.seats[seat])return;
  cur=seat;render();A.sheet('playerSheet',true);}

document.addEventListener('click',e=>{
  const av=e.target.closest('#game .av[id^="av"]');
  if(av&&A.me){const rel=+av.id.slice(2);if(rel)open((A.me.seat+rel)%4);return;}
  const st=e.target.closest('#teams .seat[data-seat]');
  if(st)open(+st.dataset.seat);});

$('pacts').onclick=async e=>{
  const b=e.target.closest('[data-pa]');if(!b)return;
  const s=A.room?.seats[cur];if(!s)return;$('playerErr').textContent='';
  if(b.dataset.pa==='mute'){const k=keyOf(s);muted.has(k)?muted.delete(k):muted.add(k);saveMuted();A.okMsg(muted.has(k)?'🔇 اتكتم':'🔊 رجع');render();return;}
  if(b.dataset.pa==='report'){
    if(!A.acct){$('playerErr').textContent='البلاغ محتاج حساب. تقدر تكتم الشات بتاعه دلوقتي.';return;}
    if(!s.pid){$('playerErr').textContent='اللاعب ده ضيف من غير حساب، مينفعش نبلّغ عنه. اكتم الشات بتاعه بدل كده.';return;}
    $('reasons').classList.remove('hide');return;}
  if(b.dataset.pa==='friend'){b.disabled=true;
    try{const d=await A.meta({action:'friend_add',username:s.username});A.okMsg(d.accepted?'✓ بقيتوا أصحاب':'✓ طلب الصداقة اتبعت');b.textContent='✓ اتبعت';}
    catch(err){$('playerErr').textContent=err.message;b.disabled=false;}}};

$('reasonBtns').onclick=async e=>{
  const b=e.target.closest('[data-reason]');if(!b||!A.me)return;
  document.querySelectorAll('#reasonBtns button').forEach(x=>x.disabled=true);
  try{await A.meta({action:'report',code:A.me.code,seat:cur,reason:b.dataset.reason});
    const s=A.room?.seats[cur];if(s){muted.add(keyOf(s));saveMuted();}
    A.sheet('playerSheet',false);A.okMsg('✓ البلاغ وصل، وكتمنالك الشات بتاعه');}
  catch(err){$('playerErr').textContent=err.message;document.querySelectorAll('#reasonBtns button').forEach(x=>x.disabled=false);}};
}
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('/sw.js').catch(()=>{});
