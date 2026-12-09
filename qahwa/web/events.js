{
// Events page: the weekly league, today's cup and clubs (with club chat).
const A=window.APP,$=id=>document.getElementById(id),esc=A.esc,face=A.face,M=b=>A.meta(b);
let tab='league',clubTimer=null;
const fmt=n=>Number(n||0).toLocaleString('en');
function left(t){const s=Math.max(0,Math.floor((t-Date.now())/1000)),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);
  return d?`${d} يوم و${h} ساعة`:h?`${h} ساعة و${m} دقيقة`:`${m} دقيقة`;}
const medal=i=>['🥇','🥈','🥉'][i]||(i+1);
const row=(x,i,stat,extra='')=>`<li class="${x.me||x.mine?'me':''}"><span class="rk">${medal(i)}</span><span class="f mini-av" data-fr="${esc(x.frame||'none')}">${x.emblem?esc(x.emblem):face(x)}</span><span class="nm">${esc(x.name||'؟')}${x.level?`<small> · مستوى ${x.level}</small>`:''}</span><span class="st">${stat}</span>${extra}</li>`;
const loading=el=>{el.innerHTML='<p class="loading">بيحمّل...</p>';};
const fail=(el,e)=>{el.innerHTML=`<p class="err">${esc(e.message)}</p>`;};
function toast(t){const el=document.createElement('div');el.className='toast';el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),2600);}

async function league(el){
  const d=await M({action:'league'});
  el.innerHTML=`<div class="evhero"><div class="big">🏆</div><div><b>الدوري الأسبوعي</b><small>كل ماتش: الفوز ٣ نقط، اللعب نقطة، وكل حجر تموّته نقطة. أعلى ٣ آخر الأسبوع ياخدوا جوايز.</small></div></div>
    <div class="prizes">${d.prizes.map((p,i)=>`<span>${medal(i)} ${fmt(p)} 🪙</span>`).join('')}</div>
    <p class="hint">الأسبوع بيخلص بعد ${left(d.endsAt)}</p>
    ${d.me?`<div class="note-card">إنت رقم <b>${d.me.rank}</b> بـ <b>${d.me.points}</b> نقطة (${d.me.wins} فوز من ${d.me.games})</div>`:'<div class="note-card">العب أي ماتش النهارده وهتدخل الدوري على طول.</div>'}
    <p class="label">اللاعيبة</p>
    <ol class="lb">${d.players.length?d.players.map((x,i)=>row(x,i,`${x.points} نقطة`)).join(''):'<p class="empty">لسه محدش لعب الأسبوع ده. كن الأول!</p>'}</ol>
    <p class="label">الكلوبات</p>
    <ol class="lb">${d.clubs.length?d.clubs.map((x,i)=>row(x,i,`${x.points} نقطة`)).join(''):'<p class="empty">مفيش كلوبات لعبت الأسبوع ده.</p>'}</ol>`;}

async function cup(el){
  const d=await M({action:'cup'});
  el.innerHTML=`<div class="evhero"><div class="big">🥇</div><div><b>بطولة اليوم</b><small>ادفع ${d.fee} عملة، وأول ${d.games} ماتشات تلعبهم بعدها بيتحسبوا. الأعلى نقط آخر اليوم ياخد الجايزة.</small></div></div>
    <div class="pool"><small>الجايزة الكبيرة</small><b>${fmt(d.pool)} 🪙</b><span>${d.entrants} لاعب · بتخلص بعد ${left(d.endsAt)}</span></div>
    <div class="prizes">${d.split.map((p,i)=>`<span>${medal(i)} ${fmt(p)} 🪙</span>`).join('')}</div>
    ${d.me?`<div class="note-card">إنت رقم <b>${d.me.rank}</b> · ${d.me.points} نقطة · لعبت ${d.me.games} من ${d.games}${d.me.games<d.games?'<button class="btn" data-quick style="margin-top:10px">⚡ العب ماتش للبطولة</button>':'<br>خلصت ماتشاتك، استنى النتيجة بالليل 🤞'}</div>`
      :`<button class="btn hot" id="cupJoin" ${d.coins<d.fee?'disabled':''}>ادخل البطولة · ${d.fee} 🪙</button>`}
    <p class="label">الترتيب</p>
    <ol class="lb">${d.top.length?d.top.map((x,i)=>row(x,i,`${x.points} نقطة · ${x.games}/${d.games}`)).join(''):'<p class="empty">لسه محدش دخل. كن الأول!</p>'}</ol>`;}

async function club(el){
  const d=await M({action:'club'});
  if(!d.club)return clubList(el);
  const c=d.club;
  el.innerHTML=`<div class="evhero"><div class="big">${esc(c.emblem)}</div><div><b>${esc(c.name)}</b><small>${d.members.length} من ${d.max} عضو · ${c.points} نقطة الأسبوع ده</small></div></div>
    <p class="label">شات الكلوب</p>
    <div class="msgs clubmsgs" id="clubMsgs">${d.messages.length?d.messages.map(m=>`<div class="msg ${m.mine?'me':''}">${m.mine?'':`<b class="who">${esc(m.name)}</b>`}${esc(m.text)}<small>${new Date(m.at).toLocaleTimeString('ar-EG',{hour:'numeric',minute:'2-digit'})}</small></div>`).join(''):'<p class="empty">قول أهلاً للكلوب 👋</p>'}</div>
    <form class="chatform" id="clubForm"><input class="field" id="clubIn" maxlength="300" placeholder="اكتب للكلوب..." autocomplete="off"><button class="btn" type="submit">ابعت</button></form>
    <p class="label">الأعضاء</p>
    <ol class="lb">${d.members.map((x,i)=>row({...x,name:x.name+(x.owner?' 👑':'')},i,`${x.points} نقطة`,c.owner&&!x.me?`<button class="kick" data-kick="${esc(x.username)}">طلّعه</button>`:'')).join('')}</ol>
    <button class="btn ghost danger" id="clubLeave">اخرج من الكلوب</button>`;
  const box=$('clubMsgs');box.scrollTop=1e6;
  clearInterval(clubTimer);clubTimer=setInterval(()=>{if(tab!=='club'||$('events').classList.contains('hide')){clearInterval(clubTimer);return;}refreshClubMsgs();},5000);}
async function refreshClubMsgs(){
  try{const d=await M({action:'club'}),box=$('clubMsgs');if(!d.club||!box)return;const atEnd=box.scrollTop+box.clientHeight>=box.scrollHeight-30;
    box.innerHTML=d.messages.map(m=>`<div class="msg ${m.mine?'me':''}">${m.mine?'':`<b class="who">${esc(m.name)}</b>`}${esc(m.text)}<small>${new Date(m.at).toLocaleTimeString('ar-EG',{hour:'numeric',minute:'2-digit'})}</small></div>`).join('')||'<p class="empty">قول أهلاً للكلوب 👋</p>';
    if(atEnd)box.scrollTop=1e6;}catch{}}
let emblem='🛡️';
async function clubList(el,q=''){
  const d=await M({action:'clubs',q});
  el.innerHTML=`<div class="evhero"><div class="big">🛡️</div><div><b>الكلوبات</b><small>ادخل كلوب، اتكلم مع أعضاءه، ونقطكم بتتجمع في ترتيب الكلوبات كل أسبوع.</small></div></div>
    <form class="addf" id="clubSearch"><input class="field" id="clubQ" placeholder="دوّر على كلوب" value="${esc(q)}"><button class="btn ghost" type="submit">🔍</button></form>
    <div class="clist">${d.clubs.length?d.clubs.map(c=>`<div class="person"><span class="mini-av">${esc(c.emblem)}</span><div class="grow"><b>${esc(c.name)}</b><small>${c.members} من ${d.max} عضو</small></div><button class="btn sm" data-cjoin="${esc(c.id)}" ${c.members>=d.max?'disabled':''}>ادخل</button></div>`).join(''):'<p class="empty">مفيش كلوبات بالاسم ده.</p>'}</div>
    <p class="label">أو اعمل كلوبك (${fmt(d.fee)} 🪙)</p>
    <div class="embl" id="embl">${d.emblems.map(e=>`<button data-em="${e}" class="${e===emblem?'on':''}">${e}</button>`).join('')}</div>
    <form class="addf" id="clubNew"><input class="field" id="clubName" maxlength="20" placeholder="اسم الكلوب"><button class="btn" type="submit">اعمله</button></form>`;}

async function render(){
  const el=$('eventsBody');
  document.querySelectorAll('#evSeg [data-ev]').forEach(b=>b.classList.toggle('on',b.dataset.ev===tab));
  if(!A.acct){el.innerHTML=`<div class="empty-card"><div class="big">🔒</div><p>البطولات والكلوبات محتاجة حساب.</p><button class="btn" data-open-auth>ادخل أو اعمل حساب</button></div>`;return;}
  loading(el);
  try{await({league,cup,club})[tab](el);}catch(e){fail(el,e);}}

$('evSeg').onclick=e=>{const b=e.target.closest('[data-ev]');if(!b)return;tab=b.dataset.ev;render();};
$('eventsBody').addEventListener('click',async e=>{
  const t=e.target;
  if(t.closest('[data-quick]')){A.show('home');A.go('quick');return;}
  if(t.id==='cupJoin'){t.disabled=true;try{await M({action:'cup_join'});A.sfx.win();A.okMsg('✓ دخلت البطولة! العب ماتشاتك');A.refreshAcct();render();}catch(err){toast(err.message);t.disabled=false;}return;}
  const em=t.closest('[data-em]');if(em){emblem=em.dataset.em;document.querySelectorAll('#embl button').forEach(b=>b.classList.toggle('on',b===em));return;}
  const cj=t.closest('[data-cjoin]');if(cj){cj.disabled=true;try{await M({action:'club_join',id:cj.dataset.cjoin});A.okMsg('✓ دخلت الكلوب');render();}catch(err){toast(err.message);cj.disabled=false;}return;}
  const k=t.closest('[data-kick]');if(k){try{await M({action:'club_kick',username:k.dataset.kick});render();}catch(err){toast(err.message);}return;}
  if(t.id==='clubLeave'){if(!confirm('تخرج من الكلوب؟'))return;try{await M({action:'club_leave'});render();}catch(err){toast(err.message);}}});
$('eventsBody').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target;
  if(f.id==='clubSearch'){try{await clubList($('eventsBody'),$('clubQ').value.trim());}catch(err){toast(err.message);}}
  if(f.id==='clubNew'){const b=f.querySelector('button');b.disabled=true;
    try{await M({action:'club_create',name:$('clubName').value,emblem});A.sfx.win();A.okMsg('✓ الكلوب اتعمل');A.refreshAcct();render();}catch(err){toast(err.message);b.disabled=false;}}
  if(f.id==='clubForm'){const t=$('clubIn').value.trim();if(!t)return;$('clubIn').value='';
    try{await M({action:'club_send',text:t});refreshClubMsgs();}catch(err){toast(err.message);}}});

const prev=window.onPage;
window.onPage=id=>{prev?.(id);if(id==='events')render();};
const prevAcct=window.onAcct;
window.onAcct=()=>{prevAcct?.();if(!$('events').classList.contains('hide'))setTimeout(render,0);};
}
