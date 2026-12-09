{
// The social side of the cafe: profiles, stories (checked by a moderator first), photos / videos / voice notes
// in private chat, and voice calls between friends. Everything goes through the "social" function.
const A=window.APP,$=id=>document.getElementById(id),esc=A.esc,face=A.face;
const FN='https://igjqmkvhjvmbnpneuwnw.supabase.co/functions/v1/social',KEY='sb_publishable_o8ElhqMlRUXer2Y9HToCUg_TFpf8qBl';
const MARK='⁣m|';
async function S(body){
  const r=await fetch(FN,{method:'POST',headers:{'Content-Type':'application/json',apikey:KEY},body:JSON.stringify({...body,session:A.acct?.session})});
  const d=await r.json().catch(()=>({error:'السيرفر مردّش، جرّب تاني.'}));
  if(!r.ok||d.error)throw new Error(d.error||'حصلت مشكلة.');return d;}
const toast=t=>{const el=document.createElement('div');el.className='toast';el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),2800);};
const ago=t=>{const m=Math.max(1,Math.round((Date.now()-new Date(t))/60000));return m<60?`من ${m} دقيقة`:`من ${Math.round(m/60)} ساعة`;};
const LSget=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch{return d;}};
const LSset=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
let mine=null,seen=new Set(LSget('jk_seen',[]));

// ---------- uploads ----------
// Photos are shrunk to 1280px JPEG; videos and voice notes go as they are (25MB max).
// Some phones hand over photos with no type, or in HEIC; decode with createImageBitmap first, then <img>.
const typeOf=f=>f.type||({jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',heic:'image/heic',heif:'image/heif',mp4:'video/mp4',mov:'video/quicktime',webm:'video/webm',m4v:'video/mp4','3gp':'video/mp4'}[(f.name.split('.').pop()||'').toLowerCase()]||'');
async function decode(file){
  if(window.createImageBitmap){try{return await createImageBitmap(file);}catch{}}
  const url=URL.createObjectURL(file);
  try{return await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('decode'));i.src=url;});}finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}}
async function shrink(file){
  let img;try{img=await decode(file);}
  catch{throw new Error(/heic|heif/i.test(typeOf(file))?'الصورة دي بصيغة HEIC والموبايل ده مش بيفتحها. خدي لها سكرين شوت وابعتيه، أو من إعدادات الكاميرا اختاري «الأكثر توافقًا».':'مقدرناش نفتح الصورة دي، جرّب صورة تانية.');}
  const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height,k=Math.min(1,1280/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close?.();
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));if(!blob)throw new Error('مقدرناش نجهّز الصورة، جرّب صورة تانية.');return blob;}
const vidLen=file=>new Promise(res=>{const v=document.createElement('video');v.preload='metadata';v.onloadedmetadata=()=>{URL.revokeObjectURL(v.src);res(v.duration||0);};v.onerror=()=>res(0);v.src=URL.createObjectURL(file);});
async function prepare(file,maxSec){
  const type=typeOf(file);
  if(type.startsWith('image/'))return{blob:await shrink(file),mime:'image/jpeg',dur:0};
  if(type.startsWith('video/')){const d=await vidLen(file);if(d>maxSec+0.5)throw new Error(`الفيديو لازم يبقى ${maxSec} ثانية أو أقل.`);
    if(file.size>25e6)throw new Error('الفيديو كبير أوي (أقصى حاجة ٢٥ ميجا).');return{blob:file,mime:type==='video/quicktime'?'video/quicktime':type.includes('webm')?'video/webm':'video/mp4',dur:d};}
  if(!type){try{return{blob:await shrink(file),mime:'image/jpeg',dur:0};}catch{}}
  throw new Error('اختار صورة أو فيديو.');}
async function upload(purpose,blob,mime){
  const u=await S({action:'upload',purpose,mime});
  const{error}=await A.sb.storage.from('media').uploadToSignedUrl(u.path,u.token,blob,{contentType:mime});
  if(error)throw new Error('الرفع ماتمّش، جرّب تاني.');return u;}

// ---------- stories bar (friends page) and viewer ----------
const bar=document.createElement('div');bar.className='storybar hide';bar.id='storyBar';$('friendsBody').before(bar);
let groups=[];
async function loadStories(){
  if(!A.acct){bar.classList.add('hide');return;}
  try{groups=(await S({action:'stories'})).groups;}catch{groups=[];}
  bar.classList.remove('hide');
  bar.innerHTML=`<button class="sbub add" id="storyAdd"><span class="ring"><span class="mini-av">${face(A.acct.profile)}</span><i>+</i></span><small>قصتك</small></button>`+
    groups.filter(g=>!g.self||g.stories.length).map((g,i)=>{const unseen=g.stories.some(s=>!seen.has(s.id));
      return`<button class="sbub" data-g="${i}"><span class="ring ${unseen?'new':''}"><span class="mini-av">${face(g)}</span></span><small>${g.self?'إنت':esc(g.name)}</small></button>`;}).join('');}
bar.onclick=e=>{if(e.target.closest('#storyAdd'))return pickStory();const b=e.target.closest('[data-g]');if(b)openViewer(groups,+b.dataset.g);};

const view=document.createElement('div');view.className='sview hide';view.id='storyView';
view.innerHTML=`<div class="sbars" id="svBars"></div><div class="shead"><span class="mini-av" id="svAv"></span><div><b id="svName"></b><small id="svTime"></small></div><button class="x" id="svClose" aria-label="قفل">✕</button></div>
<div class="smedia" id="svMedia"></div><div class="scap" id="svCap"></div><div class="sfoot" id="svFoot"></div>`;
document.body.appendChild(view);
let vg=null,gi=0,si=0,vt=null;
function openViewer(list,g,start){vg=list;gi=g;si=start??Math.max(0,list[g].stories.findIndex(s=>!seen.has(s.id)));view.classList.remove('hide');showStory();}
function closeViewer(){clearTimeout(vt);view.classList.add('hide');$('svMedia').innerHTML='';loadStories();}
function showStory(){
  clearTimeout(vt);const g=vg[gi],s=g.stories[si];if(!s){closeViewer();return;}
  seen.add(s.id);LSset('jk_seen',[...seen].slice(-500));if(!g.self)S({action:'story_seen',id:s.id}).catch(()=>{});
  $('svAv').innerHTML=face(g);$('svName').textContent=g.self?'إنت':g.name;$('svTime').textContent=ago(s.at);
  $('svBars').innerHTML=g.stories.map((x,k)=>`<i class="${k<si?'done':k===si?'on':''}"><u></u></i>`).join('');
  $('svCap').textContent=s.caption||'';$('svCap').classList.toggle('hide',!s.caption);
  $('svFoot').innerHTML=g.self?`<span>👁 ${s.views}</span><button class="btn ghost sm" id="svDel">🗑 امسحها</button>`:'';
  const m=$('svMedia');
  if(s.kind==='video'){m.innerHTML=`<video src="${esc(s.url)}" autoplay playsinline></video>`;const v=m.firstChild;
    v.onended=next;v.onloadedmetadata=()=>anim(v.duration*1000);v.onerror=()=>vt=setTimeout(next,1500);}
  else{m.innerHTML=`<img src="${esc(s.url)}" alt="">`;anim(5000);vt=setTimeout(next,5000);}}
function anim(ms){const u=$('svBars').querySelector('.on u');if(u){u.style.transition='none';u.style.width='0';requestAnimationFrame(()=>{u.style.transition=`width ${ms}ms linear`;u.style.width='100%';});}}
function next(){const g=vg[gi];if(si<g.stories.length-1){si++;showStory();}else if(gi<vg.length-1){gi++;si=0;showStory();}else closeViewer();}
function prev(){if(si>0){si--;showStory();}else if(gi>0){gi--;si=0;showStory();}}
view.addEventListener('click',async e=>{
  if(e.target.closest('#svClose'))return closeViewer();
  if(e.target.closest('#svDel')){const s=vg[gi].stories[si];if(!confirm('تمسح الستوري دي؟'))return;try{await S({action:'story_del',id:s.id});vg[gi].stories.splice(si,1);si=Math.max(0,si-1);showStory();}catch(err){toast(err.message);}return;}
  if(e.target.closest('.sfoot,.shead'))return;
  // right-to-left: tapping the left side goes forward
  e.clientX<window.innerWidth/2?next():prev();});

// ---------- adding a story ----------
const fileIn=document.createElement('input');fileIn.type='file';fileIn.accept='image/*,video/*';fileIn.hidden=true;document.body.appendChild(fileIn);
const ss=document.createElement('div');ss.className='sheet-bg hide';ss.id='storySheet';
ss.innerHTML=`<div class="sheet" role="dialog" aria-label="ستوري جديدة"><h3>ستوري جديدة</h3><div class="spreview" id="spPrev"></div>
<input class="field" id="spCap" maxlength="120" placeholder="اكتب كلمة على الستوري (اختياري)"><p class="note">الستوري بتتراجع من المشرفين الأول، ولما تتقبل بتفضل ظاهرة ٢٤ ساعة.</p>
<button class="btn" id="spSend">ابعتها للمراجعة</button><button class="btn ghost" data-close>إلغاء</button><div class="err" id="spErr"></div></div>`;
document.body.appendChild(ss);
ss.addEventListener('click',e=>{if(e.target===ss||e.target.closest('[data-close]'))ss.classList.add('hide');});
let pending=null;
function pickStory(){if(!A.acct){A.openAuth('login');return;}fileIn.value='';fileIn.onchange=async()=>{const f=fileIn.files[0];if(!f)return;
  try{pending=await prepare(f,30);}catch(err){toast(err.message);return;}
  const u=URL.createObjectURL(pending.blob);$('spPrev').innerHTML=pending.mime.startsWith('video')?`<video src="${u}" controls playsinline></video>`:`<img src="${u}" alt="">`;
  $('spCap').value='';$('spErr').textContent='';ss.classList.remove('hide');};fileIn.click();}
$('spSend').onclick=async()=>{if(!pending)return;const b=$('spSend');b.disabled=true;b.textContent='بيترفع...';
  try{const u=await upload('story',pending.blob,pending.mime);await S({action:'story_add',path:u.path,caption:$('spCap').value});
    ss.classList.add('hide');toast('✓ الستوري اتبعتت للمراجعة');mySocial();}
  catch(err){$('spErr').textContent=err.message;}b.disabled=false;b.textContent='ابعتها للمراجعة';};

// ---------- my profile: bio, privacy, my stories, moderation ----------
const box=document.createElement('div');box.id='socialBox';$('profileBody').after(box);
async function mySocial(){
  if(!A.acct){box.innerHTML='';return;}
  try{mine=await S({action:'me'});const st=(await S({action:'story_mine'})).stories;
    const lab={pending:'⏳ بتتراجع',approved:'✓ ظاهرة',rejected:'✕ اترفضت'};
    box.innerHTML=`<div class="panel soc"><p class="label" style="margin-top:0">نبذة عنك</p><textarea class="field" id="bioIn" maxlength="150" rows="2" placeholder="اكتب حاجة عن نفسك">${esc(mine.bio)}</textarea>
      <p class="label">مين يشوف البروفايل والستوري بتوعك؟</p><div class="seg" id="privSeg"><button data-pv="friends" class="${mine.privacy==='friends'?'on':''}">صحابي بس</button><button data-pv="public" class="${mine.privacy==='public'?'on':''}">كل اللاعيبة</button></div>
      <button class="btn alt" id="bioSave" style="margin-top:8px">حفظ</button></div>
      <div class="panel soc"><p class="label" style="margin-top:0">الستوري بتاعتي</p><button class="btn" id="storyNew">📸 ستوري جديدة</button>
      <div class="mystories">${st.map(s=>`<div class="mys"><span class="th">${s.kind==='video'?`<video src="${esc(s.url)}" muted playsinline></video>`:`<img src="${esc(s.url)}" alt="">`}</span><small class="st ${s.status}">${lab[s.status]}</small>${s.status==='approved'?`<small>👁 ${s.views}</small>`:''}<button class="x" data-sdel="${s.id}" aria-label="امسح">✕</button></div>`).join('')||'<p class="hint">مفيش ستوري لسه.</p>'}</div></div>
      ${mine.role!=='user'?`<button class="btn hot" id="modOpen">🛡️ مراجعة الستوري${mine.pending?` (${mine.pending})`:''}</button>`:''}`;}
  catch(e){box.innerHTML=`<p class="err">${esc(e.message)}</p>`;}}
box.addEventListener('click',async e=>{
  const pv=e.target.closest('[data-pv]');if(pv){box.querySelectorAll('[data-pv]').forEach(b=>b.classList.toggle('on',b===pv));return;}
  if(e.target.closest('#bioSave')){const priv=box.querySelector('[data-pv].on')?.dataset.pv;try{await S({action:'profile_set',bio:$('bioIn').value,privacy:priv});toast('✓ اتحفظ');}catch(err){toast(err.message);}return;}
  if(e.target.closest('#storyNew'))return pickStory();
  if(e.target.closest('#modOpen'))return openMod();
  const d=e.target.closest('[data-sdel]');if(d&&confirm('تمسح الستوري دي؟')){try{await S({action:'story_del',id:+d.dataset.sdel});mySocial();}catch(err){toast(err.message);}}});

const mod=document.createElement('div');mod.className='sheet-bg hide';mod.id='modSheet';
mod.innerHTML=`<div class="sheet modsheet" role="dialog" aria-label="مراجعة الستوري"><h3>🛡️ مراجعة الستوري</h3><div id="modList"></div><div id="modAdmin"></div><button class="btn ghost" data-close>قفل</button></div>`;
document.body.appendChild(mod);
mod.addEventListener('click',e=>{if(e.target===mod||e.target.closest('[data-close]'))mod.classList.add('hide');});
async function openMod(){mod.classList.remove('hide');$('modList').innerHTML='<p class="loading">بيحمّل...</p>';
  try{const d=await S({action:'mod_queue'});
    $('modList').innerHTML=d.queue.length?d.queue.map(s=>`<div class="mq"><div class="mqm">${s.kind==='video'?`<video src="${esc(s.url)}" controls playsinline></video>`:`<img src="${esc(s.url)}" alt="">`}</div>
      <div class="mqi"><b>${esc(s.by?.name||'')}</b> <bdi dir="ltr">@${esc(s.by?.username||'')}</bdi><small>${ago(s.at)}</small>${s.caption?`<p>${esc(s.caption)}</p>`:''}
      <div class="row"><button class="btn" data-ok="${s.id}">✓ قبول</button><button class="btn ghost danger" data-no="${s.id}">✕ رفض</button></div></div></div>`).join(''):'<p class="hint">مفيش ستوري مستنية مراجعة 🎉</p>';
    $('modAdmin').innerHTML=d.role==='admin'?`<p class="label">المشرفين</p>${d.mods.map(m=>`<div class="person"><span class="mini-av">${face(m)}</span><div class="grow"><b>${esc(m.name)}</b><small><bdi dir="ltr">@${esc(m.username)}</bdi> · ${m.role==='admin'?'أدمن':'مشرف'}</small></div>${m.role==='mod'?`<button class="x" data-unmod="${esc(m.username)}" aria-label="شيل">✕</button>`:''}</div>`).join('')}
      <form class="addf" id="modAdd"><input class="field" id="modIn" dir="ltr" placeholder="اسم المستخدم" autocomplete="off"><button class="btn" type="submit">➕ مشرف</button></form>`:'';}
  catch(e){$('modList').innerHTML=`<p class="err">${esc(e.message)}</p>`;}}
mod.addEventListener('click',async e=>{const ok=e.target.closest('[data-ok]'),no=e.target.closest('[data-no]'),un=e.target.closest('[data-unmod]');
  try{if(ok||no){(ok||no).closest('.mq').style.opacity=.4;await S({action:'mod_review',id:+(ok||no).dataset[ok?'ok':'no'],ok:!!ok});openMod();mySocial();}
    if(un){await S({action:'mod_set',username:un.dataset.unmod,on:false});openMod();}}catch(err){toast(err.message);openMod();}});
mod.addEventListener('submit',async e=>{e.preventDefault();const v=$('modIn').value.trim();if(!v)return;try{await S({action:'mod_set',username:v,on:true});toast('✓ بقى مشرف');openMod();}catch(err){toast(err.message);}});

// ---------- someone's profile ----------
const us=document.createElement('div');us.className='sheet-bg hide';us.id='userSheet';
us.innerHTML=`<div class="sheet usheet" role="dialog" aria-label="البروفايل"><div id="usBody"></div><button class="btn ghost" data-close>رجوع</button></div>`;
document.body.appendChild(us);
us.addEventListener('click',e=>{if(e.target===us||e.target.closest('[data-close]'))us.classList.add('hide');});
let usData=null;
async function openUser(u){us.classList.remove('hide');$('usBody').innerHTML='<p class="loading">بيحمّل...</p>';
  try{const p=usData=await S({action:'profile_get',username:u});
    $('usBody').innerHTML=`<div class="uhead"><span class="bigav" data-fr="${esc(p.frame)}">${face(p)}</span><div><b>${esc(p.name)}</b><small><bdi dir="ltr">@${esc(p.username)}</bdi> · مستوى ${p.level}${p.online?' · <span class="on">أونلاين</span>':''}</small><small>🏆 ${p.wins} فوز من ${p.games}</small></div></div>
      ${p.open?(p.bio?`<p class="bio">${esc(p.bio)}</p>`:''):'<p class="hint">🔒 البروفايل ده للأصحاب بس.</p>'}
      ${p.stories.length?`<p class="label">الستوري</p><div class="ustories">${p.stories.map((s,i)=>`<button class="th" data-us="${i}">${s.kind==='video'?`<video src="${esc(s.url)}" muted playsinline></video>`:`<img src="${esc(s.url)}" alt="">`}</button>`).join('')}</div>`:''}
      ${p.friend&&!p.self?`<div class="row"><button class="btn alt" data-call="${esc(p.username)}">📞 اتصل</button><button class="btn ghost" data-msg="${esc(p.username)}">💬 رسالة</button></div>`:''}`;}
  catch(e){$('usBody').innerHTML=`<p class="err">${esc(e.message)}</p>`;}}
$('usBody').addEventListener('click',e=>{const s=e.target.closest('[data-us]');if(s)return openViewer([usData],0,+s.dataset.us);
  const c=e.target.closest('[data-call]');if(c){us.classList.add('hide');return startCall(c.dataset.call);}
  const m=e.target.closest('[data-msg]');if(m){us.classList.add('hide');A.show('friends');const t=setInterval(()=>{const b=document.querySelector(`#friendsBody [data-chat="${CSS.escape(m.dataset.msg)}"]`);if(b){clearInterval(t);b.click();}},200);setTimeout(()=>clearInterval(t),5000);}});
// tap a friend's picture or name to open the profile
$('friendsBody').addEventListener('click',e=>{if(e.target.closest('button'))return;const p=e.target.closest('.person');if(!p)return;const u=p.querySelector('bdi')?.textContent.replace('@','');if(u)openUser(u);});

// ---------- private chat: photos, videos, voice notes, call button ----------
let dmUser=null;
document.addEventListener('click',e=>{const b=e.target.closest('[data-chat]');if(b)dmUser=b.dataset.chat;},true);
const tools=document.createElement('div');tools.className='dmtools';tools.innerHTML=`<button class="ib" id="dmCall" aria-label="اتصل">📞</button><button class="ib" id="dmProf" aria-label="البروفايل">👤</button>`;
$('dmHead').after(tools);
$('dmCall').onclick=()=>dmUser&&startCall(dmUser);$('dmProf').onclick=()=>dmUser&&openUser(dmUser);
const form=$('dmForm');
form.insertAdjacentHTML('afterbegin',`<button type="button" class="ib" id="dmAttach" aria-label="صورة أو فيديو">📎</button><button type="button" class="ib" id="dmMic" aria-label="فويس">🎤</button>`);
form.insertAdjacentHTML('afterend',`<div class="recbar hide" id="recBar"><span class="dotrec"></span><b id="recT">0:00</b><span class="grow">بيسجّل…</span><button class="btn ghost sm" id="recNo">إلغاء</button><button class="btn sm" id="recGo">ابعت</button></div>`);
const mediaIn=document.createElement('input');mediaIn.type='file';mediaIn.accept='image/*,video/*';mediaIn.hidden=true;document.body.appendChild(mediaIn);
$('dmAttach').onclick=()=>{mediaIn.value='';mediaIn.click();};
mediaIn.onchange=async()=>{const f=mediaIn.files[0];if(!f||!dmUser)return;
  const box=$('dmMsgs'),ph=document.createElement('div');ph.className='msg me media sending';ph.innerHTML='<span class="spin"></span> بيترفع...';
  box.querySelector('.empty')?.remove();box.appendChild(ph);box.scrollTop=1e6;
  try{const p=await prepare(f,60);const u=await upload('dm',p.blob,p.mime);await S({action:'dm_media',username:dmUser,path:u.path,kind:u.kind,dur:p.dur});ph.remove();window.reloadDM?.();}
  catch(err){ph.remove();toast(err?.message||'حصلت مشكلة في الرفع، جرّب تاني.');}};
let rec=null,recChunks=[],recStart=0,recTimer=null,recSend=false;
$('dmMic').onclick=async()=>{
  if(!window.MediaRecorder){toast('الموبايل ده مش بيدعم تسجيل الفويس من المتصفح.');return;}
  try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});
    const type=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg'].find(t=>MediaRecorder.isTypeSupported(t))||'';
    rec=new MediaRecorder(stream,type?{mimeType:type}:{});recChunks=[];recSend=false;
    rec.ondataavailable=e=>{if(e.data.size)recChunks.push(e.data);};
    rec.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());clearInterval(recTimer);$('recBar').classList.add('hide');form.classList.remove('hide');
      if(!recSend||!dmUser)return;const mime=(rec.mimeType||'audio/webm').split(';')[0],dur=(Date.now()-recStart)/1000;
      try{const u=await upload('dm',new Blob(recChunks,{type:mime}),mime);await S({action:'dm_media',username:dmUser,path:u.path,kind:'voice',dur});window.reloadDM?.();}catch(err){toast(err?.message||'حصلت مشكلة في الرفع، جرّب تاني.');}};
    rec.start();recStart=Date.now();form.classList.add('hide');$('recBar').classList.remove('hide');
    recTimer=setInterval(()=>{const s=Math.floor((Date.now()-recStart)/1000);$('recT').textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;if(s>=60){recSend=true;rec.stop();}},250);}
  catch{toast('محتاجين إذن المايك عشان نسجّل.');}};
$('recNo').onclick=()=>{recSend=false;rec?.stop();};$('recGo').onclick=()=>{recSend=true;rec?.stop();};
// turn media messages into players and pictures
const fmt=s=>`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}`;
function mediaHTML(kind,u,dur){
  if(kind==='image')return`<a href="${esc(u)}" target="_blank" rel="noopener"><img class="dmimg" src="${esc(u)}" alt="صورة" loading="lazy"></a>`;
  if(kind==='video')return`<video class="dmvid" src="${esc(u)}" controls playsinline preload="metadata"></video>`;
  return`<div class="voice"><button class="vplay" data-src="${esc(u)}" aria-label="شغّل">▶</button><span class="vbar"><u></u></span><small>${fmt(+dur||0)}</small></div>`;}
new MutationObserver(()=>{for(const m of $('dmMsgs').querySelectorAll('.msg:not(.mx)')){m.classList.add('mx');const t=m.firstChild;
  if(t&&t.nodeType===3&&t.textContent.startsWith(MARK)){const[kind,u,dur]=t.textContent.slice(MARK.length).split('|');const span=document.createElement('span');span.innerHTML=mediaHTML(kind,u,dur);t.replaceWith(span);m.classList.add('media');}}})
  .observe($('dmMsgs'),{childList:true});
let audio=null,playing=null;
$('dmMsgs').addEventListener('click',e=>{const b=e.target.closest('.vplay');if(!b)return;
  if(playing===b){audio.pause();b.textContent='▶';playing=null;return;}
  if(audio){audio.pause();if(playing)playing.textContent='▶';}
  audio=new Audio(b.dataset.src);playing=b;b.textContent='⏸';const bar=b.parentNode.querySelector('u');
  audio.ontimeupdate=()=>{if(audio.duration)bar.style.width=(100*audio.currentTime/audio.duration)+'%';};
  audio.onended=()=>{b.textContent='▶';bar.style.width='0';playing=null;};audio.play().catch(()=>{});});

// ---------- voice calls between friends (WebRTC, signalling over each player's private inbox channel) ----------
const ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']}]};
const cs=document.createElement('div');cs.className='callbox hide';cs.id='callBox';
cs.innerHTML=`<span class="bigav" id="cbAv"></span><b id="cbName"></b><small id="cbState"></small><div class="row" id="cbBtns"></div>`;
document.body.appendChild(cs);
let inbox=null,call=null,ringT=null;
const remote=new Audio();remote.autoplay=true;
async function joinInbox(){
  if(!A.acct){if(inbox){A.sb.removeChannel(inbox);inbox=null;}return;}
  try{mine=mine||await S({action:'me'});}catch{return;}
  if(inbox&&inbox._key===mine.inbox)return;
  if(inbox)A.sb.removeChannel(inbox);
  inbox=A.sb.channel('inbox-'+mine.inbox).on('broadcast',{event:'call'},({payload})=>onSignal(payload)).subscribe();inbox._key=mine.inbox;}
function peerChannel(key){return new Promise(res=>{const ch=A.sb.channel('inbox-'+key);ch.subscribe(st=>{if(st==='SUBSCRIBED')res(ch);});});}
const send=(p)=>call?.ch?.send({type:'broadcast',event:'call',payload:{...p,id:call.id}});
function ui(state,btns){cs.classList.remove('hide');$('cbAv').innerHTML=face(call.peer);$('cbName').textContent=call.peer.name;$('cbState').textContent=state;
  $('cbBtns').innerHTML=btns.map(([id,t,c])=>`<button class="btn ${c||''}" data-cb="${id}">${t}</button>`).join('');}
function ring(on){clearInterval(ringT);if(on){A.sfx.turn();ringT=setInterval(()=>{A.sfx.turn();try{navigator.vibrate?.(300)}catch{}},1800);}}
async function makePC(){
  call.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
  const pc=new RTCPeerConnection(ICE);call.pc=pc;
  call.stream.getTracks().forEach(t=>pc.addTrack(t,call.stream));
  pc.onicecandidate=e=>{if(e.candidate)send({t:'ice',c:e.candidate.toJSON()});};
  pc.ontrack=e=>{remote.srcObject=e.streams[0];remote.play().catch(()=>{});};
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='connected')live();if(pc.connectionState==='failed')end('الاتصال فشل، ممكن الشبكة مش سامحة. جرّبوا واي فاي.',true);};
  return pc;}
async function startCall(username){
  if(call){toast('إنت في مكالمة دلوقتي.');return;}
  try{const d=await S({action:'call',username});
    call={id:crypto.randomUUID(),peer:d.peer,out:true,ice:[]};ui('بيتصل…',[['hang','📕 اقفل','danger']]);
    call.ch=await peerChannel(d.to);const pc=await makePC();
    const offer=await pc.createOffer();await pc.setLocalDescription(offer);
    send({t:'offer',sdp:pc.localDescription.toJSON(),from:d.self,reply:d.me});
    call.timer=setTimeout(()=>{if(call&&!call.up){send({t:'hang'});end('مردّش 📵');}},35000);}
  catch(err){toast(err.name==='NotAllowedError'?'محتاجين إذن المايك عشان نتصل.':err.message);end('',true);}}
async function onSignal(p){
  if(p.t==='offer'){
    if(call){const ch=await peerChannel(p.reply);ch.send({type:'broadcast',event:'call',payload:{t:'busy',id:p.id}});setTimeout(()=>A.sb.removeChannel(ch),3000);return;}
    call={id:p.id,peer:p.from,out:false,offer:p.sdp,reply:p.reply,ice:[]};ring(true);
    ui('بيتصل بيك 📞',[['accept','📗 رد'],['decline','📕 مش هرد','danger']]);
    call.timer=setTimeout(()=>{if(call&&!call.up)end('فاتتك مكالمة');},35000);return;}
  if(!call||p.id!==call.id)return;
  if(p.t==='answer'){await call.pc.setRemoteDescription(p.sdp);for(const c of call.ice)await call.pc.addIceCandidate(c).catch(()=>{});call.ice=[];return;}
  if(p.t==='ice'){if(call.pc&&call.pc.remoteDescription)await call.pc.addIceCandidate(p.c).catch(()=>{});else call.ice.push(p.c);return;}
  if(p.t==='hang')return end('المكالمة خلصت');
  if(p.t==='decline')return end('مش عايز يرد دلوقتي');
  if(p.t==='busy')return end('في مكالمة تانية');}
async function accept(){
  ring(false);ui('بيوصّل…',[['hang','📕 اقفل','danger']]);
  try{call.ch=await peerChannel(call.reply);const pc=await makePC();
    await pc.setRemoteDescription(call.offer);for(const c of call.ice)await pc.addIceCandidate(c).catch(()=>{});call.ice=[];
    const ans=await pc.createAnswer();await pc.setLocalDescription(ans);send({t:'answer',sdp:pc.localDescription.toJSON()});}
  catch(err){toast(err.name==='NotAllowedError'?'محتاجين إذن المايك عشان ترد.':err.message);send({t:'hang'});end('',true);}}
function live(){if(!call||call.up)return;call.up=Date.now();clearTimeout(call.timer);
  const tick=()=>{if(!call)return;const s=Math.floor((Date.now()-call.up)/1000);$('cbState').textContent=`في المكالمة ${fmt(s)}`;};
  ui('في المكالمة 0:00',[['mute','🎙️ كتم'],['hang','📕 اقفل','danger']]);call.tk=setInterval(tick,1000);}
function end(msg,quiet){
  ring(false);if(!call){cs.classList.add('hide');return;}
  clearTimeout(call.timer);clearInterval(call.tk);
  try{call.pc?.close();}catch{}call.stream?.getTracks().forEach(t=>t.stop());remote.srcObject=null;
  const ch=call.ch;if(ch)setTimeout(()=>A.sb.removeChannel(ch),1500);
  call=null;
  if(msg&&!quiet){$('cbState').textContent=msg;$('cbBtns').innerHTML='';setTimeout(()=>{if(!call)cs.classList.add('hide');},2200);}else cs.classList.add('hide');}
cs.addEventListener('click',e=>{const b=e.target.closest('[data-cb]');if(!b||!call)return;const k=b.dataset.cb;
  if(k==='accept')return accept();
  if(k==='decline'){(async()=>{call.ch=await peerChannel(call.reply);send({t:'decline'});end('');})();return;}
  if(k==='hang'){send({t:'hang'});return end('المكالمة خلصت');}
  if(k==='mute'){const t=call.stream?.getAudioTracks()[0];if(t){t.enabled=!t.enabled;b.textContent=t.enabled?'🎙️ كتم':'🔇 اتكتم';}}});
window.addEventListener('beforeunload',()=>{if(call)send({t:'hang'});});

// ---------- hooks ----------
const prevPage=window.onPage;
window.onPage=id=>{prevPage?.(id);if(id==='friends')loadStories();if(id==='profile')mySocial();};
const prevAcct=window.onAcct;
window.onAcct=()=>{prevAcct?.();mine=null;setTimeout(()=>{joinInbox();if(!$('friends').classList.contains('hide'))loadStories();if(!$('profile').classList.contains('hide'))mySocial();},50);};
window.startCall=startCall;window.openUser=openUser;
setTimeout(joinInbox,800);
}
