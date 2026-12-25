/* Bhimashankar Furnitures — photo zoom + photo editor */
(function(){
'use strict';
var Q=function(s,r){return (r||document).querySelector(s)};
var clamp=function(v,a,b){return Math.max(a,Math.min(b,v))};
var PE=window.PE={};

/* ================= ZOOM (viewer) ================= */
window.__zoomed=false;
PE.zoom=function(){
 var box=Q('#vimg'),img=Q('#vpic');window.__zoomed=false;
 if(!box||!img)return;
 var z=1,x=0,y=0,ptrs={},d0=0,z0=1,lastTap=0,start=null;
 box.style.touchAction='none';img.style.willChange='transform';img.draggable=false;
 function lim(){var w=img.offsetWidth*z,h=img.offsetHeight*z;return{mx:Math.max(0,(w-box.clientWidth)/2),my:Math.max(0,(h-box.clientHeight)/2)}}
 function apply(){var l=lim();x=clamp(x,-l.mx,l.mx);y=clamp(y,-l.my,l.my);
  img.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+z+')';window.__zoomed=z>1.02;
  box.classList.toggle('zm',z>1.02)}
 function zoomAt(nz,cx,cy){nz=clamp(nz,1,6);var r=box.getBoundingClientRect(),px=cx-(r.left+r.width/2),py=cy-(r.top+r.height/2);
  x=px-(px-x)*(nz/z);y=py-(py-y)*(nz/z);z=nz;if(z<=1.02){z=1;x=0;y=0}apply()}
 function dist(){var k=Object.keys(ptrs);var a=ptrs[k[0]],b=ptrs[k[1]];return Math.hypot(a.x-b.x,a.y-b.y)}
 function mid(){var k=Object.keys(ptrs);var a=ptrs[k[0]],b=ptrs[k[1]];return{x:(a.x+b.x)/2,y:(a.y+b.y)/2}}
 box.addEventListener('pointerdown',function(e){
  if(e.target.closest('.vnav'))return;
  ptrs[e.pointerId]={x:e.clientX,y:e.clientY};try{box.setPointerCapture(e.pointerId)}catch(_){}
  var n=Object.keys(ptrs).length;
  if(n===2){d0=dist();z0=z;start=null}
  else if(n===1){start={x:e.clientX,y:e.clientY,ox:x,oy:y,t:Date.now(),moved:false}}
 });
 box.addEventListener('pointermove',function(e){
  if(!ptrs[e.pointerId])return;ptrs[e.pointerId]={x:e.clientX,y:e.clientY};
  var n=Object.keys(ptrs).length;
  if(n===2){var m=mid();zoomAt(z0*dist()/d0,m.x,m.y)}
  else if(n===1&&start&&z>1.02){x=start.ox+(e.clientX-start.x);y=start.oy+(e.clientY-start.y);apply()}
  if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>8)start.moved=true;
 });
 function up(e){
  var had=ptrs[e.pointerId];delete ptrs[e.pointerId];
  if(had&&start&&!start.moved&&Object.keys(ptrs).length===0&&Date.now()-start.t<300){
   var now=Date.now();
   if(now-lastTap<320){lastTap=0;if(z>1.02){z=1;x=0;y=0;apply()}else zoomAt(2.6,e.clientX,e.clientY)}else lastTap=now;
  }
  if(Object.keys(ptrs).length===1){var k=Object.keys(ptrs)[0];start={x:ptrs[k].x,y:ptrs[k].y,ox:x,oy:y,t:0,moved:true}}
  if(!Object.keys(ptrs).length)start=null;
 }
 box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up);
 box.addEventListener('wheel',function(e){e.preventDefault();zoomAt(z*(e.deltaY<0?1.2:1/1.2),e.clientX,e.clientY)},{passive:false});
 box.addEventListener('dblclick',function(e){e.preventDefault()});
};

/* ================= EDITOR ================= */
var CSS='.pe{position:fixed;inset:0;z-index:90;background:#0b0f18;color:#fff;display:flex;flex-direction:column;font-family:inherit;user-select:none;-webkit-user-select:none}'+
'.pe *{box-sizing:border-box}'+
'.pe-top{display:flex;align-items:center;gap:6px;padding:calc(8px + env(safe-area-inset-top,0px)) 10px 8px;background:#06163a}'+
'.pe-top b{flex:1;font-size:16px}'+
'.pe-top button{min-width:42px;height:42px;border-radius:12px;color:#fff;font-size:20px;background:rgba(255,255,255,.1);border:0}'+
'.pe-top button[disabled]{opacity:.3}'+
'.pe-top .sv{background:linear-gradient(135deg,#0a55b8,#1a9bf0);font-size:15px;font-weight:700;padding:0 16px}'+
'.pe-stage{flex:1;min-height:0;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;background:repeating-conic-gradient(#141a28 0 25%,#0f1420 0 50%) 0 0/20px 20px;touch-action:none}'+
'.pe-stage canvas{max-width:100%;max-height:100%;display:block;box-shadow:0 6px 30px rgba(0,0,0,.6)}'+
'.pe-crop{position:absolute;pointer-events:none}'+
'.pe-crop .cb{position:absolute;border:2px solid #fff;box-shadow:0 0 0 9999px rgba(0,0,0,.58);pointer-events:auto;touch-action:none}'+
'.pe-crop .cb:before,.pe-crop .cb:after{content:"";position:absolute;pointer-events:none;border:0 solid rgba(255,255,255,.45)}'+
'.pe-crop .cb:before{left:33.3%;right:33.3%;top:0;bottom:0;border-width:0 1px}'+
'.pe-crop .cb:after{top:33.3%;bottom:33.3%;left:0;right:0;border-width:1px 0}'+
'.pe-crop .h{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;touch-action:none}'+
'.pe-crop .h:after{content:"";position:absolute;left:8px;top:8px;width:14px;height:14px;background:#fff;border-radius:4px;box-shadow:0 0 0 1px rgba(0,0,0,.4)}'+
'.pe-panel{background:#101a33;padding:10px 12px;max-height:38vh;overflow-y:auto;min-height:92px}'+
'.pe-tabs{display:flex;background:#06163a;padding:6px 4px calc(6px + env(safe-area-inset-bottom,0px));gap:2px;overflow-x:auto;scrollbar-width:none}'+
'.pe-tabs::-webkit-scrollbar{display:none}'+
'.pe-tabs button{flex:1;min-width:62px;border:0;background:none;color:#8fa1c6;font-size:12px;font-weight:700;padding:6px 2px;border-radius:12px;display:flex;flex-direction:column;align-items:center;gap:2px;font-family:inherit}'+
'.pe-tabs button i{font-style:normal;font-size:20px;line-height:1.1}'+
'.pe-tabs button.on{color:#fff;background:rgba(26,155,240,.25)}'+
'.pe-row{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px}'+
'.pe-ch{border:0;border-radius:18px;padding:9px 14px;background:rgba(255,255,255,.1);color:#fff;font-size:14px;font-weight:600;font-family:inherit}'+
'.pe-ch.on{background:#1a9bf0}'+
'.pe-sl{display:grid;grid-template-columns:92px 1fr 40px;align-items:center;gap:8px;margin:3px 0;font-size:13px}'+
'.pe-sl output{text-align:right;color:#8fd3ff;font-size:12px}'+
'.pe-sl input[type=range]{width:100%;min-height:34px;padding:0;background:none;border:0;accent-color:#1a9bf0;box-shadow:none}'+
'.pe-ft{display:flex;gap:10px;overflow-x:auto;padding-bottom:4px}'+
'.pe-ft button{flex:none;border:0;background:none;color:#cfe0ff;font-size:12px;font-weight:700;text-align:center;font-family:inherit}'+
'.pe-ft canvas{display:block;width:74px;height:74px;border-radius:12px;border:2px solid transparent;margin-bottom:4px;object-fit:cover}'+
'.pe-ft .on canvas{border-color:#1a9bf0}'+
'.pe-txt{width:100%;min-height:44px;border-radius:12px;border:1.5px solid #2c4170;background:#0b1530;color:#fff;padding:8px 12px;font-size:16px;font-family:inherit;margin-bottom:8px}'+
'.pe-info{font-size:12.5px;color:#9db2d8;margin:4px 0 8px}'+
'.pe-dlg{position:absolute;inset:0;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center;z-index:5}'+
'.pe-dlg>div{background:#fff;color:#0e2243;width:100%;max-width:520px;border-radius:24px 24px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:10px}'+
'.pe-dlg b{font-size:17px}.pe-dlg button{min-height:50px;border-radius:15px;border:0;font-size:15.5px;font-weight:700;font-family:inherit}'+
'.pe-dlg .p{background:linear-gradient(135deg,#0a55b8,#1a9bf0);color:#fff}.pe-dlg .s{background:#e8f0fb;color:#0a55b8}.pe-dlg .c{background:none;color:#6a7d99}'+
'.viewer .vimg.zm{cursor:grab}.vzm{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);font-size:11.5px;opacity:.55;pointer-events:none;white-space:nowrap}';

var FILT={
 none:{n:'मूळ'},
 vivid:{n:'व्हिव्हिड',sat:35,con:12},
 warm:{n:'उबदार',warm:38,sat:8},
 cool:{n:'थंड',warm:-38,sat:6},
 fade:{n:'फेड',fade:28,con:-10,sat:-12},
 bw:{n:'कृष्णधवल',gray:1,con:8},
 noir:{n:'नॉयर',gray:1,con:38,bri:-8,vig:35},
 sepia:{n:'सेपिया',sepia:1},
 vintage:{n:'व्हिंटेज',sepia:.55,fade:20,vig:30,con:-4},
 drama:{n:'ड्रामा',con:32,sat:-18,sha:-14,hil:20},
 rich:{n:'रिच वुड',warm:22,sat:26,con:18,sha:10}
};
var ASPECTS=[['मुक्त',null],['मूळ','orig'],['1:1',1],['4:5',4/5],['3:4',3/4],['4:3',4/3],['3:2',3/2],['16:9',16/9],['9:16',9/16]];
var SLIDERS=[['exp','एक्सपोजर',-100,100],['bri','ब्राइटनेस',-100,100],['con','कॉन्ट्रास्ट',-100,100],['sat','रंग गडद/फिकट',-100,100],['warm','उबदार/थंड',-100,100],['tint','टिंट',-100,100],['hil','हायलाइट्स',-100,100],['sha','सावल्या',-100,100],['sharp','शार्पनेस',0,100],['vig','व्हिग्नेट',0,100],['fade','फेड',0,100]];
var TABS=[['crop','✂','क्रॉप'],['rot','⟳','फिरवा'],['size','⤢','साईझ'],['adj','☀','अॅडजस्ट'],['flt','✦','फिल्टर'],['txt','Aa','मजकूर']];

var E=null;

function defaults(){return{rot:0,fh:0,fv:0,ang:0,crop:{x:0,y:0,w:1,h:1},ar:null,exp:0,bri:0,con:0,sat:0,warm:0,tint:0,hil:0,sha:0,sharp:0,vig:0,fade:0,flt:'none',text:'',tsz:6,top:80,tcol:'#ffffff',tpos:'br',frame:0,fcol:'#ffffff',size:0,q:92}}
function clone(o){return JSON.parse(JSON.stringify(o))}

/* ---------- processing ---------- */
function geo(src,P,maxSide){
 var sw=src.naturalWidth||src.width,sh=src.naturalHeight||src.height,k=Math.min(1,maxSide/Math.max(sw,sh));
 var dw=Math.max(1,Math.round(sw*k)),dh=Math.max(1,Math.round(sh*k)),odd=P.rot%2;
 var w=odd?dh:dw,h=odd?dw:dh;
 var cv=document.createElement('canvas');cv.width=w;cv.height=h;var c=cv.getContext('2d');
 c.fillStyle='#000';c.fillRect(0,0,w,h);
 var th=Math.abs(P.ang)*Math.PI/180,z=Math.cos(th)+Math.sin(th)*Math.max(w/h,h/w);
 c.translate(w/2,h/2);c.scale(P.fh?-1:1,P.fv?-1:1);c.rotate(th*Math.sign(P.ang||1)+P.rot*Math.PI/2);c.scale(z,z);
 c.drawImage(src,-dw/2,-dh/2,dw,dh);
 return cv;
}
function cropped(cv,cr){
 if(!cr||(cr.x<=0&&cr.y<=0&&cr.w>=1&&cr.h>=1))return cv;
 var x=Math.round(cr.x*cv.width),y=Math.round(cr.y*cv.height),w=Math.max(1,Math.round(cr.w*cv.width)),h=Math.max(1,Math.round(cr.h*cv.height));
 var o=document.createElement('canvas');o.width=w;o.height=h;o.getContext('2d').drawImage(cv,x,y,w,h,0,0,w,h);return o;
}
function eff(P){
 var f=FILT[P.flt]||{},o={};
 ['exp','bri','con','sat','warm','tint','hil','sha','sharp','vig','fade'].forEach(function(k){o[k]=(P[k]||0)+(f[k]||0)});
 o.gray=f.gray||0;o.sepia=f.sepia||0;return o;
}
function adjust(cv,P){
 var e=eff(P),c=cv.getContext('2d'),w=cv.width,h=cv.height;
 var need=e.exp||e.bri||e.con||e.sat||e.warm||e.tint||e.hil||e.sha||e.fade||e.gray||e.sepia;
 if(need){
  var id=c.getImageData(0,0,w,h),d=id.data,n=d.length;
  var em=Math.pow(2,e.exp/55),ba=e.bri*1.1,ck=1+e.con/100,sk=1+e.sat/100,wa=e.warm*.42,ti=e.tint*.3,fa=e.fade/100*60,gm=e.gray,sp=e.sepia;
  for(var i=0;i<n;i+=4){
   var r=d[i]*em+ba,g=d[i+1]*em+ba,b=d[i+2]*em+ba;
   r=(r-128)*ck+128;g=(g-128)*ck+128;b=(b-128)*ck+128;
   var l=.299*r+.587*g+.114*b;
   if(e.hil||e.sha){var t=clamp(l/255,0,1),dl=(e.sha*(1-t)*(1-t)-e.hil*t*t)*.55;r+=dl;g+=dl;b+=dl}
   r+=wa+ti*.5;b-=wa-ti*.5;g-=ti;
   if(sk!==1){l=.299*r+.587*g+.114*b;r=l+(r-l)*sk;g=l+(g-l)*sk;b=l+(b-l)*sk}
   if(gm){l=.299*r+.587*g+.114*b;r=g=b=l}
   if(sp){var tr=.393*r+.769*g+.189*b,tg=.349*r+.686*g+.168*b,tb=.272*r+.534*g+.131*b;r=r+(tr-r)*sp;g=g+(tg-g)*sp;b=b+(tb-b)*sp}
   if(fa){r=r*(1-fa/255)+fa;g=g*(1-fa/255)+fa;b=b*(1-fa/255)+fa}
   d[i]=r<0?0:r>255?255:r;d[i+1]=g<0?0:g>255?255:g;d[i+2]=b<0?0:b>255?255:b;
  }
  c.putImageData(id,0,0);
 }
 if(e.sharp>0&&w*h<6e6){
  var s=c.getImageData(0,0,w,h),a=s.data,cp=new Uint8ClampedArray(a),am=e.sharp/100*1.6,W4=w*4;
  for(var y=1;y<h-1;y++){var row=y*W4;for(var x=1;x<w-1;x++){var p=row+x*4;
   for(var ch=0;ch<3;ch++){var q=p+ch,bl=(cp[q-4]+cp[q+4]+cp[q-W4]+cp[q+W4]+cp[q])/5;var v=cp[q]+(cp[q]-bl)*am;a[q]=v<0?0:v>255?255:v}}}
  c.putImageData(s,0,0);
 }
 if(e.vig>0){
  var rg=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.28,w/2,h/2,Math.hypot(w,h)/2);
  rg.addColorStop(0,'rgba(0,0,0,0)');rg.addColorStop(1,'rgba(0,0,0,'+(e.vig/100*.85)+')');c.fillStyle=rg;c.fillRect(0,0,w,h);
 }
 return cv;
}
function overlays(cv,P){
 var out=cv;
 if(P.frame>0){
  var f=Math.round(Math.min(cv.width,cv.height)*P.frame/100),o=document.createElement('canvas');o.width=cv.width+f*2;o.height=cv.height+f*2;
  var c2=o.getContext('2d');c2.fillStyle=P.fcol;c2.fillRect(0,0,o.width,o.height);c2.drawImage(cv,f,f);out=o;
 }
 if(P.text&&P.text.trim()){
  var c=out.getContext('2d'),w=out.width,h=out.height,fs=Math.max(10,Math.round(w*P.tsz/100));
  c.save();c.globalAlpha=P.top/100;c.font='700 '+fs+'px Hind,"Noto Sans Devanagari",sans-serif';c.fillStyle=P.tcol;c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=fs*.18;c.textBaseline='middle';
  var m=fs*.6,tw=c.measureText(P.text).width,x,y,pos=P.tpos;
  if(pos==='c'){x=(w-tw)/2;y=h/2}else{x=pos.indexOf('l')>=0?m:w-tw-m;y=pos.indexOf('t')>=0?m+fs/2:h-m-fs/2}
  if(pos==='tile'){c.translate(w/2,h/2);c.rotate(-Math.PI/6);for(var yy=-h;yy<h;yy+=fs*3)for(var xx=-w;xx<w;xx+=tw+fs*2)c.fillText(P.text,xx,yy)}
  else c.fillText(P.text,x,y);
  c.restore();
 }
 return out;
}
function pipeline(src,P,maxSide,final){
 var g=geo(src,P,maxSide),cr=cropped(g,P.crop);
 if(cr===g){cr=document.createElement('canvas');cr.width=g.width;cr.height=g.height;cr.getContext('2d').drawImage(g,0,0)}
 if(final&&P.size){var k=P.size/Math.max(cr.width,cr.height);if(Math.abs(k-1)>.001){var r=document.createElement('canvas');r.width=Math.max(1,Math.round(cr.width*k));r.height=Math.max(1,Math.round(cr.height*k));var rc=r.getContext('2d');rc.imageSmoothingQuality='high';rc.drawImage(cr,0,0,r.width,r.height);cr=r}}
 adjust(cr,P);
 return overlays(cr,P);
}

/* ---------- open / close ---------- */
PE.open=async function(pid){
 if(E||PE.busy)return;PE.busy=true;
 var ld=document.createElement('div');ld.style.cssText='position:fixed;inset:0;z-index:95;background:rgba(5,7,13,.88);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;font:600 17px system-ui,sans-serif';ld.innerHTML='<div style="width:44px;height:44px;border:4px solid rgba(255,255,255,.25);border-top-color:#fff;border-radius:50%;animation:peSpin .8s linear infinite"></div>फोटो एडिटरसाठी तयार होत आहे…<style>@keyframes peSpin{to{transform:rotate(360deg)}}</style>';document.body.appendChild(ld);
 var done=function(){PE.busy=false;if(ld.parentNode)ld.remove()};
 var data=null,ph=photo(pid);
 try{data=await Promise.race([loadBigImg(ph),new Promise(function(r){setTimeout(function(){r(null)},8000)})])}catch(_){}
 if(!data&&ph&&ph.thumb){data=ph.thumb;toast('मोठा फोटो मिळाला नाही, छोट्या आकारात एडिट होईल')}
 if(!data){done();toast('फोटो उपलब्ध नाही');return}
 var img;try{img=await loadImgEl(data)}catch(_){done();toast('फोटो उघडता आला नाही');return}
 if(!Q('#peStyle')){var st=document.createElement('style');st.id='peStyle';st.textContent=CSS;document.head.appendChild(st)}
 var root=document.createElement('div');root.className='pe';root.id='pe';
 root.innerHTML='<div class="pe-top"><button data-pe="cancel" aria-label="बंद">✕</button><b>फोटो एडिट</b><button data-pe="undo" aria-label="मागे">↶</button><button data-pe="redo" aria-label="पुढे">↷</button><button class="sv" data-pe="save">जतन करा</button></div>'+
  '<div class="pe-stage" id="peStage"><canvas id="peCv"></canvas><div class="pe-crop" id="peCrop" hidden></div></div><div class="pe-panel" id="pePanel"></div>'+
  '<div class="pe-tabs">'+TABS.map(function(t){return '<button data-tab="'+t[0]+'"><i>'+t[1]+'</i>'+t[2]+'</button>'}).join('')+'</div>';
 document.body.appendChild(root);
 var P=defaults();
 E={pid:pid,img:img,P:P,tab:'crop',hist:[clone(P)],hi:0,base:null,bkey:'',raf:0};
 history.pushState({pe:1},'');
 root.addEventListener('click',onClick);
 setTab('crop');done();
};
function close(fromPop){
 if(!E)return;var r=Q('#pe');if(r)r.remove();E=null;
 if(!fromPop)history.back();
}
window.addEventListener('popstate',function(ev){if(E){ev.stopImmediatePropagation();close(true)}},true);

/* ---------- state helpers ---------- */
function commit(){var s=JSON.stringify(E.P);if(JSON.stringify(E.hist[E.hi])===s)return;E.hist=E.hist.slice(0,E.hi+1);E.hist.push(clone(E.P));E.hi=E.hist.length-1;if(E.hist.length>60){E.hist.shift();E.hi--}syncHist()}
function syncHist(){var u=Q('[data-pe=undo]'),r=Q('[data-pe=redo]');if(u)u.disabled=E.hi<=0;if(r)r.disabled=E.hi>=E.hist.length-1}
function restore(i){E.hi=clamp(i,0,E.hist.length-1);E.P=clone(E.hist[E.hi]);E.bkey='';syncHist();panel();draw()}
function geoKey(){var P=E.P;return [P.rot,P.fh,P.fv,P.ang].join('|')}
function ratioOrig(){var b=getBase();return b.width/b.height}
function getBase(){var k=geoKey();if(E.bkey!==k||!E.base){E.base=geo(E.img,E.P,1100);E.bkey=k}return E.base}

/* ---------- draw ---------- */
function draw(){if(E.raf)return;var en=E;E.raf=requestAnimationFrame(function(){en.raf=0;if(E!==en)return;drawNow()})}
function drawNow(){
 var P=E.P,cv=Q('#peCv'),base=getBase(),src;
 if(E.tab==='crop'){src=document.createElement('canvas');src.width=base.width;src.height=base.height;src.getContext('2d').drawImage(base,0,0);adjust(src,P);src=overlays(src,Object.assign({},P,{text:'',frame:0}))}
 else{var cr=cropped(base,P.crop);var t=document.createElement('canvas');t.width=cr.width;t.height=cr.height;t.getContext('2d').drawImage(cr,0,0);adjust(t,P);src=overlays(t,P)}
 cv.width=src.width;cv.height=src.height;cv.getContext('2d').drawImage(src,0,0);
 fitCanvas();cropUI();
}
function fitCanvas(){
 var st=Q('#peStage'),cv=Q('#peCv'),aw=st.clientWidth-16,ah=st.clientHeight-16,k=Math.min(aw/cv.width,ah/cv.height);
 cv.style.width=Math.floor(cv.width*k)+'px';cv.style.height=Math.floor(cv.height*k)+'px';
}

/* ---------- crop overlay ---------- */
function cropUI(){
 var ov=Q('#peCrop'),cv=Q('#peCv'),st=Q('#peStage');
 if(E.tab!=='crop'){ov.hidden=true;return}
 ov.hidden=false;var a=cv.getBoundingClientRect(),b=st.getBoundingClientRect();
 ov.style.left=(a.left-b.left)+'px';ov.style.top=(a.top-b.top)+'px';ov.style.width=a.width+'px';ov.style.height=a.height+'px';
 var c=E.P.crop;
 if(!ov.firstChild){
  ov.innerHTML='<div class="cb" data-h="m"></div>';var cb=ov.firstChild;
  [['nw',0,0],['n',50,0],['ne',100,0],['e',100,50],['se',100,100],['s',50,100],['sw',0,100],['w',0,50]].forEach(function(h){var d=document.createElement('div');d.className='h';d.dataset.h=h[0];d.style.left=h[1]+'%';d.style.top=h[2]+'%';cb.appendChild(d)});
  cb.addEventListener('pointerdown',cropDown);
 }
 var cb=ov.firstChild;cb.style.left=c.x*100+'%';cb.style.top=c.y*100+'%';cb.style.width=c.w*100+'%';cb.style.height=c.h*100+'%';
}
var drag=null;
function cropDown(e){
 var h=e.target.dataset.h||'m';e.preventDefault();e.stopPropagation();
 var ov=Q('#peCrop');drag={h:h,x:e.clientX,y:e.clientY,c:clone(E.P.crop),r:ov.getBoundingClientRect(),id:e.pointerId};
 try{e.currentTarget.setPointerCapture(e.pointerId)}catch(_){}
 var cb=e.currentTarget;cb.onpointermove=cropMove;cb.onpointerup=cb.onpointercancel=function(){cb.onpointermove=null;drag=null;commit()};
}
function cropMove(e){
 if(!drag)return;var d=drag,dx=(e.clientX-d.x)/d.r.width,dy=(e.clientY-d.y)/d.r.height,c0=d.c,c={x:c0.x,y:c0.y,w:c0.w,h:c0.h},MIN=.06,b=getBase(),ar=E.P.ar;
 if(d.h==='m'){c.x=clamp(c0.x+dx,0,1-c0.w);c.y=clamp(c0.y+dy,0,1-c0.h)}
 else{
  var l=c0.x,t=c0.y,r=c0.x+c0.w,bt=c0.y+c0.h;
  if(d.h.indexOf('w')>=0)l=clamp(c0.x+dx,0,r-MIN);
  if(d.h.indexOf('e')>=0)r=clamp(r+dx,l+MIN,1);
  if(d.h.indexOf('n')>=0)t=clamp(c0.y+dy,0,bt-MIN);
  if(d.h.indexOf('s')>=0)bt=clamp(bt+dy,t+MIN,1);
  var w=r-l,h=bt-t;
  if(ar){
   var k=b.width/b.height; // normalized w/h = ar*bh/bw => w = h*ar/k
   var horiz=d.h==='e'||d.h==='w'||d.h.length===2,vert=d.h==='n'||d.h==='s';
   if(vert&&!horiz){w=h*ar/k;var cx=c0.x+c0.w/2;l=cx-w/2;r=cx+w/2;if(l<0){l=0;r=w}if(r>1){r=1;l=1-w}}
   else{h=w*k/ar;if(d.h.indexOf('n')>=0){t=bt-h}else if(d.h.indexOf('s')>=0){bt=t+h}else{var cy=c0.y+c0.h/2;t=cy-h/2;bt=cy+h/2}}
   if(t<0){t=0;h=bt-t;w=h*ar/k;if(d.h.indexOf('w')>=0)l=r-w;else r=l+w}
   if(bt>1){bt=1;h=bt-t;w=h*ar/k;if(d.h.indexOf('w')>=0)l=r-w;else r=l+w}
   if(l<0){l=0;w=r-l;h=w*k/ar;if(d.h.indexOf('n')>=0)t=bt-h;else bt=t+h}
   if(r>1){r=1;w=r-l;h=w*k/ar;if(d.h.indexOf('n')>=0)t=bt-h;else bt=t+h}
  }
  c.x=l;c.y=t;c.w=Math.max(MIN,r-l);c.h=Math.max(MIN,bt-t);
 }
 E.P.crop=c;cropUI();
}
function setAspect(ar){
 var P=E.P,b=getBase();if(ar==='orig')ar=b.width/b.height;P.ar=ar;
 if(!ar){commit();panel();return}
 var k=b.width/b.height,w,h;
 if(ar>=k){w=1;h=k/ar}else{h=1;w=ar/k}
 P.crop={x:(1-w)/2,y:(1-h)/2,w:w,h:h};commit();panel();draw();
}

/* ---------- panels ---------- */
function setTab(t){E.tab=t;document.querySelectorAll('.pe-tabs button').forEach(function(b){b.classList.toggle('on',b.dataset.tab===t)});var ov=Q('#peCrop');if(ov){ov.innerHTML=''}panel();draw();setTimeout(function(){if(E){fitCanvas();cropUI()}},60)}
function sl(k,l,min,max,step){return '<label class="pe-sl"><span>'+l+'</span><input type="range" data-k="'+k+'" min="'+min+'" max="'+max+'" step="'+(step||1)+'" value="'+E.P[k]+'"><output>'+E.P[k]+'</output></label>'}
function ch(on,attrs,label){return '<button class="pe-ch '+(on?'on':'')+'" '+attrs+'>'+label+'</button>'}
function curDims(){var P=E.P,b=getBase(),n=E.img,sw=n.naturalWidth||n.width,sh=n.naturalHeight||n.height,k=Math.min(1,1100/Math.max(sw,sh)),cw=Math.round(b.width/k*P.crop.w),chh=Math.round(b.height/k*P.crop.h);return{w:cw,h:chh}}
function panel(){
 var el=Q('#pePanel'),P=E.P,h='';
 if(E.tab==='crop'){
  h='<div class="pe-row">'+ASPECTS.map(function(a){var on=(a[1]===null&&!P.ar)||(a[1]!==null&&a[1]!=='orig'&&P.ar&&Math.abs(P.ar-a[1])<.001);return ch(on,'data-asp="'+a[0]+'"',a[0])}).join('')+'</div><div class="pe-row">'+ch(0,'data-pe="cropreset"','क्रॉप रीसेट')+'</div><div class="pe-info">कोपरे ओढून क्रॉप करा. आतून ओढल्यास जागा हलवता येते.</div>';
 }else if(E.tab==='rot'){
  h='<div class="pe-row">'+ch(0,'data-pe="rl"','↺ डावीकडे 90°')+ch(0,'data-pe="rr"','↻ उजवीकडे 90°')+ch(P.fh,'data-pe="fh"','⇋ आडवा उलटा')+ch(P.fv,'data-pe="fv"','⇵ उभा उलटा')+'</div>'+sl('ang','सरळ करा',-30,30,.5)+'<div class="pe-row">'+ch(0,'data-pe="georeset"','रीसेट')+'</div>';
 }else if(E.tab==='size'){
  var d=curDims(),mx=Math.max(d.w,d.h),cur=P.size||mx,k=cur/mx;
  h='<div class="pe-info">सध्याची साईझ: <b>'+Math.round(d.w*k)+' × '+Math.round(d.h*k)+'</b> px (लांब बाजू '+cur+')</div><div class="pe-row">'+[[0,'मूळ'],[480,'480'],[800,'800'],[1080,'1080'],[1400,'1400'],[2000,'2000']].map(function(s){return ch(P.size===s[0],'data-size="'+s[0]+'"',s[1])}).join('')+'</div>'+
   '<label class="pe-sl"><span>लांब बाजू px</span><input type="range" data-k="size" min="200" max="2400" step="10" value="'+(P.size||mx)+'"><output>'+(P.size||mx)+'</output></label>'+sl('q','गुणवत्ता %',50,98)+'<div class="pe-info">कमी साईझ = लवकर अपलोड व कमी जागा.</div>';
 }else if(E.tab==='adj'){
  h='<div class="pe-row">'+ch(0,'data-pe="auto"','✨ ऑटो सुधार')+ch(0,'data-pe="adjreset"','रीसेट')+'</div>'+SLIDERS.map(function(s){return sl(s[0],s[1],s[2],s[3])}).join('');
 }else if(E.tab==='flt'){
  h='<div class="pe-ft" id="peFt">'+Object.keys(FILT).map(function(k){return '<button data-flt="'+k+'" class="'+(P.flt===k?'on':'')+'"><canvas width="96" height="96"></canvas>'+FILT[k].n+'</button>'}).join('')+'</div>';
  el.innerHTML=h;var base=getBase(),s=Math.min(base.width,base.height),cs=document.createElement('canvas');cs.width=cs.height=96;cs.getContext('2d').drawImage(base,(base.width-s)/2,(base.height-s)/2,s,s,0,0,96,96);
  document.querySelectorAll('#peFt button').forEach(function(b){var c=b.firstChild,x=c.getContext('2d');x.drawImage(cs,0,0);var tmp=document.createElement('canvas');tmp.width=tmp.height=96;tmp.getContext('2d').drawImage(cs,0,0);adjust(tmp,Object.assign({},defaults(),{flt:b.dataset.flt}));x.drawImage(tmp,0,0)});
  return;
 }else if(E.tab==='txt'){
  h='<input class="pe-txt" id="peTxt" type="text" placeholder="मजकूर / watermark (उदा. Bhimashankar Furnitures)" value="'+(P.text||'').replace(/"/g,'&quot;')+'">'+
   '<div class="pe-row">'+[['tl','↖'],['tr','↗'],['c','◎ मध्य'],['bl','↙'],['br','↘'],['tile','▦ सर्वत्र']].map(function(p){return ch(P.tpos===p[0],'data-tpos="'+p[0]+'"',p[1])}).join('')+'</div>'+
   '<div class="pe-row">'+[['#ffffff','पांढरा'],['#111111','काळा'],['#f1dda8','सोनेरी'],['#ff4d4d','लाल']].map(function(c){return ch(P.tcol===c[0],'data-tcol="'+c[0]+'"',c[1])}).join('')+'</div>'+sl('tsz','अक्षर साईझ',2,20)+sl('top','पारदर्शकता',10,100)+
   '<div class="pe-info" style="margin-top:10px">फ्रेम</div>'+sl('frame','फ्रेम जाडी',0,12)+'<div class="pe-row">'+[['#ffffff','पांढरी'],['#111111','काळी'],['#d8b26a','सोनेरी']].map(function(c){return ch(P.fcol===c[0],'data-fcol="'+c[0]+'"',c[1])}).join('')+'</div>';
 }
 el.innerHTML=h;
}

/* ---------- events ---------- */
function onClick(e){
 var t=e.target.closest('button');if(!t||!E)return;var P=E.P;
 if(t.dataset.tab){setTab(t.dataset.tab);return}
 if(t.dataset.asp){var a=ASPECTS.filter(function(x){return x[0]===t.dataset.asp})[0];setAspect(a[1]);return}
 if(t.dataset.size!==undefined){P.size=+t.dataset.size;commit();panel();return}
 if(t.dataset.flt){P.flt=t.dataset.flt;commit();document.querySelectorAll('#peFt button').forEach(function(b){b.classList.toggle('on',b===t)});draw();return}
 if(t.dataset.tpos){P.tpos=t.dataset.tpos;commit();panel();draw();return}
 if(t.dataset.tcol){P.tcol=t.dataset.tcol;commit();panel();draw();return}
 if(t.dataset.fcol){P.fcol=t.dataset.fcol;commit();panel();draw();return}
 var a=t.dataset.pe;if(!a)return;
 if(a==='cancel'){if(E.hi>0&&!confirm('बदल जतन न करता बाहेर पडायचे?'))return;close();return}
 if(a==='undo'){restore(E.hi-1);return}
 if(a==='redo'){restore(E.hi+1);return}
 if(a==='save'){saveDlg();return}
 var geoChg=function(){P.crop={x:0,y:0,w:1,h:1};P.ar=null;E.bkey='';commit();panel();draw()};
 if(a==='rl'){P.rot=(P.rot+3)%4;geoChg()}
 else if(a==='rr'){P.rot=(P.rot+1)%4;geoChg()}
 else if(a==='fh'){P.fh=P.fh?0:1;geoChg()}
 else if(a==='fv'){P.fv=P.fv?0:1;geoChg()}
 else if(a==='georeset'){P.rot=0;P.fh=0;P.fv=0;P.ang=0;geoChg()}
 else if(a==='cropreset'){P.crop={x:0,y:0,w:1,h:1};P.ar=null;commit();panel();draw()}
 else if(a==='adjreset'){SLIDERS.forEach(function(s){P[s[0]]=0});commit();panel();draw()}
 else if(a==='auto'){autoFix()}
}
function autoFix(){
 var b=getBase(),c=document.createElement('canvas');c.width=64;c.height=Math.max(1,Math.round(64*b.height/b.width));c.getContext('2d').drawImage(b,0,0,c.width,c.height);
 var d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,s=0,n=d.length/4,lo=255,hi=0,hist=new Array(256).fill(0);
 for(var i=0;i<d.length;i+=4){var l=Math.round(.299*d[i]+.587*d[i+1]+.114*d[i+2]);s+=l;hist[l]++}
 var acc=0,p1=0,p99=255;for(i=0;i<256;i++){acc+=hist[i];if(!p1&&acc>n*.01)p1=i;if(acc>n*.99){p99=i;break}}
 var mean=s/n,P=E.P;
 P.bri=Math.round(clamp((125-mean)*.35,-25,25));P.con=Math.round(clamp((255-(p99-p1))/255*55,0,30));P.sat=12;P.sharp=Math.max(P.sharp,18);
 commit();panel();draw();
}
document.addEventListener('input',function(e){
 if(!E)return;var t=e.target,P=E.P;
 if(t.dataset&&t.dataset.k){var v=+t.value;P[t.dataset.k]=v;var o=t.parentNode.querySelector('output');if(o)o.textContent=v;
  if(t.dataset.k==='ang'){E.bkey='';P.crop={x:0,y:0,w:1,h:1};P.ar=null}
  if(t.dataset.k==='size'&&E.tab==='size'){var info=Q('.pe-info');if(info){var d=curDims(),mx=Math.max(d.w,d.h),k=v/mx;info.innerHTML='सध्याची साईझ: <b>'+Math.round(d.w*k)+' × '+Math.round(d.h*k)+'</b> px (लांब बाजू '+v+')'}}
  draw();return}
 if(t.id==='peTxt'){P.text=t.value;draw()}
},true);
document.addEventListener('change',function(e){if(!E)return;var t=e.target;if(t.dataset&&t.dataset.k||t.id==='peTxt')commit()},true);
window.addEventListener('resize',function(){if(E){fitCanvas();cropUI()}});

/* ---------- save ---------- */
function saveDlg(){
 var d=document.createElement('div');d.className='pe-dlg';
 d.innerHTML='<div><b>फोटो कसा जतन करायचा?</b><button class="p" data-sv="replace">मूळ फोटो बदला</button><button class="s" data-sv="copy">नवीन प्रत म्हणून जतन करा</button><button class="c" data-sv="no">मागे</button></div>';
 Q('#pe').appendChild(d);
 d.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var m=b.dataset.sv;d.remove();if(m!=='no')doSave(m==='copy')});
}
async function doSave(asCopy){
 toast('जतन करत आहे…',true);
 try{
  var out=pipeline(E.img,E.P,99999,true),data=out.toDataURL('image/jpeg',E.P.q/100),thumb=scaled(out,640,.8);
  var p=photo(E.pid),id=E.pid;
  if(asCopy){
   var np=Object.assign({},p,{id:uid(),thumb:thumb,created:Date.now(),name:p.name?p.name+' (एडिट)':''});
   await DB.put('imgs',{id:np.id,data:data});await DB.put('photos',np);S.photos.push(np);id=np.id;
  }else{
   await DB.put('imgs',{id:p.id,data:data});p.thumb=thumb;await DB.put('photos',p);
   (S.orders||[]).forEach(function(o){var ch=false;o.items.forEach(function(it){if(it.pid===p.id){it.thumb=thumb;ch=true}});if(ch)saveOrder(o)});
  }
  var vw=S.viewer;if(vw&&asCopy){vw.ids.splice(vw.i+1,0,id);vw.i=vw.i+1}
  close();render();toast(asCopy?'नवीन प्रत जतन झाली':'फोटो अपडेट झाला');
 }catch(err){console.error(err);toast('जतन करता आले नाही')}
}
})();
