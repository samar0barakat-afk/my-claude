import { handle } from "./fn.ts"; import { authUsers } from "./mock.mjs";
const err=async(p:any)=>{try{await p;return 'OK'}catch(e:any){return 'ERR '+e.message}};
authUsers.g1={id:'u-google',email:'samar.barakat@gmail.com',app_metadata:{provider:'google'},user_metadata:{full_name:'Samar B'}};
authUsers.e1={id:'u-email',email:'friend@yahoo.com',app_metadata:{provider:'email'},user_metadata:{}};
authUsers.p1={id:'u-phone',phone:'201001234567',app_metadata:{provider:'phone'},user_metadata:{}};
console.log('bad token', await err(handle({action:'social',access_token:'zzz'})));
const a:any=await handle({action:'social',access_token:'g1',avatar:'🦁'}); console.log('google new', a.created, a.profile);
const b:any=await handle({action:'social',access_token:'g1'}); console.log('google again same user', b.profile.username===a.profile.username, !b.created);
// existing password account links phone
const r:any=await handle({action:'register',username:'omar',password:'secret1'});
const l:any=await handle({action:'social',access_token:'p1',session:r.session}); console.log('linked phone', l.linkedNow, l.profile.linked);
const l2:any=await handle({action:'social',access_token:'p1'}); console.log('login by phone ->', l2.profile.username);
console.log('link google to omar (owned by other)', await err(handle({action:'social',access_token:'g1',session:r.session})));
console.log('link email to omar (already linked)', await err(handle({action:'social',access_token:'e1',session:r.session})));
const e:any=await handle({action:'social',access_token:'e1'}); console.log('email new', e.profile.username, e.profile.linked);
