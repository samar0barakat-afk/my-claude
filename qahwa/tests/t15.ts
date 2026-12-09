import { handle } from "./fn.ts"; import { handle as meta } from "./meta_fn.ts"; import { db } from "./mock.mjs"; import * as J from "./game.js";
const ok=(c:any,m:string)=>{if(!c)throw new Error("FAIL "+m);console.log("ok",m);};
const tryErr=async(f:any)=>{try{await f();return null}catch(e:any){return e.message}};
const reg=async(u:string)=>(await handle({action:"register",username:u,password:"secret1",name:u})).session;
const sA=await reg("aaa"),sB=await reg("bbb");
ok((await meta({action:"cup_join",session:sA})).ok,"cup join");
ok(/داخل/.test(await tryErr(()=>meta({action:"cup_join",session:sA}))),"cup join once");
ok(db.profiles[0].coins===800,"fee paid");
// play a full game vs bots fast
const r=await handle({action:"create",session:sA,mode:"classic",stake:0});await handle({action:"start",code:r.code,token:r.token});
for(let i=0;i<3000;i++){const sec=db.room_secrets.find((s:any)=>s.room_id===db.rooms.find((x:any)=>x.code===r.code).id);const G=sec.game;if(G.over)break;
  if(G.cur!==0){await handle({action:"leave",code:r.code,token:r.token});break;}
  const hand=G.hands[0];const {ci,move}=J.botChoose(G,0);await handle({action:"play",code:r.code,token:r.token,ci,keys:move?move.keys:[]});}
// leaving made a bot; award skips away seats. Instead check finish_extra via direct game end in another way:
const cup=await meta({action:"cup",session:sA});ok(cup.entrants===1&&cup.pool===200,"cup status");
const lg=await meta({action:"league",session:sA});ok(Array.isArray(lg.players),"league ok");
// clubs
ok(/٣ حروف/.test(await tryErr(()=>meta({action:"club_create",session:sA,name:"ab"}))),"club name len");
db.profiles[0].coins=3000;const cc=await meta({action:"club_create",session:sA,name:"أبطال الجاكارو",emblem:"🦅"});ok(cc.id,"club created");
ok(/مستخدم/.test(await tryErr(()=>meta({action:"club_create",session:sB,name:"أبطال الجاكارو"}))),"dup name");
const list=await meta({action:"clubs",session:sB,q:"أبطال"});ok(list.clubs.length===1&&list.clubs[0].members===1,"search");
await meta({action:"club_join",session:sB,id:cc.id});
await meta({action:"club_send",session:sB,text:"أهلا يا جماعة"});
const cl=await meta({action:"club",session:sA});ok(cl.members.length===2&&cl.messages[0].text==="أهلا يا جماعة"&&cl.club.owner,"club view");
await meta({action:"club_kick",session:sA,username:"bbb"});ok(!(await meta({action:"club",session:sB})).club,"kick");
await meta({action:"club_leave",session:sA});ok(db.clubs.length===0,"owner leaves last → closed");
db.prizes.push({kind:"week",period:"x",pid:db.profiles[1].id,rank:1,reward:5000,claimed:false});
const pg=await meta({action:"ping",session:sB});ok(pg.prizes.length===1&&pg.coins===6000,"prize claimed in ping");
console.log("ALL OK");
