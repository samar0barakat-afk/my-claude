{
// Pages around the game: missions, shop, friends (with private chat and invites) and the profile.
const A=window.APP,$=id=>document.getElementById(id),esc=A.esc,face=A.face;
const META='https://igjqmkvhjvmbnpneuwnw.supabase.co/functions/v1/meta',KEY='sb_publishable_o8ElhqMlRUXer2Y9HToCUg_TFpf8qBl';
async function M(body){
  const r=await fetch(META,{method:'POST',headers:{'Content-Type':'application/json',apikey:KEY},body:JSON.stringify({...body,session:A.acct?.session})});
  const d=await r.json().catch(()=>({error:'السيرفر مردّش، جرّب تاني.'}));
  if(!r.ok||d.error)throw new Error(d.error||'حصلت مشكلة.');
  return d;}
A.meta=M;
const needLogin=(el,what)=>{el.innerHTML=`<div class="empty-card"><div class="big">🔒</div><p>${what} محتاجة حساب.</p><button class="btn" data-open-auth>ادخل أو اعمل حساب</button></div>`;};
const fmtTime=t=>{const d=new Date(t);return d.toLocaleTimeString('ar-EG',{hour:'numeric',minute:'2-digit'});};

// ---------- badges, invites and heartbeat ----------
let lastPing=null;
async function ping(){
  if(!A.acct){badges(null);return;}
  try{const d=await M({action:'ping'});lastPing=d;badges(d);
    const p=A.acct.profile;if(p&&(p.coins!==d.coins||p.level!==d.level)){p.coins=d.coins;p.level=d.level;A.renderHome();}}
  catch(e){if(/تسجّل/.test(e.message))A.setAcct(null);}}
function badges(d){
  if(d?.prizes?.length){const t=d.prizes.reduce((a,x)=>a+x.reward,0);A.sfx.win();A.okMsg(`🏆 جايزة ${d.prizes.map(x=>x.kind==='week'?'الدوري':'البطولة').join(' و')}: +${t} 🪙`);d.prizes=[];A.refreshAcct();}
  const set=(id,n)=>{$(id).textContent=n;$(id).classList.toggle('hide',!n);};
  set('bdgMissions',d?.missions||0);set('bdgFriends',(d?.requests||0)+(d?.unread||0));
  const inv=(d?.invites||[]).filter(i=>!dismissed.has(i.id));
  const ban=d?.bannedUntil?`<div class="invite banned"><span>⛔</span><span>حسابك موقوف لحد <b>${esc(new Date(d.bannedUntil).toLocaleString('ar-EG',{weekday:'long',hour:'numeric',minute:'2-digit'}))}</b> بسبب بلاغات من لاعيبة تانيين. تقدر تلعب ضد البوتات لحد ما الإيقاف يخلص.</span></div>`:'';
  $('inviteBox').innerHTML=ban+inv.map(i=>`<div class="invite"><span class="mini-av">${face(i.from)}</span><span><b>${esc(i.from?.name)}</b> بيعزمك على أوضة <bdi>${esc(i.code)}</bdi></span><button class="btn" data-join="${esc(i.code)}" data-inv="${i.id}">ادخل</button><button class="x" data-dismiss="${i.id}" aria-label="تجاهل">✕</button></div>`).join('');}
const dismissed=new Set();
$('inviteBox').onclick=e=>{const j=e.target.closest('[data-join]'),x=e.target.closest('[data-dismiss]');
  if(x){dismissed.add(+x.dataset.dismiss);badges(lastPing);}
  if(j){dismissed.add(+j.dataset.inv);badges(lastPing);A.join(j.dataset.join);}};
setInterval(()=>{if(!document.hidden)ping();},20000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)ping();});

// ---------- missions ----------
async function missions(){
  const el=$('missionsBody');if(!A.acct)return needLogin(el,'المهام والمستويات');
  el.innerHTML='<p class="loading">بيحمّل...</p>';
  try{const d=await M({action:'missions'}),p=A.acct.profile,pct=Math.round(100*(d.xp-d.from)/(d.to-d.from));
    el.innerHTML=`<div class="lvlcard"><div class="lvl">${d.level}</div><div class="grow"><b>مستوى ${d.level}</b><div class="pbar"><i style="width:${pct}%"></i></div><small>${d.xp-d.from} من ${d.to-d.from} XP للمستوى ${d.level+1} · كل مستوى جديد عليه هدية عملات</small></div></div>
      ${p?.dailyReady?'<button class="btn gift" id="dailyBtn">🎁 هدية النهارده: +200 عملة</button>':'<div class="note-card">🎁 هدية النهارده اتاخدت. تعالى بكرة!</div>'}
      <p class="label">مهام النهارده</p>
      <div class="mlist">${d.missions.map(m=>{const done=m.progress>=m.target;return`<div class="mission ${m.claimed?'claimed':done?'ready':''}">
        <span class="mi">${m.icon}</span><div class="grow"><b>${esc(m.title)}</b><div class="pbar"><i style="width:${100*m.progress/m.target}%"></i></div><small>${m.progress} من ${m.target}</small></div>
        ${m.claimed?'<span class="got">✓ خدتها</span>':`<button class="btn sm" data-claim="${m.key}" ${done?'':'disabled'}>🪙 ${m.reward}</button>`}</div>`;}).join('')}</div>
      <p class="hint">المهام بتتجدد كل يوم الساعة ١٢ بالليل.</p>`;}
  catch(e){el.innerHTML=`<p class="err">${esc(e.message)}</p>`;}}
$('missionsBody').onclick=async e=>{const b=e.target.closest('[data-claim]');if(!b)return;b.disabled=true;
  try{const d=await M({action:'claim',key:b.dataset.claim});A.sfx.win();A.okMsg(`+${d.reward} 🪙`);await A.refreshAcct();missions();ping();}catch(err){alertMsg(err.message);b.disabled=false;}};
function alertMsg(t){const el=document.createElement('div');el.className='toast';el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),2600);}

// ---------- shop ----------
let shopData=null;
async function shop(){
  const el=$('shopBody');if(!A.acct)return needLogin(el,'المتجر');
  el.innerHTML='<p class="loading">بيحمّل...</p>';
  try{shopData=await M({action:'shop'});renderShop();}catch(e){el.innerHTML=`<p class="err">${esc(e.message)}</p>`;}}
function renderShop(){
  const d=shopData,p=A.acct.profile,el=$('shopBody');
  const card=it=>{const own=d.owned.includes(it.id),on=d.equipped[it.kind]===it.id.split(':')[1];
    const prev=it.kind==='theme'?`<span class="swatch" style="--sw:${it.color}"><i></i></span>`:`<span class="mini-av big" data-fr="${it.id.split(':')[1]}">${face(p)}</span>`;
    return`<div class="item ${on?'on':''}">${prev}<b>${esc(it.name)}</b>${on?'<span class="got">✓ مستخدم</span>':own?`<button class="btn ghost sm" data-equip="${it.id}">استخدمه</button>`:`<button class="btn sm" data-buy="${it.id}" ${d.coins<it.price?'disabled':''}>🪙 ${it.price}</button>`}</div>`;};
  el.innerHTML=`<div class="coinbar">رصيدك <b>🪙 ${d.coins.toLocaleString('en')}</b></div>
    <p class="label">ألوان الترابيزة</p><div class="grid">${d.items.filter(i=>i.kind==='theme').map(card).join('')}</div>
    <p class="label">إطار صورتك (بيظهر لكل اللاعيبة)</p><div class="grid">${d.items.filter(i=>i.kind==='frame').map(card).join('')}</div>
    <p class="hint">اكسب عملات من الماتشات والمهام والهدية اليومية.</p>`;}
$('shopBody').onclick=async e=>{const b=e.target.closest('[data-buy],[data-equip]');if(!b)return;b.disabled=true;
  try{const d=await M(b.dataset.buy?{action:'buy',item:b.dataset.buy}:{action:'equip',item:b.dataset.equip});
    if(b.dataset.buy)A.sfx.win();await A.refreshAcct();shopData=await M({action:'shop'});renderShop();}
  catch(err){alertMsg(err.message);b.disabled=false;}};

// ---------- friends ----------
let fr=null;
async function friends(){
  const el=$('friendsBody');if(!A.acct)return needLogin(el,'الأصحاب والشات');
  try{fr=await M({action:'friends'});renderFriends();}catch(e){el.innerHTML=`<p class="err">${esc(e.message)}</p>`;}}
const person=(f,btns)=>`<div class="person"><span class="mini-av" data-fr="${esc(f.frame)}">${face(f)}${f.online?'<i class="dot"></i>':''}</span><div class="grow"><b>${esc(f.name)}</b><small><bdi dir="ltr">@${esc(f.username)}</bdi> · مستوى ${f.level}${f.online?' · <span class="on">أونلاين</span>':''}</small></div>${btns}</div>`;
function renderFriends(){
  const el=$('friendsBody'),me=A.acct.profile;
  el.innerHTML=`<form class="addf" id="addForm"><input class="field" id="addIn" dir="ltr" placeholder="اسم المستخدم بتاع صاحبك" autocomplete="off"><button class="btn" type="submit">➕ ضيف</button></form>
    <p class="hint">اسمك اللي صحابك يضيفوك بيه: <b dir="ltr">@${esc(me.username)}</b></p>
    ${fr.incoming.length?`<p class="label">طلبات صداقة</p>${fr.incoming.map(f=>person(f,`<button class="btn sm" data-accept="${esc(f.username)}">قبول</button><button class="x" data-remove="${esc(f.username)}" aria-label="رفض">✕</button>`)).join('')}`:''}
    <p class="label">صحابك (${fr.friends.length})</p>
    ${fr.friends.length?fr.friends.map(f=>person(f,`<button class="btn ghost sm" data-chat="${esc(f.username)}">💬${f.unread?`<i class="bdg in">${f.unread}</i>`:''}</button>`)).join(''):'<div class="empty-card"><div class="big">👋</div><p>لسه مفيش أصحاب. ضيف صاحبك باسم المستخدم بتاعه.</p></div>'}
    ${fr.outgoing.length?`<p class="label">مستنيين موافقتهم</p>${fr.outgoing.map(f=>person(f,`<button class="x" data-remove="${esc(f.username)}" aria-label="إلغاء">✕</button>`)).join('')}`:''}`;}
$('friendsBody').addEventListener('submit',async e=>{e.preventDefault();const v=$('addIn').value.trim();if(!v)return;
  try{const d=await M({action:'friend_add',username:v});alertMsg(d.accepted?'✓ بقيتوا أصحاب':'✓ الطلب اتبعت');friends();}catch(err){alertMsg(err.message);}});
$('friendsBody').addEventListener('click',async e=>{const b=e.target.closest('[data-accept],[data-remove],[data-chat]');if(!b)return;
  if(b.dataset.chat)return openDM(b.dataset.chat);
  if(b.dataset.remove&&!confirm('متأكد؟'))return;
  try{await M(b.dataset.accept?{action:'friend_accept',username:b.dataset.accept}:{action:'friend_remove',username:b.dataset.remove});friends();ping();}catch(err){alertMsg(err.message);}});

// ---------- private chat ----------
let dmWith=null,dmTimer=null;
async function openDM(u){dmWith=u;$('dmMsgs').innerHTML='<p class="loading">بيحمّل...</p>';A.sheet('dmSheet',true);await loadDM(true);
  clearInterval(dmTimer);dmTimer=setInterval(()=>{if($('dmSheet').classList.contains('hide')){clearInterval(dmTimer);dmWith=null;friends();ping();}else loadDM();},4000);}
window.reloadDM=()=>{if(dmWith)loadDM(true);};
async function loadDM(first){
  try{const d=await M({action:'dm_list',username:dmWith}),f=d.friend,box=$('dmMsgs'),atEnd=box.scrollTop+box.clientHeight>=box.scrollHeight-30;
    $('dmHead').innerHTML=`<span class="mini-av" data-fr="${esc(f.frame)}">${face(f)}${f.online?'<i class="dot"></i>':''}</span><div><b>${esc(f.name)}</b><small>${f.online?'أونلاين':'مش أونلاين'}</small></div>`;
    box.innerHTML=d.messages.length?d.messages.map(m=>`<div class="msg ${m.mine?'me':''}">${esc(m.text)}<small>${fmtTime(m.at)}</small></div>`).join(''):'<p class="empty">ابدأ الكلام 👋</p>';
    if(first||atEnd)box.scrollTop=1e6;}
  catch(e){$('dmMsgs').innerHTML=`<p class="err">${esc(e.message)}</p>`;}}
$('dmForm').onsubmit=async e=>{e.preventDefault();const t=$('dmIn').value.trim();if(!t||!dmWith)return;$('dmIn').value='';
  try{await M({action:'dm_send',username:dmWith,text:t});await loadDM(true);}catch(err){alertMsg(err.message);$('dmIn').value=t;}};

// ---------- invite friends from the lobby ----------
$('inviteFriendsBtn').onclick=async()=>{$('inviteList').innerHTML='<p class="loading">بيحمّل...</p>';A.sheet('inviteSheet',true);
  try{const d=await M({action:'friends'});
    $('inviteList').innerHTML=d.friends.length?d.friends.map(f=>person(f,`<button class="btn sm" data-invite="${esc(f.username)}">ادعي</button>`)).join(''):'<p class="empty">ضيف أصحاب الأول من صفحة الأصحاب.</p>';}
  catch(e){$('inviteList').innerHTML=`<p class="err">${esc(e.message)}</p>`;}};
$('inviteList').onclick=async e=>{const b=e.target.closest('[data-invite]');if(!b)return;b.disabled=true;
  try{await M({action:'invite',username:b.dataset.invite,code:A.me.code});b.textContent='✓ اتبعتت';}catch(err){alertMsg(err.message);b.disabled=false;}};

// ---------- profile ----------
function profilePage(){
  const el=$('profileBody'),p=A.acct?.profile;
  if(!p){el.innerHTML='<p class="hint">ادخل بحسابك عشان صورتك وعملاتك ومستواك يتحفظوا على أي موبايل.</p>';return;}
  const rate=p.games?Math.round(100*p.wins/p.games):0;
  el.innerHTML=`<div class="stats">
    <div><b>${p.level||1}</b><small>المستوى</small></div><div><b>${p.games}</b><small>ماتشات</small></div>
    <div><b>${p.wins}</b><small>فوز</small></div><div><b>${rate}%</b><small>نسبة الفوز</small></div>
    <div><b>${p.kills||0}</b><small>حجارة موّتها</small></div><div><b>${p.coins.toLocaleString('en')}</b><small>عملة</small></div></div>
    <button class="btn ghost" id="lbBtn2">🏆 ترتيب اللاعيبة</button>`;}
$('profileBody').onclick=e=>{if(e.target.closest('#lbBtn2'))$('lbBtn').click();};

// ---------- routing hooks ----------
window.onPage=id=>{if(id==='missions')missions();if(id==='shop')shop();if(id==='friends')friends();if(id==='profile')profilePage();if(id==='home')ping();};
window.onAcct=()=>{setTimeout(()=>{ping();const cur=['missions','shop','friends','profile'].find(x=>!$(x).classList.contains('hide'));if(cur)window.onPage(cur);},0);};
ping();
}
