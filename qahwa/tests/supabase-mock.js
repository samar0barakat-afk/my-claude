window.supabase={createClient(){return{
  channel(name){const tw=name.startsWith('tawla-'),dm=name.startsWith('domino-'),cd=name.startsWith('cards-'),code=tw?name.slice(6):dm?name.slice(7):cd?name.slice(6):name.slice(5),tq=tw?'&t=tawla_rooms':dm?'&t=domino_rooms':cd?'&t=cards_rooms':'';const ch={cbs:{},v:-1,seen:0,on(t,f,cb){ch.cbs[t]=cb;return ch;},
    subscribe(cb){if(cb)setTimeout(()=>cb('SUBSCRIBED'),50);ch.iv=setInterval(async()=>{try{
      const r=await(await fetch('/mockroom?code='+code+tq)).json();if(r&&r.version!==ch.v){ch.v=r.version;ch.cbs.postgres_changes&&ch.cbs.postgres_changes({new:r});}
      const m=await(await fetch('/mockchat?code='+code)).json();while(ch.seen<m.length){const p=m[ch.seen++];ch.cbs.broadcast&&ch.cbs.broadcast({payload:p});}
    }catch(e){}},300);return ch;},
    send(m){return fetch('/mockchat?code='+code,{method:'POST',body:JSON.stringify({code,payload:m.payload})});}};return ch;},
  auth:{_cb:null,onAuthStateChange(f){this._cb=f;return{data:{subscription:{unsubscribe(){}}}}},getSession:async()=>({data:{session:null}}),signOut:async()=>({error:null}),
    signInWithOAuth:async()=>({error:null}),signInWithOtp:async(o)=>(window.__otp=o,{error:null}),
    verifyOtp:async(o)=>o.token!=='123456'?{data:{},error:{message:'Token has expired or is invalid'}}:{data:{session:{access_token:o.phone?'tok-phone':'tok-mail'}},error:null}},
  storage:{from:()=>({uploadToSignedUrl:async(p,t,blob,o)=>{const r=await fetch('/mockmedia/'+p,{method:'POST',headers:{'Content-Type':o?.contentType||'application/octet-stream'},body:blob});return{error:r.ok?null:{message:'x'}};}})},
  removeChannel(ch){clearInterval(ch.iv);},
  from(t){return{select(){return{eq(k,code){return{maybeSingle:async()=>({data:await(await fetch('/mockroom?code='+code+'&t='+(t||'rooms'))).json(),error:null})};}};}};}
};}};
