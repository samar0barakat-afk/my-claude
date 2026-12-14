{
// Card tables: trix, tarneeb, basra and hand share this page. The server sends what each player may do
// (legal actions with labels), so the page only draws cards, the table and the buttons.
const A=window.APP,$=id=>document.getElementById(id),esc=A.esc,face=A.face;
const FN='https://igjqmkvhjvmbnpneuwnw.supabase.co/functions/v1/'+(window.CARDS_FN||'cards'),KEY='sb_publishable_o8ElhqMlRUXer2Y9HToCUg_TFpf8qBl';
const LSget=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch{return d;}};
const LSset=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function api(body){
  const r=await fetch(FN,{method:'POST',headers:{'Content-Type':'application/json',apikey:KEY},body:JSON.stringify(body)});
  const d=await r.json().catch(()=>({error:'السيرفر مردّش، جرّب تاني.'}));
  if(!r.ok||d.error)throw new Error(d.error||'حصلت مشكلة.');return d;}

const GAMES={trix:{icon:'👑',name:'تركس',opts:[['mode','trix','فردي','كل واحد لنفسه، ٥ عقود'],['mode','complex','كومبلكس','فريقين، كومبلكس وتركس']]},
  tarneeb:{icon:'♠️',name:'طرنيب',opts:[]},
  basra:{icon:'🃏',name:'بصرة',opts:[['n',4,'٤ لاعيبة','فريقين'],['n',2,'٢ لاعيبة','واحد قصاد واحد']]},
  hand:{icon:'🎴',name:'هاند',opts:[]}};
const RULES={
  trix:['اللي معاه ٧ الكبة هو ملك أول مملكة. ٤ ممالك، وكل لاعب بياخد دوره ملك ويختار العقود بتاعته واحد واحد.','ملك الكبة: اللي ياخد الشايب ♥ عليه ‎-75. البنات: كل بنت ‎-25. الديناري: كل ديناري ‎-10. اللطوش: كل لمّة ‎-15.','اللي معاه الشايب أو بنت يقدر يدبّلها: اللي ياخدها يدفع الضعف، واللي دبّل ياخد نصهم.','تركس: بتنزّل الولد (J) وتكمّل عليه طالع ونازل. أول واحد يخلّص ‎+200 وبعده 150 و100 و50.','الكومبلكس: فرق، وكل العقود السلبية في توزيعة واحدة، وبعدها تركس.','لازم تلعب من نفس النقشة لو معاك.'],
  tarneeb:['فريقين، إنت وشريكك قصاد بعض. كل واحد معاه ١٣ ورقة.','المزايدة من ٧ لـ ١٣ لمّة. اللي يزايد أعلى يختار الطرنيب ويبدأ.','لازم تلعب من نفس النقشة، ولو مش معاك تقدر تطرنب.','المزايدة بتلف لحد ما يفضل أعلى واحد، واللي يقول باس بيخرج منها.','لو فريقك جاب البيد بياخد لمّاته والفريق التاني ولا حاجة. لو وقع بيتخصم البيد والتانيين بياخدوا لمّاتهم.','كبوت (الـ١٣ لمّة): ‎+26 لو مزايد عليها، ‎+16 من غير مزايدة، ولو زايدت ١٣ ووقعت ‎-16.','أول فريق يوصل ٤١ يكسب.'],
  basra:['٤ ورق على الأرض و٤ في إيد كل واحد، ولما يخلصوا بيتوزّع ٤ تاني.','الورقة بتلمّ اللي زيها، والأرقام بتلمّ أي مجموعة مجموعها قدّها (الآص بواحد).','البنت والشايب بيلمّوا زيهم بس. الولد بيكنس الأرض كلها، و٧ الديناري (الكومي) كمان.','لو لمّيت الأرض كلها بغير الولد تبقى بصرة ‎+10.','الكومي بيعمل بصرة بس لو الأرض ١٠ ورق أو أقل ومفيهاش بنت ولا شايب.','آخر الكوتشينة: اللي معاه ورق أكتر (٢٧ أو أكتر) ‎+30، ولو ٢٦ و٢٦ الـ30 بتترحّل للدور الجاي.','كل ولد وكل آص ‎+1، و٢ السباتي ‎+2، و١٠ الديناري ‎+3.','أول واحد يوصل ١٢١ يكسب.'],
  hand:['كوتشينتين و٢ جوكر. كل واحد ١٤ ورقة، واللي بيبدأ ١٥.','في دورك: اسحب أو خد الورقة المرمية (لازم تنزّلها في نفس الدور)، نزّل لو تقدر، وبعدين ارمي ورقة.','أول نزول لازم يبقى ٥١ نقطة على الأقل. المجموعات: ٣ أو ٤ من نفس الرقم بنقشات مختلفة، أو ٣ ورا بعض من نفس النقشة.','بعد ما تنزل تقدر تزوّد على أي مجموعة على الترابيزة.','اللي يخلّص ورقه ياخد ‎-30. الباقيين بيدفعوا اللي في إيدهم (الآص ١١ والجوكر ١٥)، واللي مانزلش ١٠٠.','لو خلّصت مرة واحدة من غير ما تنزل قبلها ومن غير ما تزوّد على حد تبقى هاند: ‎-60 ليك والحساب دبل على الباقيين.','٥ أدوار، والأقل نقط يكسب.']};

// ---------- home: picker buttons, options, and the home buttons open card tables ----------
const pick=$('gamePick');
pick.insertAdjacentHTML('beforeend',Object.entries(GAMES).map(([g,v])=>`<button data-g="${g}">${v.icon} ${v.name}</button>`).join(''));
const opt=document.createElement('div');opt.className='domopt modes';opt.id='cardOpt';pick.parentNode.insertBefore(opt,pick.nextSibling);
let optv=LSget('jk_card_opts',{mode:'trix',n:4});
const cur=()=>LSget('jk_game','jackaroo');
function paintOpt(){const g=GAMES[cur()];pick.querySelectorAll('[data-g]').forEach(b=>b.classList.toggle('on',b.dataset.g===cur()));
  opt.classList.toggle('hide',!g||!g.opts.length);
  if(g){opt.innerHTML=g.opts.map(([k,v,t,d])=>`<button data-k="${k}" data-v="${v}" class="${optv[k]===v?'on':''}">${t}<small>${d}</small></button>`).join('');
    $('botsBtn').firstChild.textContent=`🤖 ${g.name} ضد البوتات`;}}
opt.onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;optv[k]=k==='n'?+b.dataset.v:b.dataset.v;LSset('jk_card_opts',optv);paintOpt();};
pick.addEventListener('click',()=>setTimeout(paintOpt,0));setTimeout(paintOpt,0);
document.addEventListener('click',e=>{
  if(!GAMES[cur()])return;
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
  try{const d=await api(id==='joinBtn'?{...w,action:'join',code}:{...w,action:id==='quickBtn'?'quick':'create',game:cur(),mode:optv.mode,n:optv.n,bots:id==='botsBtn'});
    await enter(d);}catch(err){$('homeErr').textContent=err.message;}
  btn.disabled=false;}

// ---------- page ----------
const sec=document.createElement('section');sec.id='cards';sec.className='hide';
sec.innerHTML=`<div class="bar"><button class="ib" id="cdLeave" aria-label="خروج">✕</button><span class="room" id="cdCode"></span><button class="ib" id="cdRules" aria-label="القوانين">؟</button></div>
<div class="cdscore" id="cdScore"></div>
<div class="cdtitle" id="cdTitle"></div>
<div class="cdtable" id="cdTable"><div class="cdseat r2" id="cdS2"></div><div class="cdseat r3" id="cdS3"></div><div class="cdmid" id="cdMid"></div><div class="cdseat r1" id="cdS1"></div></div>
<div class="cdrows" id="cdRows"></div>
<div class="status" id="cdStatus"></div>
<div class="cdacts" id="cdActs"></div>
<div class="twp me" id="cdMe"></div>
<div class="cdhand" id="cdHand"></div>
<div class="twbtns"><button class="btn alt hide" id="cdBack">✋ رجّعني للعب</button></div>
<div class="twlobby hide" id="cdLobby"><div class="panel"><p class="label" id="cdLobbyTitle">كود الترابيزة</p><div class="code" id="cdLobbyCode"></div><div class="dmseats" id="cdSeats"></div><p class="label" id="cdLobbyNote"></p>
 <button class="btn" id="cdStart">▶ ابدأ (والكراسي الفاضية للبوتات)</button><button class="btn alt" id="cdShare">📨 ابعت الدعوة</button></div></div>
<div class="cdtoast hide" id="cdToast"></div>
<div class="win hide" id="cdWin"><div class="box"><h2 id="cdWinT"></h2><p id="cdWinP"></p><p class="reward hide" id="cdWinR"></p><button class="btn" id="cdAgain">ماتش جديد</button><button class="btn ghost" id="cdHome">الصفحة الرئيسية</button></div></div>`;
document.querySelector('.wrap').appendChild(sec);
const rules=document.createElement('div');rules.className='sheet-bg hide';rules.id='cdRulesSheet';
rules.innerHTML=`<div class="sheet rules" role="dialog" aria-label="القوانين"><h3 id="cdRulesT"></h3><ul id="cdRulesL"></ul><button class="btn ghost" data-close>تمام</button></div>`;
document.body.appendChild(rules);
rules.addEventListener('click',e=>{if(e.target===rules||e.target.closest('[data-close]'))rules.classList.add('hide');});
$('cdRules').onclick=()=>{const g=room?.game;$('cdRulesT').textContent='إزاي تلعب '+(GAMES[g]?.name||'');$('cdRulesL').innerHTML=(RULES[g]||[]).map(x=>`<li>${x}</li>`).join('');rules.classList.remove('hide');};

let floorSeen=new Set(),gone='',seenTk=new Set(),me=null,room=null,view=null,hand=[],legal=[],chan=null,poll=null,busy=false,anim=false,asked=0,shownWin='',seenSeq=0,queue=Promise.resolve(),choice=null,bubbles={};
function showPage(on){
  document.querySelectorAll('.wrap > section').forEach(s=>s.classList.toggle('hide',s!==sec||!on));
  $('tabbar').classList.toggle('hide',on);document.body.classList.toggle('withtabs',!on);
  if(!on)A.show('home');window.scrollTo(0,0);}
async function enter(d){
  me={code:d.code,token:d.token,seat:d.seat};LSset('jk_cards',me);room=null;view=null;hand=[];legal=[];shownWin='';seenSeq=0;choice=null;
  $('cdLobbyCode').textContent=me.code;
  if(chan)A.sb.removeChannel(chan);
  chan=A.sb.channel('cards-'+me.code).on('postgres_changes',{event:'UPDATE',schema:'public',table:'cards_rooms',filter:'code=eq.'+me.code},p=>enqueue(p.new)).subscribe();
  clearInterval(poll);poll=setInterval(refresh,4000);
  showPage(true);await refresh();}
async function refresh(){if(!me)return;
  const{data,error}=await A.sb.from('cards_rooms').select('*').eq('code',me.code).maybeSingle();
  if(error)return;if(!data){exit();$('homeErr').textContent='الترابيزة اتقفلت.';return;}enqueue(data);}
const enqueue=r=>{queue=queue.then(()=>onRoom(r)).catch(e=>console.error(e));};
function exit(){LSset('jk_cards',null);me=null;room=null;view=null;if(chan)A.sb.removeChannel(chan);chan=null;clearInterval(poll);$('cdWin').classList.add('hide');showPage(false);}
const N=()=>room?.n||4,rel=s=>{const r=(s-me.seat+N())%N();return N()===2&&r===1?2:r;};
const teamsMode=()=>room.game==='tarneeb'||(room.game==='basra'&&N()===4)||(room.game==='trix'&&room.opts?.mode==='complex');
const nm=s=>s===me.seat?'إنت':(room.seats[s]?.name||'');
const names=t=>esc(String(t||'')).replace(/[{]s([0-9])[}]/g,(_,s)=>esc(nm(+s)));

async function onRoom(r){
  if(!me||(room&&r.version<room.version))return;
  const newer=!room||r.version>room.version;room=r;
  $('cdCode').innerHTML=(GAMES[r.game]?.icon||'')+' '+(GAMES[r.game]?.name||'')+' · <bdi>'+esc(me.code)+'</bdi>';
  if(r.status==='lobby'){view=null;render();return;}
  if(!newer&&view){render();return;}
  try{const h=await api({action:'hand',code:me.code,token:me.token});hand=h.hand;legal=h.legal;}catch(e){if(/مش قاعد/.test(e.message)){exit();return;}}
  const S=r.state;choice=null;
  const steps=(S.frames||[]).filter(f=>f.ev?.seq>seenSeq);
  if(view&&steps.length&&seenSeq){anim=true;
    for(const f of steps){view={...view,...f};const e=f.ev;
      if(e.k==='say'||(e.k==='card'&&e.text))say(e.s,e.text);
      render();
      if(e.k==='card')A.sfx.card();
      if(e.k==='end'){await toast(e.text);continue;}
      if(e.k==='take'){await sleep(650);$('cdMid').querySelectorAll('.tk').forEach(x=>x.classList.add('go','to'+rel(e.s)));A.sfx.step();await sleep(400);gone=(view.trick||[]).map(p=>p.s+p.c).join();seenTk.clear();continue;}
      await sleep(e.s===me.seat?250:550);}
    anim=false;}
  if(!me)return; // left the table while the moves were playing
  const last=(S.frames||[]).reduce((m,f)=>Math.max(m,f.ev?.seq||0),0);seenSeq=Math.max(seenSeq,last,S.ev?.seq||0);
  const was=view&&view.cur===me.seat;view=S;render();
  if(myTurn()&&!was){A.sfx.turn();try{navigator.vibrate?.(60)}catch{}}}
const myTurn=()=>!!(view&&room&&!view.over&&!anim&&!busy&&view.cur===me.seat&&legal.length&&!room.seats[me.seat]?.bot);
function say(s,text){if(s==null||!text)return;bubbles[s]={text,until:Date.now()+2200};}
function toast(text){return new Promise(res=>{const t=$('cdToast');
  const sc=(view.scores||[]).map(x=>`${x.seats.map(nm).map(esc).join(' و ')}: <b>${x.v}</b>`).join(' · ');
  t.innerHTML=`<b>${names(text)}</b><small>${sc}</small>`;t.classList.remove('hide');A.sfx.safe();
  setTimeout(()=>{t.classList.add('hide');res();},2600);});}

// ---------- drawing ----------
const RN=c=>{const r=c.split('.')[0][0];return r==='T'?'10':r;},SU=c=>c.split('.')[0][1],SN={S:'♠',H:'♥',D:'♦',C:'♣'};
function card(c,cls=''){
  if(!c)return'';
  if(c[0]==='*')return`<span class="pc joker ${cls}"><i>🃏</i></span>`;
  const red=SU(c)==='H'||SU(c)==='D';
  return`<span class="pc ${red?'red':''} ${cls}"><b>${RN(c)}</b><i>${SN[SU(c)]}︎</i></span>`;}
function seatBox(s){
  const p=room.seats[s]||{},st=view,turn=st.cur===s&&!st.over,b=bubbles[s]&&bubbles[s].until>Date.now()?bubbles[s].text:'';
  const mate=teamsMode()&&rel(s)===2;
  return`<div class="cdp${turn?' turn':''}${mate?' mate':''}" data-s="${s}"><span class="mini-av" data-fr="${esc(p.frame||'none')}">${face(p)}</span><b>${esc(p.name||'')}${p.bot&&!p.away?' 🤖':''}</b><small>${mate?'🤝 ':''}${st.counts?.[s]??0} ورقة${st.king===s?' · 👑':''}</small>${b?`<span class="dmsay">${names(b)}</span>`:''}</div>`;}
function render(){
  if(!me||!room)return;
  const lobby=room.status==='lobby',st=view;
  $('cdLobby').classList.toggle('hide',!lobby);
  for(const id of['cdScore','cdTitle','cdTable','cdRows','cdStatus','cdActs','cdMe','cdHand'])$(id).classList.toggle('hide',lobby);
  if(lobby)return renderLobby();
  if(!st)return;
  const n=N();
  // scores: teams as "we / they", single players by name
  $('cdScore').innerHTML=(st.scores||[]).map(x=>{const mine=x.seats.includes(me.seat);
    const label=x.seats.length>1?(mine?'إحنا':'هُمّا'):esc(nm(x.seats[0]));
    return`<span class="${mine?'us':''}">${label} <b>${x.v}</b></span>`;}).join('')+(st.target?`<span class="lim">لحد ${st.target}</span>`:st.low?'<span class="lim">الأقل يكسب</span>':'');
  $('cdTitle').innerHTML=`<b>${names(st.title)}</b>${(st.info||[]).map(x=>`<small>${names(x)}</small>`).join('')}`;
  // seats around the table
  for(const r of[1,2,3]){const el=$('cdS'+r);const s=(me.seat+r)%n;
    const show=n===4||(n===2&&r===2);el.classList.toggle('hide',!show);if(show)el.innerHTML=seatBox(n===2?(me.seat+1)%2:s);}
  // middle: the trick, or the last card played, or the hand game's pile
  let mid='';
  // basra's floor and the trix layout live in the middle of the table; hand's groups go under it
  const inMid=room.game==='basra'||room.game==='trix';
  const was=floorSeen;floorSeen=new Set((st.rows||[]).flatMap(r=>r.cards));
  if(inMid&&(st.rows||[]).length)mid+=`<div class="cdfloor">${st.rows.map(r=>`<div>${room.game==='trix'?`<b>${esc(r.label)}</b>`:''}${r.cards.map(c=>card(c,'sm'+(was.size&&!was.has(c)?' new':''))).join('')}</div>`).join('')}</div>`;
  if(!(st.trick||[]).length)seenTk.clear();
  const tkKey=(st.trick||[]).map(p=>p.s+p.c).join();
  if(room.game!=='basra'&&!(st.trickWon!=null&&tkKey===gone))for(const p of st.trick||[]){const k=p.s+':'+p.c,nw=!seenTk.has(k);seenTk.add(k);mid+=`<div class="tk r${rel(p.s)}${st.trickWon===p.s?' won':''}${nw?' new':''}">${card(p.c)}</div>`;}
  if(room.game==='hand'){mid+=`<div class="cdpile"><span class="pc back"><small>${st.deck}</small></span>${st.pile?card(st.pile):'<span class="pc empty"></span>'}</div>`;}
  if(st.trump)mid+=`<div class="cdtrump ${st.trump==='H'||st.trump==='D'?'red':''}">${SN[st.trump]}︎</div>`;
  $('cdMid').innerHTML=mid;
  const rows=inMid?[]:(st.rows||[]);
  $('cdRows').innerHTML=rows.map(r=>`<div class="cdrow"><b>${names(r.label)}</b><span>${r.cards.map(c=>card(c,'sm')).join('')||'<em>فاضية</em>'}</span></div>`).join('');
  $('cdRows').classList.toggle('hide',!rows.length);
  // me and my cards
  const mp=room.seats[me.seat]||{},mine=myTurn();
  $('cdMe').innerHTML=`<span class="mini-av" data-fr="${esc(mp.frame||'none')}">${face(mp)}</span><div class="grow"><b>إنت</b><small>${hand.length} ورقة</small></div>${bubbles[me.seat]&&bubbles[me.seat].until>Date.now()?`<span class="dmsay">${names(bubbles[me.seat].text)}</span>`:''}${mine?'<span class="turnchip">دورك</span>':''}`;
  $('cdMe').classList.toggle('turn',mine);
  const byCard={};if(mine)for(const a of legal)if(a.c)(byCard[a.c]=byCard[a.c]||[]).push(a);
  const ov=hand.length>8?Math.min(26,Math.max(8,(hand.length*44-350)/(hand.length-1))):0;
  $('cdHand').style.setProperty('--ov',ov+'px');
  $('cdHand').innerHTML=hand.map(c=>`<button class="hc2${byCard[c]?' live':''}${mine&&!byCard[c]?' dead':''}${choice===c?' sel':''}" data-c="${c}" ${byCard[c]?'':'disabled'}>${card(c)}</button>`).join('');
  const btns=mine?(choice?(byCard[choice]||[]):legal.filter(a=>!a.c)):[];
  $('cdActs').innerHTML=btns.map(a=>`<button class="btn ${a.id.startsWith('d:')||a.id==='nod'||a.id==='pass'?'ghost':'alt'}" data-id="${esc(a.id)}">${names(a.label)}</button>`).join('')+(choice?'<button class="btn ghost" data-id="">إلغاء</button>':'');
  $('cdBack').classList.toggle('hide',!mp.away);
  let txt='';
  if(st.over)txt=(st.winners||[]).includes(me.seat)?'كسبت الماتش! 🏆':'الماتش خلص.';
  else if(busy)txt='بيتبعت...';
  else if(mine)txt=choice?'اختار تعمل إيه بالورقة دي:':legal.some(a=>a.c)?'دورك: اختار ورقة من اللي بتنوّر'+(legal.some(a=>!a.c)?' أو زرار':'')+'.':'دورك: اختار.';
  else if(st.cur===me.seat&&mp.away)txt='بوت بيلعب مكانك.';
  else if(st.cur===me.seat)txt='دورك…';
  else txt=st.cur!=null?`مستنيين ${esc(nm(st.cur))}...`:'';
  const hn=mine&&!choice?hint(st):'';
  $('cdStatus').innerHTML=txt+(hn?`<span class="cdhint">${hn}</span>`:'');$('cdStatus').classList.toggle('me',mine);
  if(st.over&&!anim&&shownWin!==room.id+':'+room.version)showWin();}

// A short line explaining why some cards are dark, or what this phase asks for (Jawaker shows the same kind of help).
function hint(st){
  const g=room.game,tr=st.trick||[],cards=legal.filter(a=>a.c).map(a=>a.c);
  if(g==='hand'){if(legal.some(a=>a.id==='draw'))return'اسحب ورقة، أو خد الورقة المرمية لو هتنزّلها في نفس الدور.';
    if(legal.some(a=>a.id==='down'))return'تقدر تنزّل دلوقتي، وبعدين ارمي ورقة.';return'ارمي ورقة عشان تخلّص دورك.';}
  if(g==='basra')return'الورقة بتلمّ اللي زيها أو أي مجموعة مجموعها قدّها. الولد بيكنس الأرض.';
  if(legal.some(a=>a.id&&a.id.startsWith('b:')))return'زايد أعلى من اللي قبلك، أو قول باس وتخرج من المزايدة.';
  if(legal.some(a=>a.id&&a.id.startsWith('t:')))return'اختار النقشة اللي معاك منها كتير وكبار.';
  if(legal.some(a=>a.id==='dbl'))return'لو دبّلت: اللي ياخد الورقة يدفع الضعف وإنت تكسب نصهم.';
  if(legal.some(a=>a.id&&a.id.startsWith('k:')))return'اختار العقد اللي يناسب ورقك.';
  if(legal.some(a=>a.id==='pass'))return'مالكش ورقة تنزل جنب اللي على الترابيزة، دوس باس.';
  if(tr.length&&cards.length<hand.length){const su=tr[0].c.split('.')[0][1];if(cards.every(c=>c.split('.')[0][1]===su))return`لازم تنزل ${SN[su]}︎ لأن معاك منها.`;}
  if(tr.length&&cards.length===hand.length&&g==='tarneeb'&&st.trump)return`مالكش ${SN[tr[0].c[1]]}︎: تقدر تطرنب بـ${SN[st.trump]}︎ أو ترمي أي ورقة.`;
  if(!tr.length&&cards.length<hand.length&&g==='trix')return'مينفعش تبدأ بالكبة وإنت معاك نقشات تانية.';
  return'';}
function renderLobby(){
  const S=room.seats,n=room.n,pub=!!room.public,host=me.seat===0&&!pub,g=GAMES[room.game];
  $('cdLobbyTitle').textContent=pub?`⚡ ${g.name} أونلاين`:'كود الترابيزة';
  $('cdLobbyCode').classList.toggle('hide',pub);$('cdShare').classList.toggle('hide',pub);$('cdStart').classList.toggle('hide',!host||n===2);
  const teams=teamsMode();
  $('cdSeats').innerHTML=S.map((s,i)=>`<div class="seat${s?'':' empty'}"><span class="f">${s?face(s):'⏳'}</span><div><b>${s?esc(s.name)+(i===me.seat?' (إنت)':''):'كرسي فاضي'}</b><small>${teams?(i%2===me.seat%2?'فريقك':'الفريق التاني'):''}</small></div></div>`).join('');
  if(pub){const left=Math.max(0,Math.ceil((new Date(room.starts_at).getTime()-Date.now())/1000));
    $('cdLobbyNote').textContent=left?`بندوّر على لاعيبة… اللعب هيبدأ بعد ${left} ثانية والكراسي الفاضية هيقعد فيها بوتات`:'بنبدأ…';
    if(!left&&asked!==room.version){asked=room.version;setTimeout(()=>{if(me&&room?.status==='lobby')api({action:'autostart',code:me.code,token:me.token}).catch(()=>{asked=0;});},me.seat*300);}}
  else $('cdLobbyNote').textContent=n===2?'ابعت الكود لصاحبك، واللعب هيبدأ أول ما يدخل.':host?'ابعت الكود لصحابك، ولما تجهزوا دوس ابدأ.':'مستنيين صاحب الترابيزة يبدأ.';}

$('cdHand').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b||!myTurn())return;
  const c=b.dataset.c,acts=legal.filter(a=>a.c===c);if(!acts.length)return;
  if(acts.length===1&&room.game!=='hand')return send(acts[0].id); // in hand the card could be thrown or laid: ask
  choice=choice===c?null:c;render();});
$('cdActs').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(!b)return;if(!b.dataset.id){choice=null;render();return;}send(b.dataset.id);});
async function send(id){
  choice=null;busy=true;render();
  try{await api({action:'play',code:me.code,token:me.token,id});}catch(err){$('cdStatus').textContent=err.message;}
  busy=false;await refresh();
  // the same player may still be acting (e.g. drawing, then laying down in hand): ask for the new choices
  if(view&&view.cur===me.seat&&!anim){try{const h=await api({action:'hand',code:me.code,token:me.token});hand=h.hand;legal=h.legal;render();}catch{}}}

function showWin(){const st=view;shownWin=room.id+':'+room.version;const won=(st.winners||[]).includes(me.seat),rw=st.rewards?.[me.seat];
  $('cdWinT').textContent=won?'كسبت! 🏆':'خسرت 😅';
  $('cdWinP').innerHTML=(st.scores||[]).map(x=>`${x.seats.map(nm).map(esc).join(' و ')}: <b>${x.v}</b>`).join('<br>');
  $('cdWinR').classList.toggle('hide',!rw);if(rw)$('cdWinR').innerHTML=`+${rw.coins} 🪙 · +${rw.xp} XP`;
  $('cdAgain').classList.toggle('hide',!!room.seats[me.seat]?.away);
  $('cdWin').classList.remove('hide');won?A.sfx.win():A.sfx.lose();if(A.acct)A.refreshAcct();}
$('cdAgain').onclick=async()=>{try{await api({action:'rematch',code:me.code,token:me.token});$('cdWin').classList.add('hide');}catch(err){$('cdWinP').textContent=err.message;}};
$('cdHome').onclick=()=>{if(me)api({action:'leave',code:me.code,token:me.token}).catch(()=>{});exit();};
$('cdLeave').onclick=()=>{if(!confirm(room?.status==='playing'?'تخرج؟ بوت هيلعب مكانك.':'تخرج من الترابيزة؟'))return;if(me)api({action:'leave',code:me.code,token:me.token}).catch(()=>{});exit();};
$('cdBack').onclick=async()=>{try{await api({action:'back',code:me.code,token:me.token});}catch(err){$('cdStatus').textContent=err.message;}};
$('cdStart').onclick=async()=>{$('cdStart').disabled=true;try{await api({action:'start',code:me.code,token:me.token});}catch(err){$('cdLobbyNote').textContent=err.message;}$('cdStart').disabled=false;};
$('cdShare').onclick=async()=>{const text=`تعالى نلعب ${GAMES[room.game].name} على القهوة ☕ كود الترابيزة: ${me.code}`;
  try{if(navigator.share)await navigator.share({title:'القهوة',text,url:location.origin+'/'});else{await navigator.clipboard.writeText(text);$('cdShare').textContent='✓ اتنسخ';}}catch{}};

setInterval(()=>{if(!me||!room)return;if(room.status==='lobby'){if(room.public)renderLobby();return;}
  const st=view;if(!st||st.over||!st.deadline)return;
  const left=st.deadline-Date.now(),host=st.cur===me.seat?$('cdMe'):sec.querySelector(`.cdp[data-s="${st.cur}"]`);
  window.FEEL.clock(sec,host,st.deadline,30000,st.cur===me.seat&&!room.seats[me.seat]?.bot);
  if(left<-1500&&asked!==st.deadline){asked=st.deadline;api({action:'timeout',code:me.code,token:me.token}).catch(()=>{asked=0;});}},250);

const saved=LSget('jk_cards',null);
if(saved&&!LSget('jk_session',null)&&!LSget('jk_tawla',null)&&!LSget('jk_domino',null))setTimeout(()=>enter(saved).catch(()=>LSset('jk_cards',null)),400);
}
