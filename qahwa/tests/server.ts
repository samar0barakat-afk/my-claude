import { handle as tawlaHandle } from "./tawla_fn.ts"; import { handle as dominoHandle } from "./domino_fn.ts"; import { handle as cardsHandle } from "./cards_fn.ts"; import { handle as socialHandle } from "./social_fn.ts"; const media:any={};
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
import { handle } from "./fn.ts"; import { handle as metaHandle } from "./meta_fn.ts"; import { db, authUsers } from "./mock.mjs";
authUsers["tok-mail"]={id:"u-mail",email:"samar.b@gmail.com",app_metadata:{provider:"email"},user_metadata:{}};
authUsers["tok-phone"]={id:"u-phone",phone:"201001234567",app_metadata:{provider:"phone"},user_metadata:{}};
const ROOT="/home/claude/jk/v2"; const chats:any={};
const types:any={".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".png":"image/png",".webmanifest":"application/manifest+json",".svg":"image/svg+xml"};
http.createServer(async(req,res)=>{
  const u=new URL(req.url!,"http://x"); const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*"};
  if(req.method==="OPTIONS"){res.writeHead(200,cors);return res.end();}
  const chunks:any[]=[];await new Promise<void>(r=>{req.on("data",c=>chunks.push(c));req.on("end",()=>r());});const bodyBuf=Buffer.concat(chunks);const body=bodyBuf.toString();
  if(u.pathname==="/functions/v1/game"||u.pathname==="/functions/v1/meta"||u.pathname==="/functions/v1/tawla"||u.pathname==="/functions/v1/domino"||u.pathname==="/functions/v1/cards"||u.pathname==="/functions/v1/social"){const H=u.pathname.endsWith("meta")?metaHandle:u.pathname.endsWith("social")?socialHandle:u.pathname.endsWith("domino")?dominoHandle:u.pathname.endsWith("cards")?cardsHandle:u.pathname.endsWith("tawla")?tawlaHandle:handle;
    try{const d=await H(JSON.parse(body));res.writeHead(200,{...cors,"Content-Type":"application/json"});res.end(JSON.stringify(d));}
    catch(e:any){res.writeHead(e?.constructor?.name==="UserError"?400:500,{...cors,"Content-Type":"application/json"});res.end(JSON.stringify({error:e.message}));if(e?.constructor?.name!=="UserError")console.error(e);}
    return;}
  if(u.pathname.startsWith("/mockmedia/")){if(req.method==="POST"){media[u.pathname]={type:req.headers["content-type"],body:bodyBuf};res.writeHead(200,cors);return res.end("{}");}const m=media[u.pathname];if(!m){res.writeHead(404);return res.end();}res.writeHead(200,{"Content-Type":m.type});return res.end(m.body);}
  if(u.pathname==="/mockrole"){const p=(db as any).profiles.find((x:any)=>x.username===u.searchParams.get("u"));if(p)p.role=u.searchParams.get("r");res.writeHead(200,cors);return res.end("{}");}
  if(u.pathname==="/auth/v1/settings"){res.writeHead(200,{...cors,"Content-Type":"application/json"});return res.end(JSON.stringify({external:{google:true,phone:true,email:true}}));}
  if(u.pathname==="/mockroom"){const r=(db as any)[u.searchParams.get("t")||"rooms"].find((x:any)=>x.code===u.searchParams.get("code"));res.writeHead(200,{...cors,"Content-Type":"application/json"});return res.end(JSON.stringify(r??null));}
  if(u.pathname==="/mockchat"){const code=u.searchParams.get("code")||JSON.parse(body||"{}").code;chats[code]??=[];
    if(req.method==="POST"){chats[code].push(JSON.parse(body).payload);res.writeHead(200,cors);return res.end("{}");}
    res.writeHead(200,{...cors,"Content-Type":"application/json"});return res.end(JSON.stringify(chats[code]));}
  if(u.pathname==="/mockfn"){ // test helper: expire the current turn
    const s=db.room_secrets[0]; if(s?.game){s.game.deadline=Date.now()-5000;} res.writeHead(200,cors);return res.end("{}");}
  let p=path.join(ROOT,u.pathname==="/"?"index.html":u.pathname);
  if(!fs.existsSync(p)){res.writeHead(404);return res.end();}
  res.writeHead(200,{"Content-Type":types[path.extname(p)]||"application/octet-stream"});fs.createReadStream(p).pipe(res);
}).listen(8787,()=>console.log("listening"));
