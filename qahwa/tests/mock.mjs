export const db={rooms:[],room_secrets:[],profiles:[],sessions:[],player_missions:[],friendships:[],dms:[],invites:[],reports:[],weekly:[],prizes:[],clubs:[],club_msgs:[],tourney:[],tawla_rooms:[],tawla_secrets:[],domino_rooms:[],domino_secrets:[],cards_rooms:[],cards_secrets:[],stories:[]};
export const authUsers={};
let seq=1;
const defaults={rooms:()=>({id:crypto.randomUUID(),created_at:new Date().toISOString(),public:false,starts_at:null,version:0,speed:'normal',mode:'classic',stake:0,status:'lobby',state:{},seats:[null,null,null,null]}),
 room_secrets:()=>({tokens:[null,null,null,null],game:null,version:0}),
 profiles:()=>({bio:'',privacy:'friends',role:'user',inbox:crypto.randomUUID().slice(0,12),id:crypto.randomUUID(),avatar:'🙂',coins:1000,wins:0,games:0,last_daily:null,xp:0,kills:0,owned:['theme:red','frame:none'],equipped:{theme:'red',frame:'none'},last_seen:null,photo:null}),
 sessions:()=>({}),player_missions:()=>({progress:0,claimed:false}),friendships:()=>({created_at:new Date().toISOString()}),
 dms:()=>({id:seq++,created_at:new Date(Date.now()+seq).toISOString(),read:false}),invites:()=>({id:seq++,created_at:new Date().toISOString()}),reports:()=>({id:seq++,created_at:new Date().toISOString()}),weekly:()=>({points:0,wins:0,games:0}),prizes:()=>({claimed:false}),
 clubs:()=>({id:crypto.randomUUID(),emblem:'🛡️',created_at:new Date().toISOString()}),club_msgs:()=>({id:seq++,created_at:new Date(Date.now()+seq).toISOString()}),tourney:()=>({games:0,points:0,joined_at:new Date().toISOString()}),tawla_rooms:()=>({id:crypto.randomUUID(),version:0,public:false,created_at:new Date().toISOString()}),tawla_secrets:()=>({}),domino_rooms:()=>({id:crypto.randomUUID(),version:0,public:false,state:null,created_at:new Date().toISOString()}),domino_secrets:()=>({game:null,version:0}),cards_rooms:()=>({id:crypto.randomUUID(),version:0,public:false,state:null,created_at:new Date().toISOString()}),cards_secrets:()=>({game:null,version:0}),stories:()=>({id:seq++,caption:'',status:'pending',views:0,reviewed_at:null,created_at:new Date().toISOString()})};
export const WEEK={v:''};
const lvl=x=>Math.floor((1+Math.sqrt(1+x/25))/2);
const today=()=>new Date(Date.now()+2*3600e3).toISOString().slice(0,10);
function bump(pid,k,n){let r=db.player_missions.find(x=>x.profile_id===pid&&x.day===today()&&x.key===k);if(!r){r={profile_id:pid,day:today(),key:k,progress:0,claimed:false};db.player_missions.push(r);}r.progress+=n;}
const RPC={
 finish_extra:a=>{const pts=(a.won?3:1)+a.k;let w=db.weekly.find(x=>x.week===WEEK.v&&x.pid===a.pid);if(!w){w={week:WEEK.v,pid:a.pid,points:0,wins:0,games:0};db.weekly.push(w);}w.points+=pts;w.wins+=a.won?1:0;w.games++;
   const t=db.tourney.find(x=>x.day===today()&&x.pid===a.pid&&x.games<5);if(t){t.games++;t.points+=pts;}return null;},
 join_tourney:a=>{if(db.tourney.some(x=>x.day===today()&&x.pid===a.pid))return false;const p=db.profiles.find(x=>x.id===a.pid);if(p.coins<a.fee)return false;p.coins-=a.fee;db.tourney.push({day:today(),pid:a.pid,games:0,points:0,joined_at:new Date().toISOString()});return true;},
 claim_prizes:a=>{const ps=db.prizes.filter(x=>x.pid===a.pid&&!x.claimed);ps.forEach(x=>x.claimed=true);const p=db.profiles.find(x=>x.id===a.pid);ps.forEach(x=>p.coins+=x.reward);return ps.map(({kind,period,rank,reward})=>({kind,period,rank,reward}));},
 create_club:a=>{const p=db.profiles.find(x=>x.id===a.pid);if(p.coins<a.fee||p.club_id)return null;if(db.clubs.some(c=>c.name===a.cname))throw {dup:1};const c={id:crypto.randomUUID(),name:a.cname,emblem:a.emb,owner:a.pid,created_at:new Date().toISOString()};db.clubs.push(c);p.coins-=a.fee;p.club_id=c.id;return c.id;},
 award_player:a=>{const p=db.profiles.find(x=>x.id===a.pid);if(p){p.coins+=a.won?100:20;p.wins+=a.won?1:0;p.games++;}return p?.coins},
 finish_player:a=>{const p=db.profiles.find(x=>x.id===a.pid);if(!p)return null;const gain=40+(a.won?60:0)+a.k*5,base=(a.won?100:20)+a.payout;const l0=lvl(p.xp),l1=lvl(p.xp+gain);let bonus=0;for(let g=l0+1;g<=l1;g++)bonus+=100*g;
   p.coins+=base+bonus;p.xp+=gain;p.games++;p.wins+=a.won?1:0;p.kills+=a.k;bump(p.id,'play5',1);if(a.won){bump(p.id,'win1',1);bump(p.id,'win3',1);}if(a.k)bump(p.id,'kill3',a.k);if(a.complex)bump(p.id,'complex1',1);
   return{coins:base+bonus,xp:gain,level:l1,levelUp:l1>l0,bonus};},
 pay_stake:a=>{const p=db.profiles.find(x=>x.id===a.pid);if(!p||p.coins<a.amt)return false;p.coins-=a.amt;return true;},
 claim_mission:a=>{const r=db.player_missions.find(x=>x.profile_id===a.pid&&x.day===today()&&x.key===a.k);if(!r||r.claimed||r.progress<a.target)return false;r.claimed=true;db.profiles.find(x=>x.id===a.pid).coins+=a.reward;return true;},
 buy_item:a=>{const p=db.profiles.find(x=>x.id===a.pid);if(!p||p.coins<a.price||p.owned.includes(a.item))return false;p.coins-=a.price;p.owned=[...p.owned,a.item];return true;},
};
// tiny PostgREST "or" parser: a.eq.X,b.eq.Y  /  and(x.eq.1,y.eq.2),and(...)
function orPred(expr){const parts=[];let d=0,cur='';for(const ch of expr){if(ch==='('){d++;}if(ch===')'){d--;}if(ch===','&&d===0){parts.push(cur);cur='';}else cur+=ch;}parts.push(cur);
 const one=t=>{if(t.startsWith('and(')){const inner=t.slice(4,-1).split(',').map(one);return r=>inner.every(f=>f(r));}const[k,op,...v]=t.split('.');const val=v.join('.');return r=>op==='eq'?String(r[k])===val:op==='neq'?String(r[k])!==val:op==='gte'?String(r[k])>=val:false;};
 const fs=parts.map(one);return r=>fs.some(f=>f(r));}
export function createClient(){return{
 storage:{from:(bk)=>({upload:async(p,b)=>({error:null,data:{path:p}}),remove:async()=>({error:null}),createSignedUploadUrl:async(p)=>({data:{token:'tok-'+p},error:null}),getPublicUrl:(p)=>({data:{publicUrl:bk==='media'?'http://localhost:8787/mockmedia/'+p:'https://x.supabase.co/storage/v1/object/public/avatars/'+p}})})},
 auth:{getUser:async(t)=>authUsers[t]?{data:{user:authUsers[t]},error:null}:{data:{user:null},error:{message:'bad'}}},
 rpc:async(fn,a)=>{try{return{data:RPC[fn](a),error:null}}catch(e){return{data:null,error:{message:'dup'}}}},
 from(t){let f=[],op=null,payload=null,ord=[],lim=null,head=false,cnt=false;
 const q={select(c,o){if(o?.head)head=true;if(o?.count)cnt=true;return q},eq(k,v){f.push(r=>r[k]===v);return q},neq(k,v){f.push(r=>r[k]!==v);return q},gte(k,v){f.push(r=>r[k]>=v);return q},in(k,vs){f.push(r=>vs.includes(r[k]));return q},ilike(k,v){const n=v.replace(/%/g,'').toLowerCase();f.push(r=>String(r[k]).toLowerCase().includes(n));return q},
 or(e){f.push(orPred(e));return q},order(k,o){ord.push([k,o?.ascending===false?-1:1]);return q},limit(n){lim=n;return q},
 insert(p){op='ins';payload=p;return q},update(p){op='upd';payload=p;return q},delete(){op='del';return q},
 maybeSingle(){return run(1)},single(){return run(1)},then(res,rej){return run(0).then(res,rej)}};
 async function run(one){const m=()=>db[t].filter(r=>f.every(p=>p(r)));
  if(op==='ins'){if(t==='profiles'&&db.profiles.some(x=>x.username===payload.username))return{data:null,error:{message:'dup'}};const r={...defaults[t](),...structuredClone(payload)};db[t].push(r);return{data:structuredClone(r),error:null}}
  if(op==='upd'){const ms=m();ms.forEach(r=>Object.assign(r,structuredClone(payload)));return{data:one?structuredClone(ms[0]):structuredClone(ms),error:null}}
  if(op==='del'){const ms=m();db[t]=db[t].filter(r=>!ms.includes(r));if(t==='rooms')db.room_secrets=db.room_secrets.filter(s=>db.rooms.some(r=>r.id===s.room_id));return{data:null,error:null}}
  let ms=m();for(const[k,d]of ord.slice().reverse())ms=ms.slice().sort((a,b)=>(a[k]>b[k]?1:a[k]<b[k]?-1:0)*d);if(lim)ms=ms.slice(0,lim);
  if(head)return{data:null,count:ms.length,error:null};
  return{data:one?structuredClone(ms[0]??null):structuredClone(ms),count:cnt?ms.length:null,error:null}}
 return q;}}}
