/* Shared cloud layer: Cloudflare (Worker + D1) login + database access, used by both Bhimashankar apps.
   Everything lives in table docs (uid,col,id,data); the API lets only the logged-in owner read or write it. */
(function(){
'use strict';
const C=window.Cloud={uid:null,email:null,status:'init',listeners:[]};
const L={
 title:'लॉगिन करा',sub:'तुमचा डेटा सुरक्षित क्लाउडवर साठवला जाईल',email:'ई-मेल',pw:'पासवर्ड',btn:'लॉगिन',wait:'लोड होत आहे…',forgot:'पासवर्ड विसरलात?',resetSent:'पासवर्ड बदलण्याची लिंक ई-मेलवर पाठवली.',needEmail:'आधी ई-मेल टाका',
 e_cred:'ई-मेल किंवा पासवर्ड चुकीचा आहे',e_net:'इंटरनेट नाही. नेट सुरू करून पुन्हा प्रयत्न करा',e_many:'खूप वेळा प्रयत्न केले. थोड्या वेळाने पुन्हा करा',e_other:'लॉगिन होऊ शकले नाही',
 s_ok:'क्लाउडवर सेव्ह',s_sync:'सिंक होत आहे…',s_off:'ऑफलाईन (नेट आल्यावर सिंक होईल)',s_err:'क्लाउड त्रुटी',s_init:'सुरू होत आहे…',
 forgotMsg:'पासवर्ड बदलायचा असेल तर अॅप बनवणाऱ्याशी (Claude) संपर्क करा. तो रीसेट करून देता येतो.'};
C.L=L;

/* ---------- backends ---------- */
function realBackend(){
 const cfg=window.CLOUD_CONFIG||{},API=String(cfg.api||'').replace(/\/+$/,'');
 if(!API)throw new Error('cloud-config missing');
 const SK='bh_cloud_session',K1='\u0001';
 let uid=null,token=null,authCb=null;
 const sj=o=>JSON.stringify(o);
 const fp=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return s.length+':'+(h>>>0)};
 /* ---- session (kept on this phone; works offline) ---- */
 const readSess=()=>{try{return JSON.parse(localStorage.getItem(SK)||'null')}catch(e){return null}};
 const saveSess=s=>{try{s?localStorage.setItem(SK,sj(s)):localStorage.removeItem(SK)}catch(e){}};
 const expOf=t=>{try{return JSON.parse(atob(String(t).split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).exp*1000}catch(e){return 0}};
 function setSess(s){token=s.token;uid=s.uid;saveSess(s)}
 function signedOut(){if(!uid)return;token=null;uid=null;saveSess(null);if(authCb)authCb(null)}
 /* ---- http ---- */
 async function http(method,path,body,noAuth){
  const h={};if(body!==undefined)h['Content-Type']='application/json';if(!noAuth&&token)h.Authorization='Bearer '+token;
  const r=await fetch(API+path,{method,headers:h,body:body===undefined?undefined:sj(body)});
  let j=null;try{j=await r.json()}catch(e){}
  if(r.ok)return j;
  const e=new Error((j&&(j.message||j.error))||('HTTP '+r.status));e.status=r.status;e.code=(j&&j.error)||('HTTP'+r.status);
  if(r.status===401&&!noAuth){signedOut();e.code='PGRST301';return Promise.reject(e)}
  if(r.status>=500||(r.status===429&&!noAuth)){e.message='network error (HTTP '+r.status+')';delete e.code}
  return Promise.reject(e)}
 const isNet=e=>!e||!e.code||e.code==='PGRST301'||navigator.onLine===false;
 /* ---- durable write queue (survives reload / closing the app) ---- */
 let idb=null;
 const qdb=()=>idb||(idb=new Promise(res=>{try{const r=indexedDB.open('bh-cloud-queue',1);r.onupgradeneeded=()=>r.result.createObjectStore('q',{keyPath:'k'});r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)}catch(e){res(null)}}));
 async function qtx(mode,fn){const d=await qdb();if(!d)return null;return new Promise(res=>{try{const t=d.transaction('q',mode);const rq=fn(t.objectStore('q'));t.oncomplete=()=>res(rq&&rq.result);t.onerror=t.onabort=()=>res(null)}catch(e){res(null)}})}
 const qput=rec=>qtx('readwrite',s=>s.put(rec)),qdel=k=>qtx('readwrite',s=>s.delete(k)),qall=()=>qtx('readonly',s=>s.getAll());
 const q=new Map(),mine=new Map(),inflight=new Set();let active=0,waiters=[],retry=null,hold=false;
 const tick=()=>{C.qn=q.size+0;try{C.tick&&C.tick()}catch(e){}};
 const idle=()=>{if(!q.size&&!active){const w=waiters;waiters=[];w.forEach(f=>f())}};
 const send=it=>it.op==='set'?http('PUT','/api/doc',{col:it.c,id:it.i,data:it.d}):http('DELETE','/api/doc?col='+encodeURIComponent(it.c)+'&id='+encodeURIComponent(it.i));
 function enqueue(c,i,op,d){
  const k=c+K1+i;q.set(k,{c,i,op,d});
  if(op==='set')mine.set(k,fp(sj(d)));else mine.delete(k);
  if(uid)qput({k:uid+K1+k,uid,c,i,op,d});
  tick();run()}
 function run(){
  if(!uid||!token||hold)return;
  while(active<4){let n=null;for(const e of q){if(!inflight.has(e[0])){n=e;break}}if(!n)break;start(n[0],n[1])}
  idle()}
 async function start(k,it){
  inflight.add(k);active++;
  try{await send(it);if(q.get(k)===it){q.delete(k);qdel(uid+K1+k)}}
  catch(e){
   console.warn('cloud write',it.c,e);
   if(isNet(e)){hold=true;clearTimeout(retry);retry=setTimeout(()=>{hold=false;run()},5000)}
   else if(q.get(k)===it){q.delete(k);qdel(uid+K1+k)}
  }
  inflight.delete(k);active--;tick();run();idle()}
 async function loadQueue(){
  const rows=(await qall())||[];let n=0;
  for(const r of rows){if(r.uid!==uid)continue;const k=r.c+K1+r.i;if(!q.has(k)){q.set(k,{c:r.c,i:r.i,op:r.op,d:r.d});if(r.op==='set')mine.set(k,fp(sj(r.d)));n++}}
  if(n){tick();try{C.touch&&C.touch()}catch(e){}run()}}
 addEventListener('online',()=>{clearTimeout(retry);hold=false;run()});
 async function verifyMe(){
  try{const r=await http('GET','/api/me');if(r&&r.token){const s=readSess();if(s&&s.uid===uid){s.token=r.token;setSess(s)}}}catch(e){}}
 return{
  onAuth:cb=>{
   authCb=cb;
   const s=readSess();
   if(s&&s.token&&expOf(s.token)>Date.now()){setSess(s);cb({uid:s.uid,email:s.email});loadQueue();run();verifyMe()}
   else{saveSess(null);cb(null)}
  },
  login:async(e,p)=>{
   const r=await http('POST','/api/login',{email:e,password:p},true);
   setSess({token:r.token,uid:r.user.uid,email:r.user.email});
   if(authCb)authCb({uid:r.user.uid,email:r.user.email});
   loadQueue();run();return r},
  logout:async()=>{token=null;uid=null;saveSess(null)},
  reset:async()=>{throw new Error('reset')},
  set:(c,i,d)=>{enqueue(c,i,'set',d);return Promise.resolve()},
  del:(c,i)=>{enqueue(c,i,'del');return Promise.resolve()},
  api:(m,p,b)=>http(m,p,b),
  get:async(c,i)=>{const r=await http('GET','/api/doc?col='+encodeURIComponent(c)+'&id='+encodeURIComponent(i));return r?r.data:null},
  list:async c=>{const r=await http('GET','/api/docs?col='+encodeURIComponent(c));return r.map(x=>x.id)},
  /* listen: full fetch, then re-check every 30s / when app comes to front (ids+updated_at diff, also catches deletes) */
  listen:(c,cb)=>{
   const known=new Map();let first=true,busy=false,dead=false;
   const emit=(changes,auth)=>cb({changes,authoritative:!!auth});
   const isMine=(id,data)=>mine.get(c+K1+id)===fp(sj(data));
   async function sync(){
    if(busy||dead||!uid)return;busy=true;
    try{
     const m=await http('GET','/api/docs?col='+encodeURIComponent(c));
     const now=new Map(m.map(x=>[x.id,x.updated_at]));
     const queued=id=>q.has(c+K1+id);
     const need=[...now].filter(([id,u])=>known.get(id)!==u&&!queued(id)).map(x=>x[0]);
     const changes=[];
     /* local edits/deletes still waiting to upload always win over what the server has */
     [...now.keys()].forEach(id=>{if(queued(id))changes.push({type:known.has(id)?'modified':'added',id,data:null,pending:true})});
     for(let n=0;n<need.length;n+=40){
      const r=await http('POST','/api/docs/fetch',{col:c,ids:need.slice(n,n+40)});
      r.forEach(x=>{const had=known.has(x.id);known.set(x.id,x.updated_at);changes.push({type:had?'modified':'added',id:x.id,data:x.data,pending:isMine(x.id,x.data)})});
     }
     [...known.keys()].forEach(id=>{if(!now.has(id)&&!q.has(c+K1+id)){known.delete(id);changes.push({type:'removed',id,data:null,pending:false})}});
     const a=first;first=false;
     if(changes.length||a)emit(changes,a);
    }catch(e){if(first&&!isNet(e))cb({error:e});else console.warn('cloud sync',c,e)}
    busy=false;
   }
   sync();
   const iv=setInterval(()=>{if(!document.hidden)sync()},30000),vis=()=>{if(!document.hidden)sync()};
   document.addEventListener('visibilitychange',vis);addEventListener('online',sync);
   return()=>{dead=true;clearInterval(iv);document.removeEventListener('visibilitychange',vis);removeEventListener('online',sync)};
  },
  pending:()=>(q.size||active)?new Promise(r=>{waiters.push(r);run()}):Promise.resolve()
 };
}
const B=window.__CLOUD_BACKEND||null;let be=B;
function backend(){if(!be)be=realBackend();return be}

/* ---------- status dot ---------- */
let dot=null;
function paintDot(){
 if(!document.body)return;
 if(!dot){dot=document.createElement('div');dot.id='cloudDot';
  dot.style.cssText='position:fixed;left:6px;top:calc(env(safe-area-inset-top,0px) + 5px);width:10px;height:10px;border-radius:50%;z-index:9998;pointer-events:none;box-shadow:0 0 0 2px rgba(255,255,255,.55)';document.body.appendChild(dot)}
 const s=C.status;dot.style.display=C.uid?'block':'none';
 dot.style.background=s==='ok'?'#25d366':s==='sync'?'#ffb020':s==='off'?'#9aa7bd':'#ff4d4f';dot.title=C.statusText();
}
C.statusText=()=>{const b=L[{ok:'s_ok',sync:'s_sync',off:'s_off',err:'s_err',init:'s_init'}[C.status]||'s_init'];return(C.status==='sync'&&C.qn)?b+' ('+C.qn+')':b};
C.tick=()=>{paintDot();C.listeners.forEach(f=>{try{f(C.status)}catch(e){}})};
function setStatus(s){C.status=s;paintDot();C.listeners.forEach(f=>{try{f(s)}catch(e){}})}
C.onStatus=f=>C.listeners.push(f);
function recompute(){if(!C.uid)return;if(C.status==='err')return;setStatus(navigator.onLine===false?'off':(C.dirty?'sync':'ok'))}
addEventListener('online',()=>{recompute();if(C.dirty)flush()});addEventListener('offline',recompute);

/* ---------- data access ---------- */
let pt=null;
function flush(){clearTimeout(pt);pt=setTimeout(()=>{backend().pending().then(()=>{C.dirty=false;recompute()}).catch(()=>{})},50)}
C.touch=()=>{C.dirty=true;recompute();flush()};
C.set=(c,i,d)=>{C.touch();return Promise.resolve(backend().set(c,i,d)).catch(e=>{console.warn('cloud set',c,e);setStatus('err')})};
C.del=(c,i)=>{C.touch();return Promise.resolve(backend().del(c,i)).catch(e=>console.warn('cloud del',c,e))};
C.get=(c,i)=>backend().get(c,i);
C.list=c=>backend().list(c);
C.api=(m,p,b)=>backend().api(m,p,b);
C.listen=(c,cb)=>backend().listen(c,r=>{if(r.error){console.warn('cloud listen',c,r.error);setStatus('err');return}if(C.status==='err'){C.status='init';recompute()}cb(r)});
C.logout=async()=>{try{await backend().logout()}catch(e){}location.reload()};

/* ---------- login screen ---------- */
let ov=null;
function css(){if(document.getElementById('cloudCss'))return;const s=document.createElement('style');s.id='cloudCss';s.textContent=
`#cloudOv{position:fixed;inset:0;z-index:9999;background:linear-gradient(160deg,#031737,#06408a 55%,#1796e8);display:flex;align-items:center;justify-content:center;padding:20px;font-family:"Inter","Noto Sans Devanagari","Mukta","Segoe UI",Roboto,system-ui,sans-serif;overflow:auto}
#cloudOv .cc{background:#fff;border-radius:28px;padding:26px 22px;max-width:400px;width:100%;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.35);color:#0e2243}
#cloudOv .lg{width:76px;height:76px;border-radius:22px;margin:0 auto 12px;background:#fff;border:1px solid #e5ecf6;box-shadow:0 4px 14px rgba(8,50,110,.2);overflow:hidden;display:flex;align-items:center;justify-content:center}
#cloudOv .lg img{width:100%;height:100%;object-fit:contain;padding:4px}
#cloudOv h1{font-size:20px;margin:0 0 4px}#cloudOv p{margin:0 0 16px;color:#6a7d99;font-size:13.5px}
#cloudOv label{display:block;text-align:left;font-size:12.5px;font-weight:700;color:#31496e;margin:12px 0 6px}
#cloudOv input{width:100%;padding:13px 14px;border:1.5px solid #dde7f3;border-radius:14px;font-size:16px;background:#f7faff;color:#0e2243;font-family:inherit;box-sizing:border-box}
#cloudOv input:focus{outline:0;border-color:#1a9bf0;background:#fff;box-shadow:0 0 0 4px rgba(26,155,240,.13)}
#cloudOv button.go{margin-top:18px;width:100%;border:0;border-radius:15px;padding:14px;font-size:16px;font-weight:800;color:#fff;background:linear-gradient(135deg,#0a55b8,#1a9bf0);box-shadow:0 6px 16px rgba(10,85,184,.28);font-family:inherit}
#cloudOv button.go[disabled]{opacity:.6}
#cloudOv .fg{margin-top:12px;background:none;border:0;color:#0a55b8;font-weight:700;font-size:13.5px;font-family:inherit}
#cloudOv .er{color:#e5484d;font-size:13.5px;font-weight:600;margin-top:12px;min-height:18px}
#cloudOv .sp{width:34px;height:34px;border-radius:50%;border:4px solid #dbe8f8;border-top-color:#0a55b8;margin:8px auto;animation:cspin 1s linear infinite}
@keyframes cspin{to{transform:rotate(360deg)}}`;document.head.appendChild(s)}
function showOv(html){css();if(!ov){ov=document.createElement('div');ov.id='cloudOv';document.body.appendChild(ov)}ov.innerHTML=html;ov.style.display='flex'}
function hideOv(){if(ov)ov.style.display='none'}
function brandHTML(b){return `<div class="lg">${b.logo?`<img src="${b.logo}" alt="">`:''}</div><h1>${b.name||''}</h1>`}
function splash(b){showOv(`<div class="cc">${brandHTML(b)}<div class="sp"></div><p>${L.wait}</p></div>`)}
function loginScreen(b){
 showOv(`<form class="cc" id="cloudForm" autocomplete="on">${brandHTML(b)}<p>${L.sub}</p>
  <label>${L.email}</label><input id="cEm" type="email" autocomplete="username" autocapitalize="off" required>
  <label>${L.pw}</label><input id="cPw" type="password" autocomplete="current-password" required>
  <div class="er" id="cEr"></div><button class="go" id="cGo" type="submit">${L.btn}</button>
  <button class="fg" id="cFg" type="button">${L.forgot}</button></form>`);
 const er=m=>{document.getElementById('cEr').textContent=m||''};
 const msg=e=>{const c=((e&&e.code)||'')+' '+((e&&e.message)||'');return /invalid.*(credential|login)|wrong-password|user-not-found|invalid-email|invalid_credentials/i.test(c)?L.e_cred:/network|fetch|load failed/i.test(c)?L.e_net:/too.many|rate.limit/i.test(c)?L.e_many:L.e_other};
 document.getElementById('cloudForm').onsubmit=async ev=>{ev.preventDefault();er('');const go=document.getElementById('cGo');go.disabled=true;
  try{await backend().login(document.getElementById('cEm').value.trim(),document.getElementById('cPw').value)}catch(e){er(msg(e));go.disabled=false}};
 document.getElementById('cFg').onclick=()=>alert(L.forgotMsg);
}

/* ---------- start ---------- */
C.start=function(opts){
 const brand=opts.brand||{};let started=false;
 splash(brand);
 try{backend()}catch(e){console.error(e);showOv(`<div class="cc">${brandHTML(brand)}<p>Cloud</p><div class="er">${String(e&&e.message||e)}</div></div>`);return}
 backend().onAuth(u=>{
  if(!u){C.uid=null;C.email=null;started=false;setStatus('init');paintDot();loginScreen(brand);return}
  C.uid=u.uid;C.email=u.email;hideOv();setStatus(navigator.onLine===false?'off':'ok');
  if(!started){started=true;opts.onUser&&opts.onUser(u)}
 });
};
})();
