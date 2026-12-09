{
// Table voice chat: each player who turns the mic on connects straight to the others (WebRTC mesh, up to 4).
// Signalling rides a Supabase broadcast channel per room; the lower seat always makes the offer.
const A=window.APP,$=id=>document.getElementById(id);
const ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']}]};
let on=false,micOff=false,stream=null,ch=null,code=null,seat=-1,beat=null;
const peers={}; // seat -> {pc, audio, seen}
const send=p=>{try{ch?.send({type:'broadcast',event:'v',payload:{...p,from:seat}});}catch{}};

function audioFor(s){const p=peers[s];if(!p)return;if(!p.audio){p.audio=new Audio();p.audio.autoplay=true;p.audio.playsInline=true;}
  p.audio.muted=!!window.isMuted?.(A.room?.seats?.[s]);return p.audio;}
function close(s){const p=peers[s];if(!p)return;try{p.pc.close();}catch{}if(p.audio){p.audio.srcObject=null;}delete peers[s];paint();}
function peer(s){
  if(peers[s])return peers[s];
  const pc=new RTCPeerConnection(ICE),p={pc,seen:Date.now()};peers[s]=p;
  stream.getTracks().forEach(t=>pc.addTrack(t,stream));
  pc.onicecandidate=e=>{if(e.candidate)send({k:'ice',to:s,d:e.candidate.toJSON()});};
  pc.ontrack=e=>{const a=audioFor(s);a.srcObject=e.streams[0];a.play?.().catch(()=>{});paint();};
  pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(pc.connectionState))close(s);paint();};
  return p;}
async function call(s){const p=peer(s);const o=await p.pc.createOffer();await p.pc.setLocalDescription(o);send({k:'offer',to:s,d:o});}

async function onMsg(m){
  if(!on||!m||m.from===seat||m.from==null)return;
  const s=+m.from;if(!(s>=0&&s<4))return;
  if(m.k==='hi'){if(peers[s]){peers[s].seen=Date.now();return;}if(seat<s)call(s).catch(()=>{});else send({k:'hi'});return;}
  if(m.k==='bye'){close(s);return;}
  if(m.to!==seat)return;
  try{
    if(m.k==='offer'){if(peers[s]&&peers[s].pc.signalingState!=='stable')close(s);const p=peer(s);p.seen=Date.now();
      await p.pc.setRemoteDescription(m.d);const a=await p.pc.createAnswer();await p.pc.setLocalDescription(a);send({k:'answer',to:s,d:a});}
    else if(m.k==='answer'){const p=peers[s];if(p&&p.pc.signalingState==='have-local-offer')await p.pc.setRemoteDescription(m.d);}
    else if(m.k==='ice'){const p=peers[s];if(p)await p.pc.addIceCandidate(m.d).catch(()=>{});}
  }catch(e){console.warn('voice',e);}}

async function start(){
  const me=A.me;if(!me)return;
  if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection){A.okMsg('الموبايل ده مش بيدعم الشات الصوتي');return;}
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});}
  catch{A.okMsg('🎙️ محتاجين إذن الميكروفون عشان تتكلم');return;}
  on=true;micOff=false;code=me.code;seat=me.seat;
  ch=A.sb.channel('room-'+code+'-v').on('broadcast',{event:'v'},({payload})=>onMsg(payload)).subscribe();
  send({k:'hi'});
  beat=setInterval(()=>{if(!A.me||A.me.code!==code){stop();return;}send({k:'hi'});
    for(const s in peers){peers[s].audio&&(peers[s].audio.muted=!!window.isMuted?.(A.room?.seats?.[s]));if(Date.now()-peers[s].seen>15000)close(+s);}},4000);
  A.okMsg('🎙️ الصوت شغال · دوسة تقفل المايك، ودوسة طويلة تقفل الصوت');paint();}
function stop(){
  if(!on)return;send({k:'bye'});on=false;clearInterval(beat);
  for(const s in peers)close(+s);
  stream?.getTracks().forEach(t=>t.stop());stream=null;
  if(ch){try{A.sb.removeChannel(ch);}catch{}ch=null;}paint();}
function toggleMic(){if(!stream)return;micOff=!micOff;stream.getAudioTracks().forEach(t=>t.enabled=!micOff);paint();}

function paint(){
  const b=$('voiceBtn');if(!b)return;
  $('voiceIc').textContent=micOff&&on?'🔇':'🎙️';b.classList.toggle('live',on&&!micOff);b.classList.toggle('off',on&&micOff);
  b.setAttribute('aria-label',!on?'شغّل الصوت':micOff?'المايك مقفول':'المايك شغال');
  const n=Object.values(peers).filter(p=>p.pc.connectionState==='connected'||p.audio?.srcObject).length;
  $('voiceN').textContent=n;$('voiceN').classList.toggle('hide',!on||!n);
  const me=A.me;if(!me)return;
  for(let rel=1;rel<4;rel++){const s=(me.seat+rel)%4,el=$('av'+rel);if(el)el.classList.toggle('talking',!!peers[s]);}}

// first tap turns voice on; while on, a tap mutes/unmutes the mic and a long press leaves voice
let press=null;
$('voiceBtn').addEventListener('pointerdown',()=>{press=setTimeout(()=>{press='long';stop();},700);});
$('voiceBtn').addEventListener('click',()=>{if(press==='long'){press=null;return;}clearTimeout(press);press=null;
  if(!on)start();else toggleMic();});
window.addEventListener('pagehide',stop);
window.voiceStop=stop;window.voiceOn=s=>!!peers[s];
setInterval(()=>{if(on&&(!A.me||A.me.code!==code))stop();},2000);
}
