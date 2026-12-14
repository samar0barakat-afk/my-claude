{

// ================= config =================
const SB_URL='https://igjqmkvhjvmbnpneuwnw.supabase.co', SB_KEY='sb_publishable_o8ElhqMlRUXer2Y9HToCUg_TFpf8qBl';
const sb=supabase.createClient(SB_URL,SB_KEY);
const SITE=location.origin+'/';
const COLORS=['#e63946','#2f7cf6','#f5a524','#14b39a'],LIGHTS=['#ff9aa3','#9cc2ff','#ffe08a','#8ff0dc'],DARKS=['#7a0f1b','#123f8f','#9a5a00','#06604f'];
const C=[[34,366],[366,366],[366,34],[34,34]],IN=[[0,-1],[-1,0],[0,1],[1,0]],AL=[[1,0],[0,-1],[-1,0],[0,1]];
const AVATARS=['🦁','🐯','🦊','🐼','🐨','🐸','🦉','🐙','🦄','🐲','👑','⭐','🌙','🔥','⚽','🎯'];
const EMOJIS=['😂','👏','🔥','😎','😡','😢','🙏','💪'];
const PHRASES=['يلا بسرعة 😅','حلوة! 👏','معلش 🙏','عاش يا شريكي 💪','هاردلك 😢','ركّز معايا 🎯','ماشي الحال 😎','جيم كمان؟'];
const SPEEDS=[['fast','سريع',15,380,70],['normal','عادي',30,650,110],['slow','هادي',60,1000,160]];
const MODES=[['classic','عادي','القوانين الأساسية'],['complex','كومبلكس','الـK بيموّت، والـ4 والـ5 لأي حجر']];
const hint=(c,mode)=>{const red=c.s==='♥'||c.s==='♦';
  if(mode==='complex'){if(c.r===13)return'خروج · 13💥';if(c.r===12)return red?'12':'حرق للي بعدك';if(c.r===11)return red?'11':'تبديل';if(c.r===10)return'10 · قفل دور';if(c.r===5)return'أي حجر 5';}
  return{1:'خروج·1·11',13:'خروج·13',12:'12',11:'تبديل',7:'تقسيم 7',4:'رجوع 4'}[c.r]||String(c.r);};
const mode=()=>room?.mode||'classic';
const face=s=>s?.photo?`<img src="${esc(s.photo)}" alt="" referrerpolicy="no-referrer" loading="lazy">`:esc(s?.avatar||'🙂');
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

let profile=LS.get('jk_profile',null)||{name:LS.get('jk_name_plain','')||'',avatar:AVATARS[Math.floor(Math.random()*AVATARS.length)]};
let stats=LS.get('jk_stats',{games:0,wins:0,last:''});
let muted=LS.get('jk_mute',false);
let acct=LS.get('jk_acct',null),homeMode=LS.get('jk_mode','classic'),homeStake=LS.get('jk_stake',0);
const STAKES=[0,100,500,1000];
let me=null,room=null,view=null,hand=[],sel=null,busy=false,anim=false,chan=null,poll=null,queue=Promise.resolve();
let tickSec=0,rot=0,builtRot=null,pileKey='',unread=0,msgs=[],lastSent=0,askedFor=0,wasMyTurn=false;
const spd=()=>SPEEDS.find(s=>s[0]===(room?.speed||'normal'))||SPEEDS[1];

// ================= sound =================
let AC=null;
function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch{return null}}if(AC.state==='suspended')AC.resume();return AC}
document.addEventListener('pointerdown',()=>ac(),{passive:true});
function tone(f,d,type='sine',v=.12,slide=0,delay=0){if(muted)return;const c=ac();if(!c)return;const t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.linearRampToValueAtTime(Math.max(40,f+slide),t+d);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(c.destination);o.start(t);o.stop(t+d+.03);}
function noise(d=.08,v=.2,freq=2500){if(muted)return;const c=ac();if(!c)return;const b=c.createBuffer(1,Math.floor(c.sampleRate*d),c.sampleRate),a=b.getChannelData(0);
  for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length);const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
  s.buffer=b;f.type='bandpass';f.frequency.value=freq;g.gain.value=v;s.connect(f).connect(g).connect(c.destination);s.start();}
const sfx={step:()=>tone(1250,.045,'triangle',.05),card:()=>noise(.1,.35,3200),out:()=>tone(300,.2,'sine',.16,480),
  kill:()=>{noise(.28,.45,350);tone(170,.4,'sawtooth',.07,-110)},safe:()=>{tone(880,.12,'sine',.1);tone(1320,.22,'sine',.1,0,.1)},
  turn:()=>{tone(660,.1,'sine',.13);tone(990,.18,'sine',.13,0,.11)},tick:()=>tone(1900,.035,'square',.035),chat:()=>tone(1500,.05,'sine',.05),burn:()=>noise(.25,.2,900),
  win:()=>[523,659,784,1047,1319].forEach((f,i)=>tone(f,.32,'triangle',.12,0,i*.13)),lose:()=>[392,330,262].forEach((f,i)=>tone(f,.4,'sine',.1,0,i*.2))};

// ================= api =================
async function api(body){
  const r=await fetch(SB_URL+'/functions/v1/'+(window.GAME_FN||'game'),{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY},body:JSON.stringify(body)});
  const d=await r.json().catch(()=>({error:'السيرفر مردّش، جرّب تاني.'}));
  if(!r.ok||d.error)throw new Error(d.error||'حصلت مشكلة.');
  return d;}
const PAGES=['home','missions','events','shop','friends','profile','lobby','game'];
function show(id){for(const s of PAGES)$(s).classList.toggle('hide',s!==id);
  const tabs=id!=='lobby'&&id!=='game';$('tabbar').classList.toggle('hide',!tabs);document.body.classList.toggle('withtabs',tabs);
  document.querySelectorAll('.tabbar [data-nav]').forEach(b=>b.classList.toggle('on',b.dataset.nav===id));window.scrollTo(0,0);window.onPage?.(id);}
document.addEventListener('click',e=>{const n=e.target.closest('[data-nav]');if(n){show(n.dataset.nav);return;}if(e.target.closest('[data-open-auth]'))openAuth('login');});
const THEMES={red:['#e0a54a','#3a2414','#5a3418'],blue:['#3d8bff','#0d1a3a','#0f2a5b'],green:['#1fd08a','#0a2a1e','#0d4a33'],purple:['#a95cff','#220d3a','#3a1466'],gold:['#ffc94d','#3a2a0a','#5b420f']};
function applyTheme(t){const v=THEMES[t]||THEMES.red,b=document.body.style;b.setProperty('--neon',v[0]);b.setProperty('--core',v[1]);b.setProperty('--glow',v[2]);}
function sheet(id,on){$(id).classList.toggle('hide',!on);}
document.querySelectorAll('.sheet-bg').forEach(bg=>bg.addEventListener('click',e=>{if(e.target===bg||e.target.closest('[data-close]'))bg.classList.add('hide');}));
document.querySelectorAll('[data-rules]').forEach(b=>b.onclick=()=>sheet('rulesSheet',true));

// ================= home =================
function renderHome(){
  const P=acct?.profile;$('pAvatar').innerHTML=face(profile);$('name').value=profile.name;
  $('topAv').innerHTML=face(P||profile);$('topAv').dataset.fr=P?.equipped?.frame||'none';$('topName').textContent=P?P.name:(profile.name||'ضيف');
  $('topLvl').textContent=P?`مستوى ${P.level||1}`:'ضيف · ادخل عشان تكسب عملات';$('topCoins').textContent=P?'🪙 '+P.coins.toLocaleString('en'):'';$('topCoins').classList.toggle('hide',!P);
  $('guestPanel').classList.toggle('hide',!!P);$('stakeWrap').classList.toggle('hide',!P);
  if(P&&STAKES.indexOf(homeStake)<0)homeStake=0;
  $('stakeHome').innerHTML=STAKES.map(v=>`<button data-st="${v}" class="${v===homeStake?'on':''}" ${P&&P.coins<v?'disabled':''}>${v?'🪙 '+v:'من غير رهان'}</button>`).join('');
  $('photoRow').classList.toggle('hide',!acct);$('photoDel').classList.toggle('hide',!P?.photo);applyTheme(P?.equipped?.theme);
  $('stats').textContent=stats.games?`لعبت ${stats.games} جيم · كسبت ${stats.wins}`:'لسه مالعبتش ولا جيم. يلا!';
  for(const g of['avGrid','avGridG'])$(g).innerHTML=AVATARS.map(a=>`<button class="${a===profile.avatar?'on':''}" data-a="${a}" aria-label="${a}">${a}</button>`).join('');
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent),standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  $('installHint').classList.toggle('hide',!ios||standalone);
  renderModes('modeHome',homeMode,true);renderAcct();}
$('pAvatar').onclick=()=>$('avGridG').classList.toggle('hide');
$('stakeHome').onclick=e=>{const b=e.target.closest('[data-st]');if(!b||b.disabled)return;homeStake=+b.dataset.st;LS.set('jk_stake',homeStake);renderHome();};
const pickAv=async e=>{const b=e.target.closest('[data-a]');if(!b)return;profile.avatar=b.dataset.a;LS.set('jk_profile',profile);$('avGridG').classList.add('hide');$('avPanel').classList.add('hide');
  if(acct?.session){try{let d=await api({action:'profile',session:acct.session,avatar:b.dataset.a});if(d.profile.photo)d=await api({action:'photo',session:acct.session,remove:true});setAcct({...acct,profile:d.profile});return;}catch{}}renderHome();};
$('avGrid').onclick=pickAv;$('avGridG').onclick=pickAv;
// crop to a 256px square JPEG before upload
async function squareJpeg(file){const url=URL.createObjectURL(file);try{const img=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=url;});
  const S=256,c=document.createElement('canvas');c.width=c.height=S;const k=Math.min(img.naturalWidth,img.naturalHeight);
  c.getContext('2d').drawImage(img,(img.naturalWidth-k)/2,(img.naturalHeight-k)/2,k,k,0,0,S,S);return c.toDataURL('image/jpeg',.85);}finally{URL.revokeObjectURL(url);}}
$('photoIn').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||!acct)return;$('homeErr').textContent='بيرفع الصورة...';
  try{const d=await api({action:'photo',session:acct.session,data:await squareJpeg(f)});setAcct({...acct,profile:d.profile});okMsg('✓ صورتك اتحطت');}catch(err){$('homeErr').textContent=err.message||'الصورة دي مش نافعة، جرّب واحدة تانية.';}};
$('photoDel').onclick=async()=>{try{const d=await api({action:'photo',session:acct.session,remove:true});setAcct({...acct,profile:d.profile});}catch(err){$('homeErr').textContent=err.message;}};
$('name').oninput=()=>{profile.name=$('name').value.trim();LS.set('jk_profile',profile);};
if(location.hash.length===6)$('codeIn').value=location.hash.slice(1).toUpperCase();
function getName(){if(acct?.profile)return acct.profile.name;const n=$('name').value.trim();if(!n){$('homeErr').textContent='اكتب اسمك الأول.';$('name').focus();return null;}profile.name=n;LS.set('jk_profile',profile);return n;}
async function go(kind,btn){
  const name=getName();if(!name)return;$('homeErr').textContent='';
  const code=$('codeIn').value.trim().toUpperCase();
  if(kind==='join'&&code.length!==5){$('homeErr').textContent='الكود ٥ حروف.';return;}
  btn.disabled=true;
  try{
    const sess=acct?.session,base={name,avatar:profile.avatar,session:sess},d=kind==='join'?await api({...base,action:'join',code}):kind==='quick'?await api({...base,action:'quick',mode:homeMode,stake:acct?homeStake:0}):await api({...base,action:'create',mode:homeMode,stake:acct?homeStake:0});
    await enter(d);
    if(kind==='bots')await api({action:'start',code:d.code,token:d.token});
  }catch(e){$('homeErr').textContent=e.message;}
  btn.disabled=false;}
$('botsBtn').onclick=()=>go('bots',$('botsBtn'));
$('quickBtn').onclick=()=>go('quick',$('quickBtn'));
$('createBtn').onclick=()=>go('create',$('createBtn'));
$('joinBtn').onclick=()=>go('join',$('joinBtn'));
$('codeIn').onkeydown=e=>{if(e.key==='Enter')go('join',$('joinBtn'));};

// ================= modes =================
function renderModes(id,cur,enabled){
  $(id).innerHTML=MODES.map(([k,t,d])=>`<button data-md="${k}" class="${k===cur?'on':''}" ${enabled?'':'disabled'} aria-pressed="${k===cur}">${t}<small>${d}</small></button>`).join('');}
$('modeHome').onclick=e=>{const b=e.target.closest('[data-md]');if(!b)return;homeMode=b.dataset.md;LS.set('jk_mode',homeMode);renderModes('modeHome',homeMode,true);};
$('modeLobby').onclick=async e=>{const b=e.target.closest('[data-md]');if(!b||me?.seat!==0||b.dataset.md===room.mode)return;
  room.mode=b.dataset.md;renderModes('modeLobby',room.mode,true);try{await api({action:'mode',code:me.code,token:me.token,mode:b.dataset.md});}catch(err){$('lobbyErr').textContent=err.message;}};

// ================= account =================
function setAcct(a){acct=a;LS.set('jk_acct',a);window.onAcct?.();if(a?.profile){profile.name=a.profile.name;profile.avatar=a.profile.avatar;LS.set('jk_profile',profile);}renderHome();}
function renderAcct(){
  const p=acct?.profile;
  if(!p){$('acctBox').innerHTML=`<button class="btn ghost loginbtn" id="openAuth">👤 ادخل أو اعمل حساب: احفظ عملاتك وانتصاراتك</button>`;return;}
  $('acctBox').innerHTML=`<div class="acctcard"><button class="avbtn" id="acctAv" data-fr="${esc(p.equipped?.frame||'none')}" aria-label="غيّر الصورة">${face(p)}</button><div class="who"><b>${esc(p.name)}</b><small><bdi dir="ltr">@${esc(p.username)}</bdi> · ${p.wins} فوز من ${p.games} ماتش</small></div><span class="coins">🪙 ${p.coins.toLocaleString('en')}</span></div>
   <div class="acctrow">${p.dailyReady?'<button class="btn" id="dailyBtn">🎁 هدية النهارده +200</button>':''}<button class="btn ghost" id="logoutBtn">خروج من الحساب</button></div>
   ${p.linked?`<p class="linkline">🔒 مربوط بـ <bdi dir="ltr">${esc(p.linked.contact)}</bdi></p>`:'<button class="btn ghost loginbtn" id="linkBtn" style="margin-top:8px">🔗 اربط حسابك بـ Google أو إيميل أو موبايل عشان ميضيعش</button>'}`;}
document.addEventListener('click',async e=>{
  const t=e.target.closest('#openAuth,#acctAv,#dailyBtn,#logoutBtn,#linkBtn');if(!t)return;
  if(t.id==='openAuth')openAuth('login');
  if(t.id==='linkBtn')openAuth('link');
  if(t.id==='acctAv')$('avPanel').classList.toggle('hide');
  if(t.id==='dailyBtn'){t.disabled=true;try{const d=await api({action:'daily',session:acct.session});setAcct({...acct,profile:d.profile});sfx.win();}catch(err){$('homeErr').textContent=err.message;t.disabled=false;}}
  if(t.id==='logoutBtn'){api({action:'logout',session:acct.session}).catch(()=>{});setAcct(null);}});
let tab='login';
function authTab(k){tab=k;document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===k));
  document.querySelector('.reg').classList.toggle('hide',k!=='register');$('authBtn').textContent=k==='login'?'ادخل':'اعمل الحساب';
  $('authPass').autocomplete=k==='login'?'current-password':'new-password';$('authErr').textContent='';}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>authTab(b.dataset.tab));
$('authForm').onsubmit=async e=>{e.preventDefault();$('authBtn').disabled=true;$('authErr').textContent='';
  try{const d=await api(tab==='login'?{action:'login',username:$('authUser').value,password:$('authPass').value}
      :{action:'register',username:$('authUser').value,password:$('authPass').value,name:$('authName').value||$('authUser').value,avatar:profile.avatar});
    setAcct(d);sheet('authSheet',false);$('authPass').value='';}
  catch(err){$('authErr').textContent=err.message;}$('authBtn').disabled=false;};
async function refreshAcct(){if(!acct?.session)return;try{const d=await api({action:'me',session:acct.session});setAcct({...acct,profile:d.profile});}catch(e){if(/تسجّل/.test(e.message))setAcct(null);}}
$('lbBtn').onclick=async()=>{$('lbList').innerHTML='<li>بيحمّل...</li>';sheet('lbSheet',true);
  try{const d=await api({action:'leaderboard'});
    $('lbList').innerHTML=d.players.length?d.players.map((p,i)=>`<li class="${p.username===acct?.profile?.username?'me':''}"><span class="rk">${i<3?['🥇','🥈','🥉'][i]:i+1}</span><span class="f" data-fr="${esc(p.frame||'none')}">${face(p)}</span><span class="nm">${esc(p.name)}<small> · مستوى ${p.level||1}</small></span><span class="st">🏆 ${p.wins} · 🪙 ${p.coins.toLocaleString('en')}</span></li>`).join(''):'<li>لسه مفيش حد. اعمل حساب وكن الأول!</li>';}
  catch(err){$('lbList').innerHTML=`<li>${esc(err.message)}</li>`;}};

// ================= Google / email / phone =================
let authMode='login',otpKind=null,providers={google:false,phone:false,email:true};
fetch(SB_URL+'/auth/v1/settings',{headers:{apikey:SB_KEY}}).then(r=>r.json()).then(d=>{providers={google:!!d.external?.google,phone:!!d.external?.phone,email:d.external?.email!==false};renderSocial();}).catch(()=>{});
function renderSocial(){$('gBtn').classList.toggle('hide',!providers.google);$('phoneBtn').classList.toggle('hide',!providers.phone);$('mailBtn').classList.toggle('hide',!providers.email);}
function openAuth(m){authMode=m;const link=m==='link';
  $('authTitle').textContent=link?'اربط حسابك':'ادخل أو اعمل حساب';
  for(const id of['orLine','pwTabs','authForm'])$(id).classList.toggle('hide',link);
  otpKind=null;$('otpForm').classList.add('hide');$('socialErr').textContent='';renderSocial();authTab('login');sheet('authSheet',true);}
const authMsg=e=>{const m=String(e?.message||e||'');
  if(/not authorized/i.test(m))return'الإيميلات لسه مش متفعّلة على السيرفر. جرّب Google أو اسم المستخدم.';
  if(/phone provider|sms/i.test(m)&&/unsupported|disabled|provider/i.test(m))return'رسايل الموبايل لسه مش متفعّلة على السيرفر.';
  if(/rate|security purposes/i.test(m))return'استنى دقيقة وجرّب تاني.';
  if(/expired|invalid/i.test(m))return'الكود غلط أو خلص وقته.';
  if(/invalid.*(email|phone)|format/i.test(m))return'اتأكد من الإيميل أو الرقم.';
  return m||'حصلت مشكلة، جرّب تاني.';};
const pend=()=>({mode:authMode,session:authMode==='link'?acct?.session:null,avatar:profile.avatar,name:profile.name,at:Date.now()});
$('gBtn').onclick=async()=>{LS.set('jk_pending',pend());
  const{error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:SITE}});if(error)$('socialErr').textContent=authMsg(error);};
function showOtp(kind){otpKind=kind;$('otpForm').classList.remove('hide');$('otpStep2').classList.add('hide');$('socialErr').textContent='';
  const ph=kind==='phone';$('otpLabel').firstChild.textContent=ph?'رقم الموبايل':'الإيميل';
  $('otpTo').type=ph?'tel':'email';$('otpTo').autocomplete=ph?'tel':'email';$('otpTo').placeholder=ph?'01xxxxxxxxx':'name@gmail.com';$('otpTo').value='';$('otpTo').focus();}
$('mailBtn').onclick=()=>showOtp('email');$('phoneBtn').onclick=()=>showOtp('phone');
const normPhone=v=>{let p=v.replace(/[^0-9+]/g,'');if(p.startsWith('00'))p='+'+p.slice(2);else if(p.startsWith('0'))p='+20'+p.slice(1);else if(!p.startsWith('+'))p='+'+p;return p;};
let otpTarget='';
$('otpForm').onsubmit=async e=>{e.preventDefault();const v=$('otpTo').value.trim();if(!v)return;$('otpSend').disabled=true;$('socialErr').textContent='';
  otpTarget=otpKind==='phone'?normPhone(v):v.toLowerCase();LS.set('jk_pending',pend());
  const{error}=await sb.auth.signInWithOtp(otpKind==='phone'?{phone:otpTarget}:{email:otpTarget,options:{emailRedirectTo:SITE}});
  $('otpSend').disabled=false;
  if(error){$('socialErr').textContent=authMsg(error);return;}
  $('otpStep2').classList.remove('hide');$('otpSend').textContent='ابعت تاني';
  $('otpNote').textContent=otpKind==='phone'?`بعتنا كود في رسالة لـ ${otpTarget}`:`بعتنا إيميل لـ ${otpTarget}. اكتب الكود اللي فيه، أو اضغط اللينك اللي في الإيميل من الموبايل ده.`;
  $('otpCode').value='';$('otpCode').focus();};
$('otpVerify').onclick=async()=>{const token=$('otpCode').value.trim();if(token.length<6)return;$('otpVerify').disabled=true;$('socialErr').textContent='';
  const{data,error}=await sb.auth.verifyOtp(otpKind==='phone'?{phone:otpTarget,token,type:'sms'}:{email:otpTarget,token,type:'email'});
  $('otpVerify').disabled=false;
  if(error){$('socialErr').textContent=authMsg(error);return;}
  await finishSocial(data.session);};
let finishing=false;
const okMsg=t=>{const e=$('homeErr');e.textContent=t;e.classList.add('ok');setTimeout(()=>{if(e.textContent===t)e.textContent='';e.classList.remove('ok');},5000);};
async function finishSocial(session){
  if(!session||finishing)return;finishing=true;
  const p=LS.get('jk_pending',null)||{};LS.set('jk_pending',null);
  try{const d=await api({action:'social',access_token:session.access_token,session:p.mode==='link'?(p.session||acct?.session):undefined,avatar:p.avatar||profile.avatar,name:p.name||profile.name});
    setAcct({session:d.session,profile:d.profile});sheet('authSheet',false);
    okMsg(d.linkedNow?'✓ حسابك اتربط':d.created?'✓ أهلًا بيك! حسابك اتعمل':'');}
  catch(e){$('homeErr').textContent=e.message;}
  try{await sb.auth.signOut({scope:'local'});}catch{}
  finishing=false;}
sb.auth.onAuthStateChange((ev,session)=>{if(ev==='SIGNED_IN'&&session&&LS.get('jk_pending',null))setTimeout(()=>finishSocial(session),0);});
const authReturn=/access_token=|error_description=|[?&]code=/.test(location.hash+location.search);

// ================= room connection =================
async function enter(d){
  me={code:d.code,token:d.token,seat:d.seat};LS.set('jk_session',me);
  room=null;view=null;hand=[];msgs=[];unread=0;pileKey='';$('pile').innerHTML='';
  try{history.replaceState(null,'','#'+me.code)}catch{}
  $('lobbyCode').textContent=me.code;$('gameCode').innerHTML='أوضة <bdi>'+esc(me.code)+'</bdi>';
  if(chan)sb.removeChannel(chan);
  chan=sb.channel('room-'+me.code,{config:{broadcast:{self:true}}})
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'rooms',filter:'code=eq.'+me.code},p=>enqueue(p.new))
    .on('broadcast',{event:'chat'},({payload})=>onChat(payload))
    .subscribe();
  clearInterval(poll);poll=setInterval(refresh,6000);
  await refresh();}
async function refresh(){
  if(!me)return;
  const{data,error}=await sb.from('rooms').select('*').eq('code',me.code).maybeSingle();
  if(error)return;
  if(!data){leave();$('homeErr').textContent='الأوضة اتقفلت.';return;}
  enqueue(data);}
const enqueue=r=>{queue=queue.then(()=>onRoom(r)).catch(e=>console.error(e));};
function leave(){
  LS.set('jk_session',null);me=null;room=null;view=null;hand=[];sel=null;
  if(chan)sb.removeChannel(chan);chan=null;clearInterval(poll);
  try{history.replaceState(null,'',location.pathname)}catch{}
  $('win').classList.add('hide');show('home');renderHome();}
document.querySelectorAll('[data-leave]').forEach(b=>b.onclick=()=>{
  if(room?.status==='lobby'){$('confirmText').textContent=me.seat===0&&!room.public?'الأوضة هتتقفل لكل اللي فيها.':'هتسيب الكرسي بتاعك.';}
  else $('confirmText').textContent='بوت هيلعب مكانك، وتقدر ترجع من نفس الموبايل.';
  sheet('confirmSheet',true);});
$('confirmYes').onclick=()=>{sheet('confirmSheet',false);if(me)api({action:'leave',code:me.code,token:me.token}).catch(()=>{});leave();};
document.querySelector('[data-leave-now]').onclick=()=>{if(me)api({action:'leave',code:me.code,token:me.token}).catch(()=>{});leave();};

const same=(a,b)=>JSON.stringify(a.pieces)===JSON.stringify(b.pieces)&&JSON.stringify(a.last)===JSON.stringify(b.last);
async function onRoom(r){
  if(!me)return;
  if(room&&r.version<room.version)return;
  const fresh=!room||r.version>room.version;room=r;
  if(r.status==='lobby'){view=null;renderLobby();show('lobby');return;}
  const firstShow=$('game').classList.contains('hide');show('game');
  if(!fresh&&view&&!firstShow){renderChrome(view);return;}
  try{hand=(await api({action:'hand',code:me.code,token:me.token})).hand;}catch(e){if(/مش قاعد/.test(e.message)){leave();return;}}
  sel=null;const st=r.state;
  if(view&&!firstShow){
    anim=true;renderHand();$('opts').innerHTML='';
    for(const f of st.frames||[]){
      if(same(f,view))continue;
      if(!f.last){view={...view,...f};placeAll(view.pieces);continue;}
      renderChrome({...view,...f,over:false});
      if(f.say)setTimeout(()=>say(f.say),spd()[3]*.6);
      await animateStep(view.pieces,f.pieces,f.last);
      view={...view,...f,over:false};
    }
    anim=false;}
  view=st;renderAll();
  const mine=myTurn();if(mine&&!wasMyTurn){sfx.turn();try{navigator.vibrate?.(60)}catch{}}wasMyTurn=mine;
  if(view.over)showWin();else $('win').classList.add('hide');}

// ================= lobby =================
function seatTile(s,i){
  const isMe=i===me.seat;
  return s?`<div class="seat" data-seat="${i}" style="--c:${COLORS[i]}"><span class="f" data-fr="${esc(s.frame||'none')}">${face(s)}</span><div><b>${esc(s.name)}${isMe?' (إنت)':''}</b><small>${room.public?'جاهز':i===0?'صاحب الأوضة':'جاهز'}</small></div></div>`
   :`<div class="seat empty${room.public?' wait':''}" style="--c:${COLORS[i]}"><span class="f">${room.public?'⏳':'🤖'}</span><div><b>${room.public?'مستنيين لاعب…':'كرسي فاضي'}</b><small>${room.public?'لو محدش جه هيقعد بوت':'هيقعد فيه بوت من زباين القهوة'}</small></div></div>`;}
let qTimer=null;
// Quick-play tables count down and then start on their own; every client asks, the server lets one win.
function quickTick(){
  if(!me||!room||room.status!=='lobby'||!room.public){clearInterval(qTimer);qTimer=null;return;}
  const left=Math.max(0,Math.ceil((new Date(room.starts_at).getTime()-Date.now())/1000)),n=room.seats.filter(Boolean).length;
  $('lobbyNote').textContent=left?`بندوّر على لاعيبة… ${n} من ٤ · اللعب هيبدأ بعد ${left} ثانية والكراسي الفاضية هيقعد فيها بوتات`:'بنبدأ…';
  if(!left&&!qTimer._asked){qTimer._asked=true;setTimeout(()=>{if(me&&room?.status==='lobby')api({action:'autostart',code:me.code,token:me.token}).catch(()=>{}).finally(()=>{if(qTimer)setTimeout(()=>{if(qTimer)qTimer._asked=false;},2500);});},me.seat*350);}}
function renderLobby(){
  const S=room.seats,pub=!!room.public;
  document.querySelectorAll('#lobby .lobbybtns,#lobbyCode,#lobby .cfg,#speedLobby,#modeLobby').forEach(el=>el.classList.toggle('hide',pub));
  $('lobby').classList.toggle('pub',pub);$('lobbyTitle').textContent=pub?(room.mode==='complex'?'⚡ أونلاين · كومبلكس':'⚡ أونلاين · كلاسيك'):'كود الأوضة';
  if(pub){$('teams').innerHTML=`<div class="team"><h4>الفريق الأول</h4>${seatTile(S[0],0)}${seatTile(S[2],2)}</div><div class="team"><h4>الفريق التاني</h4>${seatTile(S[1],1)}${seatTile(S[3],3)}</div>`;
    $('lobbyStake').classList.toggle('hide',!room.stake);$('lobbyStake').textContent=`🪙 رهان ${room.stake} عملة: الفريق الكسبان ياخد الضعف`;
    $('startBtn').classList.add('hide');$('inviteFriendsBtn').classList.toggle('hide',!acct||!S.some(s=>!s));
    if(!qTimer){qTimer=setInterval(quickTick,500);}quickTick();return;}
  $('teams').innerHTML=`<div class="team"><h4>الفريق الأول</h4>${seatTile(S[0],0)}${seatTile(S[2],2)}</div><div class="team"><h4>الفريق التاني</h4>${seatTile(S[1],1)}${seatTile(S[3],3)}</div>`;
  renderSpeed('speedLobby');renderModes('modeLobby',mode(),me.seat===0);
  $('lobbyStake').classList.toggle('hide',!room.stake);$('lobbyStake').textContent=`🪙 رهان ${room.stake} عملة: الفريق الكسبان ياخد الضعف`;
  $('inviteFriendsBtn').classList.toggle('hide',!acct||!S.some(s=>!s));
  const host=me.seat===0,empty=S.filter(s=>!s).length;
  $('startBtn').classList.toggle('hide',!host);
  $('lobbyNote').textContent=(empty?`${empty} كرسي فاضي، هيقعد فيهم بوتات لو بدأتوا دلوقتي.`:'الأوضة كاملة!')+(host?'':' مستنيين صاحب الأوضة يبدأ.');}
$('startBtn').onclick=async()=>{$('startBtn').disabled=true;try{await api({action:'start',code:me.code,token:me.token});}catch(e){$('lobbyErr').textContent=e.message;}$('startBtn').disabled=false;};
$('copyBtn').onclick=async()=>{try{await navigator.clipboard.writeText(me.code);$('copyBtn').textContent='✓ اتنسخ';}catch{$('copyBtn').textContent=me.code;}setTimeout(()=>$('copyBtn').textContent='📋 انسخ الكود',2000);};
$('shareBtn').onclick=async()=>{const url=SITE+'#'+me.code,text=`تعالى نلعب جاكارو على القهوة ☕ كود الأوضة: ${me.code}`;
  try{if(navigator.share){await navigator.share({title:'القهوة',text,url});return;}await navigator.clipboard.writeText(text+String.fromCharCode(10)+url);$('shareBtn').textContent='✓ الرابط اتنسخ';}catch{}};

// ================= speed =================
function renderSpeed(id){
  const host=me.seat===0,cur=room.speed||'normal';
  $(id).innerHTML=SPEEDS.map(([k,t,sec])=>`<button data-sp="${k}" class="${k===cur?'on':''}" ${host?'':'disabled'} aria-pressed="${k===cur}">${t}<small>${sec} ثانية للدور</small></button>`).join('');
  $('speedNote').textContent=host?'التغيير بيبدأ من الدور الجاي.':'صاحب الأوضة بس هو اللي يغيّر السرعة.';}
for(const id of['speedLobby','speedGame'])$(id).addEventListener('click',async e=>{const b=e.target.closest('[data-sp]');if(!b||me.seat!==0||b.dataset.sp===room.speed)return;
  room.speed=b.dataset.sp;renderSpeed(id);try{await api({action:'speed',code:me.code,token:me.token,speed:b.dataset.sp});}catch(err){$('speedNote').textContent=err.message;}});
$('speedBtn').onclick=()=>{renderSpeed('speedGame');sheet('speedSheet',true);};
function renderMute(){$('muteBtn').textContent=muted?'🔇':'🔊';}
$('muteBtn').onclick=()=>{muted=!muted;LS.set('jk_mute',muted);renderMute();};

// ================= board =================
// Round table: the 76 holes sit on one circle; cell 9 (seat 0's start) is at the bottom.
// Cells run clockwise on screen, so play goes bottom → left → top → right, like a real Jackaroo table.
const R0=166,ang=c=>(90+(c-9)*360/N)*Math.PI/180,polar=(a,r)=>[200+r*Math.cos(a),200+r*Math.sin(a)];
const cellXY=c=>polar(ang(c),R0);
const safeXY=(o,k)=>polar(ang((START(o)-1+N)%N),R0-k*19);
const homeXY=(o,i)=>{const a=ang(START(o))+0.3,rc=112+((i>>1)*18-9),l=(i&1)*18-9;const[x,y]=polar(a,rc);return[x-Math.sin(a)*l,y+Math.cos(a)*l];};
const pieceXY=(o,i,pr)=>pr<0?homeXY(o,i):pr>=76?safeXY(o,pr-75):cellXY(abs(o,pr));
// Cafe table: a round walnut top in a brass tray rim. The track is carved into the wood,
// each home is a coffee saucer, and a cup of Turkish coffee sits in the middle.
const hole=(x,y,r=6.6)=>`<circle cx="${x}" cy="${y+.9}" r="${r+.7}" fill="rgba(255,222,165,.14)"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#hole)"/>`;
function buildBoard(){
  rot=-90*me.seat;if(builtRot===rot)return;builtRot=rot;
  let h=`<defs>
  <radialGradient id="brass" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#f6d58a"/><stop offset=".45" stop-color="#b98234"/><stop offset=".8" stop-color="#6e4518"/><stop offset="1" stop-color="#3b2410"/></radialGradient>
  <radialGradient id="wood" cx=".45" cy=".4" r=".75"><stop offset="0" stop-color="#8f5a32"/><stop offset=".55" stop-color="#623819"/><stop offset="1" stop-color="#2e180a"/></radialGradient>
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".011 .2" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 .16  0 0 0 0 .08  0 0 0 0 .02  0 0 0 .6 -.14"/><feComposite in2="SourceGraphic" operator="in"/></filter>
  <radialGradient id="hole" cx=".5" cy=".35" r=".65"><stop offset="0" stop-color="#120804"/><stop offset=".75" stop-color="#24120a"/><stop offset="1" stop-color="#4a2a15"/></radialGradient>
  <radialGradient id="saucer" cx=".42" cy=".38" r=".65"><stop offset="0" stop-color="#fffaf0"/><stop offset=".75" stop-color="#eadcc0"/><stop offset="1" stop-color="#b99c6c"/></radialGradient>
  <radialGradient id="coffee" cx=".45" cy=".4" r=".6"><stop offset="0" stop-color="#8a552a"/><stop offset=".65" stop-color="#43230e"/><stop offset="1" stop-color="#241105"/></radialGradient>
  <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="2.2" stdDeviation="2.2" flood-color="#000" flood-opacity=".5"/></filter>
  ${[0,1,2,3].map(o=>`<radialGradient id="g${o}" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="${LIGHTS[o]}"/><stop offset=".45" stop-color="${COLORS[o]}"/><stop offset="1" stop-color="${DARKS[o]}"/></radialGradient>`).join('')}
  </defs><g transform="rotate(${rot} 200 200)">
  <circle cx="200" cy="200" r="199" fill="url(#brass)"/>
  <circle cx="200" cy="200" r="192.5" fill="none" stroke="#2a170a" stroke-width="2"/>
  <circle cx="200" cy="200" r="191" fill="url(#wood)"/>
  <circle cx="200" cy="200" r="191" fill="#000" filter="url(#grain)"/>
  <circle cx="200" cy="200" r="${R0}" fill="none" stroke="rgba(20,8,2,.45)" stroke-width="21"/>
  <circle cx="200" cy="200" r="${R0+12}" fill="none" stroke="#e2b469" stroke-opacity=".45" stroke-width=".9"/>
  <circle cx="200" cy="200" r="${R0-12}" fill="none" stroke="#e2b469" stroke-opacity=".3" stroke-width=".9"/>`;
  for(let k=0;k<36;k++){const[x,y]=polar(k*Math.PI/18,184);h+=`<circle cx="${x}" cy="${y}" r="1.4" fill="#f0c878" opacity=".55"/>`;}
  for(let o=0;o<4;o++){
    const a=safeXY(o,1),b=safeXY(o,4);
    h+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="rgba(20,8,2,.45)" stroke-width="19" stroke-linecap="round"/><line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${COLORS[o]}" stroke-opacity=".45" stroke-width="15" stroke-linecap="round"/>`;
    const hs=[0,1,2,3].map(i=>homeXY(o,i)),cx=hs.reduce((s,p)=>s+p[0],0)/4,cy=hs.reduce((s,p)=>s+p[1],0)/4;
    h+=`<circle cx="${cx}" cy="${cy}" r="27" fill="url(#saucer)" filter="url(#soft)"/><circle cx="${cx}" cy="${cy}" r="24" fill="none" stroke="${COLORS[o]}" stroke-width="2.4"/><circle cx="${cx}" cy="${cy}" r="21" fill="none" stroke="#c9973f" stroke-opacity=".6" stroke-width=".8"/>`;
    const bp=cellXY(START(o));h+=`<circle cx="${bp[0]}" cy="${bp[1]}" r="11.5" fill="${COLORS[o]}" fill-opacity=".28" stroke="${COLORS[o]}" stroke-width="2.6"/><circle cx="${bp[0]}" cy="${bp[1]}" r="14.5" fill="none" stroke="${COLORS[o]}" stroke-opacity=".35" stroke-width="1"/>`;
    // small triangle inside the ring showing the direction of travel
    const n0=cellXY((START(o)+2)%N),n1=cellXY((START(o)+3)%N),d=Math.hypot(n1[0]-n0[0],n1[1]-n0[1]),ux=(n1[0]-n0[0])/d,uy=(n1[1]-n0[1])/d,px=n0[0]+(200-n0[0])/R0*15,py=n0[1]+(200-n0[1])/R0*15;
    h+=`<path d="M${px+ux*6} ${py+uy*6} L${px-ux*4+uy*4.5} ${py-uy*4-ux*4.5} L${px-ux*4-uy*4.5} ${py-uy*4+ux*4.5}Z" fill="${COLORS[o]}" opacity=".9"/>`;
  }
  for(let c=0;c<N;c++){const[x,y]=cellXY(c);h+=hole(x,y);}
  for(let o=0;o<4;o++){for(let k=1;k<=4;k++){const[x,y]=safeXY(o,k);h+=hole(x,y);}for(let i=0;i<4;i++){const[x,y]=homeXY(o,i);h+=hole(x,y,6.2);}}
  // the cup stays upright whatever seat you are in
  h+=`</g><g filter="url(#soft)">
  <circle cx="200" cy="200" r="70" fill="url(#saucer)"/>
  <circle cx="200" cy="200" r="64" fill="none" stroke="#c9973f" stroke-width="1.6"/>
  <rect x="236" y="193" width="24" height="14" rx="7" fill="#f3e9d6" stroke="#c9973f" stroke-width="1.4"/>
  <circle cx="200" cy="200" r="44" fill="#fbf6ec" stroke="#c9973f" stroke-width="2.4"/>
  <circle cx="200" cy="200" r="37" fill="url(#coffee)"/>
  <circle cx="200" cy="200" r="31" fill="none" stroke="#d9a868" stroke-opacity=".45" stroke-width="2" stroke-dasharray="1 3.4"/>
  </g>
  <text x="200" y="208" text-anchor="middle" font-family="Lalezar,Tajawal,sans-serif" font-size="22" fill="#f6dfb4">القهوة</text>
  <g transform="rotate(${rot} 200 200)">`;
  h+=`<g id="dests"></g><g id="marbles">`;
  for(let o=0;o<4;o++)for(let i=0;i<4;i++)h+=`<g class="mb" id="m${o}${i}" data-o="${o}" data-i="${i}"><circle r="13" fill="transparent"/><circle class="sel" r="11" fill="none" stroke="#ffd34d" stroke-width="2.6"/><ellipse cx="1.2" cy="3.2" rx="7" ry="3.6" fill="rgba(0,0,0,.4)"/><circle r="7.9" fill="url(#g${o})" stroke="${DARKS[o]}" stroke-width=".7"/><circle r="5.3" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="1.1"/><ellipse cx="-2.6" cy="-3" rx="2.8" ry="1.9" fill="#fff" opacity=".85"/><circle cx="2.6" cy="2.8" r="1.2" fill="#fff" opacity=".25"/></g>`;
  h+=`</g><g id="fx"></g></g>`;
  $('svg').innerHTML=h;}
const $m=(o,i)=>$('m'+o+i);
const place=(el,x,y,s=1)=>el.setAttribute('transform',`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${-rot}) scale(${s})`);
function placeAll(p){for(let o=0;o<4;o++)for(let i=0;i<4;i++){const[x,y]=pieceXY(o,i,p[o][i]);place($m(o,i),x,y);}}

// ---- animation ----
function tween(el,a,b,ms,hop=.18){return new Promise(res=>{const t0=performance.now();
  const fr=t=>{const u=Math.min(1,(t-t0)/ms),e=u<.5?2*u*u:1-(-2*u+2)**2/2;place(el,a[0]+(b[0]-a[0])*e,a[1]+(b[1]-a[1])*e,1+Math.sin(u*Math.PI)*hop);u<1?requestAnimationFrame(fr):res();};
  requestAnimationFrame(fr);});}
async function walk(o,i,progs){const el=$m(o,i),per=spd()[4];el.parentNode.appendChild(el);
  for(let k=1;k<progs.length;k++){await tween(el,pieceXY(o,i,progs[k-1]),pieceXY(o,i,progs[k]),per);sfx.step();}}
function burst(x,y,color){const fx=$('fx');let h='';
  for(let k=0;k<12;k++){const a=k/12*Math.PI*2;h+=`<circle cx="${x}" cy="${y}" r="3" fill="${k%2?color:'#ffd34d'}"><animate attributeName="cx" to="${x+Math.cos(a)*28}" dur=".5s" fill="freeze"/><animate attributeName="cy" to="${y+Math.sin(a)*28}" dur=".5s" fill="freeze"/><animate attributeName="opacity" to="0" dur=".5s" fill="freeze"/></circle>`;}
  h+=`<circle cx="${x}" cy="${y}" r="6" fill="none" stroke="#fff" stroke-width="3"><animate attributeName="r" to="30" dur=".45s" fill="freeze"/><animate attributeName="opacity" to="0" dur=".45s" fill="freeze"/></circle>`;
  const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.innerHTML=h;fx.appendChild(g);setTimeout(()=>g.remove(),700);
  const w=$('boardwrap');w.classList.remove('shake');void w.offsetWidth;w.classList.add('shake');}
async function animateStep(prev,next,last){
  flyCard(last);await sleep(spd()[3]*.45);
  const r=last.card.r,moves=[],kills=[];let safe=false;
  for(let o=0;o<4;o++)for(let i=0;i<4;i++){const a=prev[o][i],b=next[o][i];if(a===b)continue;
    if(b<0){kills.push([o,i,a]);continue;}
    if(b>=76&&a<76)safe=true;
    if(a<0)moves.push(async()=>{sfx.out();await tween($m(o,i),pieceXY(o,i,-1),pieceXY(o,i,b),380,.5);});
    else if(r===11)moves.push(()=>tween($m(o,i),pieceXY(o,i,a),pieceXY(o,i,b),520,.35));
    else if(r===4&&a<76){const p=[];for(let s=0;s<=4;s++)p.push((a-s+N)%N);moves.push(()=>walk(o,i,p));}
    else if(b>a){const p=[];for(let s=a;s<=b;s++)p.push(s);moves.push(()=>walk(o,i,p));}
    else moves.push(()=>tween($m(o,i),pieceXY(o,i,a),pieceXY(o,i,b),420,.35));}
  if(r===11){sfx.out();await Promise.all(moves.map(f=>f()));}else for(const f of moves)await f();
  for(const[o,i,a]of kills){const[x,y]=pieceXY(o,i,a);burst(x,y,COLORS[o]);sfx.kill();await tween($m(o,i),[x,y],homeXY(o,i),480,.6);}
  if(safe)sfx.safe();
  placeAll(next);await sleep(120);}

// ---- center pile ----
function cardHTML(c){
  const T='︎',rk=RK[c.r]||c.r,red=c.s==='♥'||c.s==='♦',face=c.r>10,ace=c.r===1;
  const s=c.s+T,mid=face?`<span>${rk}<small>${s}</small></span>`:s;
  return`<span class="card ${red?'red':''} ${face?'face':''} ${ace?'ace':''}"><span class="ci tl">${rk}<i>${s}</i></span><span class="cc">${mid}</span><span class="ci br">${rk}<i>${s}</i></span></span>`;}
function addPile(last,fly){
  const key=JSON.stringify(last);if(key===pileKey)return;pileKey=key;
  const pile=$('pile'),d=document.createElement('div'),tilt=(Math.random()*24-12).toFixed(1);
  d.innerHTML=cardHTML(last.card);const card=d.firstChild;card.style.transform=`rotate(${tilt}deg)`;
  if(last.burn)card.style.filter='grayscale(.7) brightness(.75)';
  card.style.boxShadow=`0 0 0 2px ${COLORS[last.pl]},0 6px 14px rgba(0,0,0,.4)`;
  pile.appendChild(card);while(pile.children.length>4)pile.firstChild.remove();
  if(fly){const rel=(last.pl-me.seat+4)%4,v=[[0,1],[-1,0],[0,-1],[1,0]][rel],dist=$('boardwrap').clientWidth*.6;
    card.animate([{transform:`translate(${v[0]*dist}px,${v[1]*dist}px) rotate(${tilt*4}deg) scale(.7)`,opacity:.4},{transform:`rotate(${tilt}deg)`,opacity:1}],{duration:spd()[3]*.8,easing:'cubic-bezier(.2,.8,.3,1)'});
    last.burn?sfx.burn():sfx.card();}}
function flyCard(last){addPile(last,true);}

// ================= my turn =================
const myTurn=()=>!!(view&&room&&!view.over&&!anim&&!busy&&view.cur===me.seat&&!room.seats[me.seat]?.bot);
const canBurn=()=>!anyMove(view,me.seat,hand,mode());
const cands=()=>sel?sel.moves.filter(m=>sel.keys.every((k,i)=>m.keys[i]===k)):[];
const nextKeys=()=>new Set(cands().filter(m=>m.keys.length>sel.keys.length).map(m=>m.keys[sel.keys.length]));
function step(){
  while(true){const c=cands(),nk=nextKeys(),exact=c.find(m=>m.keys.length===sel.keys.length);
    if(exact&&!nk.size)return send(sel.ci,exact.keys);
    if(nk.size===1&&[...nk][0][0]==='o'&&!exact){sel.keys.push([...nk][0]);continue;}break;}
  renderInteractive();}
async function send(ci,keys){
  busy=true;sel=null;renderInteractive();
  try{await api({action:'play',code:me.code,token:me.token,ci,keys});}
  catch(e){$('status').textContent=e.message;}
  busy=false;await refresh();}
function tapCard(ci){
  if(!myTurn())return;
  if(canBurn())return send(ci,null);
  if(sel&&sel.ci===ci){sel=null;renderInteractive();return;}
  const moves=gen(view,me.seat,hand[ci],mode());
  if(!moves.length){sel=null;renderInteractive();$('status').textContent='الورقة دي مالهاش حركة دلوقتي، جرّب ورقة تانية.';return;}
  if(moves.length===1)return send(ci,moves[0].keys); // only one thing this card can do: play it on the first tap
  sel={ci,moves,keys:[]};step();}
$('hand').addEventListener('click',e=>{const b=e.target.closest('[data-ci]');if(b)tapCard(+b.dataset.ci);});
$('svg').addEventListener('click',e=>{const g=e.target.closest('.mb');if(!g||!sel||!view)return;
  const o=+g.dataset.o,i=+g.dataset.i,p=view.pieces[o][i],key=p<0?'h'+o:'p'+o+'_'+i;
  if(nextKeys().has(key)){sel.keys.push(key);step();}});
$('opts').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.c){sel=null;renderInteractive();}else{sel.keys.push(b.dataset.o);step();}});

// ================= render =================
function renderAll(){$('gameCode').innerHTML='أوضة <bdi>'+esc(me.code)+'</bdi>'+(mode()==='complex'?'<span class="modetag">كومبلكس</span>':'');buildBoard();placeAll(view.pieces);if(view.last)addPile(view.last,false);renderChrome(view);renderInteractive();}
function renderChrome(v){
  for(let rel=0;rel<4;rel++){const p=(me.seat+rel)%4,s=room.seats[p]||{},el=$('av'+rel);
    el.className=`av r${rel}${v.cur===p&&!v.over?' turn':''}${s.away?' away':''}${window.voiceOn?.(p)?' talking':''}`;el.style.setProperty('--c',COLORS[p]);
    el.querySelector('.face').innerHTML=face(s);el.dataset.fr=s.frame||'none';
    el.querySelector('.tag').textContent=s.bot?'🤖':(p%2===me.seat%2&&rel?'🤝':'');
    el.querySelector('b').textContent=rel===0?'إنت':(s.name||'');
    el.querySelector('.cnt').textContent=v.counts?.[p]??0;
    const inSafe=v.pieces[p].filter(x=>x>=76).length;
    el.querySelector('small').textContent=s.away?'بوت مكانه':`${inSafe}/4 في الأمان`;
    if(!(v.cur===p&&!v.over))el.querySelector('.tm').style.strokeDashoffset=182.2;}
  $('away').classList.toggle('hide',!room.seats[me.seat]?.away);
  let st=esc(v.msg||'');
  if(!anim&&!v.over){
    if(busy)st='بيتبعت...';
    else if(sel){const ks=[...nextKeys()];st=ks.some(k=>k[0]==='x')&&ks.some(k=>k[0]==='p')?'حرّك حجر، أو استخدم قوة الورقة:':ks.some(k=>k[0]==='o'||k[0]==='x')?'اختار الحركة:':'اضغط على الحجر اللي بيلمع، والنقط الدهبي بتوريك هيروح فين.';}
    else st+=v.cur===me.seat&&!room.seats[me.seat]?.bot?(canBurn()?'<br><b>مفيش عندك حركة، اختار ورقة تحرقها.</b>':'<br><b>دورك! اختار ورقة.</b>'):`<br>مستنيين ${esc(room.seats[v.cur]?.name)}...`;}
  $('status').innerHTML=st;$('status').classList.toggle('me',myTurn());}
function renderInteractive(){
  if(!view)return;renderChrome(view);renderHand();
  const nk=sel?nextKeys():new Set();
  for(let o=0;o<4;o++)for(let i=0;i<4;i++){const p=view.pieces[o][i],key=p<0?'h'+o:'p'+o+'_'+i;$m(o,i).classList.toggle('pick',nk.has(key));}
  // golden dots where each candidate move would land
  let d='';if(sel){const seen=new Set();for(const m of cands()){if(m.keys.length!==sel.keys.length+1)continue;
    for(let o=0;o<4;o++)for(let i=0;i<4;i++){const a=view.pieces[o][i],b=m.ns.pieces[o][i];if(a!==b&&b>=0&&(o===ctrl(view,me.seat))){const[x,y]=pieceXY(o,i,b),k=x+','+y;if(!seen.has(k)){seen.add(k);d+=`<circle class="dest" cx="${x}" cy="${y}" r="4" fill="#ffd34d" stroke="#7a4b00" stroke-width="1"/>`;}}}}}
  $('dests').innerHTML=d;
  const card=sel&&hand[sel.ci];
  const XL={xskip:'⏭ اقفل دور اللي بعدك',xq:'🔥 احرق ورقة من اللي بعدك'};
  $('opts').innerHTML=sel?[...nk].filter(k=>k[0]==='o'||k[0]==='x').map(k=>{if(k[0]==='x')return`<button data-o="${k}">${XL[k]}</button>`;const a=+k.slice(1);
    const t=card.r===7?(a===7?'٧ كاملة لحجر واحد':`${a} هنا و ${7-a} لحجر تاني`):`${a} ${a>10?'خطوة':'خطوات'}`;return`<button data-o="${k}">${t}</button>`;}).join('')+'<button class="cancel" data-c="1">إلغاء</button>':'';}
function renderHand(){
  const mine=myTurn(),burn=mine&&canBurn(),n=hand.length;
  $('hand').innerHTML=hand.map((c,i)=>{const ok=burn||gen(view,me.seat,c,mode()).length,a=i-(n-1)/2;
    return`<button class="hc ${sel&&sel.ci===i?'sel':''} ${mine&&!ok?'dead':''} ${mine?'live':''}" style="--r:${(a*7).toFixed(1)}deg;--y:${(Math.abs(a)*7).toFixed(1)}px" data-ci="${i}" ${mine?'':'disabled'} aria-label="${lbl(c)}">${cardHTML(c)}<em>${burn?'🔥 احرق':hint(c,mode())}</em></button>`;}).join('');}

// ================= timer =================
setInterval(()=>{
  if(!view||!room||room.status==='lobby'||$('game').classList.contains('hide'))return;
  const d=view.deadline;if(!d||view.over||anim)return;
  const total=spd()[2]*1000,left=d-Date.now(),rel=(view.cur-me.seat+4)%4,el=$('av'+rel);
  el.querySelector('.tm').style.strokeDashoffset=(182.2*(1-Math.max(0,Math.min(1,left/total)))).toFixed(1);
  el.classList.toggle('low',left<8000);
  if(view.cur===me.seat&&!room.seats[me.seat]?.bot){const s=Math.ceil(left/1000);if(s>0&&s<=5&&s!==tickSec){tickSec=s;sfx.tick();if(s===5)try{navigator.vibrate?.([80,60,80])}catch{}}}
  if(left<-1500&&askedFor!==d){askedFor=d;api({action:'timeout',code:me.code,token:me.token}).catch(()=>{askedFor=0;});}
},250);
$('backBtn').onclick=async()=>{$('backBtn').disabled=true;try{await api({action:'back',code:me.code,token:me.token});}catch(e){$('status').textContent=e.message;}$('backBtn').disabled=false;};

// ================= chat & reactions =================
$('react').innerHTML=EMOJIS.map(e=>`<button data-e="${e}" aria-label="${e}">${e}</button>`).join('');
$('react').onclick=e=>{const b=e.target.closest('[data-e]');if(b)sendChat(b.dataset.e);};
$('phrases').innerHTML=PHRASES.map(p=>`<button data-p="${esc(p)}">${esc(p)}</button>`).join('');
$('phrases').onclick=e=>{const b=e.target.closest('[data-p]');if(b){sendChat(b.dataset.p);}};
$('chatForm').onsubmit=e=>{e.preventDefault();sendChat($('chatIn').value);$('chatIn').value='';};
$('chatBtn').onclick=()=>{unread=0;renderUnread();renderMsgs();sheet('chatSheet',true);setTimeout(()=>{$('msgs').scrollTop=1e6},30);};
function sendChat(text){
  text=String(text||'').trim().slice(0,120);if(!text||!chan||!me)return;
  if(Date.now()-lastSent<800)return;lastSent=Date.now();
  chan.send({type:'broadcast',event:'chat',payload:{seat:me.seat,text}});}
function bubble(seat,text){const rel=(seat-me.seat+4)%4,b=$('av'+rel).querySelector('.bub');
  b.textContent=text;b.classList.toggle('big',EMOJIS.includes(text));b.classList.add('show');
  clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove('show'),3200);}
// a bot character reacting (kills, effects, end of game)
function say(m){if(!me||!room||!(m.seat>=0&&m.seat<4))return;bubble(m.seat,m.text);msgs.push({seat:m.seat,text:m.text});if(msgs.length>60)msgs.shift();sfx.chat();}
function onChat(m){
  if(!room||typeof m?.text!=='string'||!(m.seat>=0&&m.seat<4))return;
  if(window.isMuted?.(room.seats[m.seat]))return;
  const text=m.text.slice(0,120);bubble(m.seat,text);
  msgs.push({seat:m.seat,text});if(msgs.length>60)msgs.shift();
  if(m.seat!==me.seat){sfx.chat();if($('chatSheet').classList.contains('hide')){unread++;renderUnread();}}
  if(!$('chatSheet').classList.contains('hide')){renderMsgs();$('msgs').scrollTop=1e6;}}
function renderUnread(){$('unread').textContent=unread;$('unread').classList.toggle('hide',!unread);}
function renderMsgs(){
  $('msgs').innerHTML=msgs.length?msgs.map(m=>`<div class="msg ${m.seat===me.seat?'me':''}" style="--c:${COLORS[m.seat]}"><b>${m.seat===me.seat?'إنت':esc(room.seats[m.seat]?.name)}</b>${esc(m.text)}</div>`).join('')
    :'<p class="empty">مفيش رسايل لسه. قول حاجة لصحابك 👋</p>';}

// ================= win =================
function showWin(){
  if(!$('win').classList.contains('hide'))return;
  const won=view.winner===me.seat%2,key=room.id+':'+room.version;
  if(!acct&&stats.last!==key&&!room.seats[me.seat]?.away){stats.games++;if(won)stats.wins++;stats.last=key;LS.set('jk_stats',stats);}
  const rw=view.rewards?.[me.seat];$('winR').classList.toggle('hide',!rw);if(rw)$('winR').innerHTML=typeof rw==='number'?`+${rw} 🪙`:`+${rw.coins} 🪙 · +${rw.xp} XP${rw.levelUp?`<br>🎉 وصلت مستوى ${rw.level}!`:''}`;if(acct)refreshAcct();
  $('winT').textContent=won?'كسبتوا! 🏆':'خسرتوا 😅';
  $('winP').textContent=(won?'إنت وشريكك دخّلتوا الحجارة الـ٨ الأول.':'الفريق التاني سبقكم المرة دي.')+(acct?'':` · رصيدك: ${stats.wins} فوز من ${stats.games}`);
  $('again').classList.toggle('hide',!!room.seats[me.seat]?.away);
  $('win').classList.remove('hide');
  if(won){sfx.win();for(let k=0;k<70;k++){const c=document.createElement('div');c.className='confetti';
    c.style.left=Math.random()*100+'vw';c.style.background=COLORS[k%4];c.style.animationDuration=(1.8+Math.random()*1.8)+'s';c.style.animationDelay=Math.random()*.6+'s';
    document.body.appendChild(c);setTimeout(()=>c.remove(),4500);}}
  else sfx.lose();}
$('again').onclick=async()=>{$('again').disabled=true;try{await api({action:'rematch',code:me.code,token:me.token});$('win').classList.add('hide');}catch(e){$('winP').textContent=e.message;}$('again').disabled=false;};

// ================= shared with pages.js =================
window.APP={sb,api,sheet,esc,face,show,setAcct,renderHome,refreshAcct,sfx,openAuth,okMsg:t=>okMsg(t),
  go:kind=>go(kind,$(kind==='quick'?'quickBtn':'botsBtn')),seatEl:rel=>(me.seat+rel)%4,
  join:code=>{$('codeIn').value=code;go('join',$('joinBtn'));},get acct(){return acct},get me(){return me},get room(){return room}};

// ================= boot =================
renderMute();renderHome();refreshAcct();
(async()=>{
  if(authReturn){
    const q=new URLSearchParams(location.hash.slice(1)+'&'+location.search.slice(1));
    try{const{data}=await sb.auth.getSession();if(data.session)await finishSocial(data.session);else if(q.get('error_description'))$('homeErr').textContent=authMsg(q.get('error_description'));}catch{}
    try{history.replaceState(null,'',location.pathname)}catch{}}
  const saved=LS.get('jk_session',null);
  if(saved&&(!location.hash||location.hash==='#'+saved.code))enter(saved).catch(()=>leave());else show('home');
  window.onBoot?.();
})();
}
