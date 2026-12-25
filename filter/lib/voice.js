/* Bhimashankar voice announcements (browser text-to-speech). One setting shared by both apps. */
(function(){
 var KEY='bh_voice',synth=window.speechSynthesis,cache=[];
 function cfg(){var c={on:true,name:'',rate:1};try{var j=JSON.parse(localStorage.getItem(KEY)||'{}');for(var k in j)c[k]=j[k]}catch(e){}return c}
 function save(c){try{localStorage.setItem(KEY,JSON.stringify(c))}catch(e){}}
 function voices(){try{cache=synth?synth.getVoices()||[]:[]}catch(e){cache=[]}return cache}
 function rank(v){var l=(v.lang||'').toLowerCase().replace('_','-');return l.indexOf('mr')===0?0:l.indexOf('hi')===0?1:l==='en-in'?2:l.indexOf('en')===0?3:4}
 function sorted(){return voices().slice().sort(function(a,b){return rank(a)-rank(b)||String(a.name).localeCompare(b.name)})}
 function pick(lang){var c=cfg(),all=voices(),v=null;
  if(c.name)v=all.filter(function(x){return x.name===c.name})[0]||null;
  if(!v){var pre=(lang||'mr').slice(0,2);v=all.filter(function(x){return(x.lang||'').toLowerCase().replace('_','-').indexOf(pre)===0})[0]||all.filter(function(x){return(x.lang||'').toLowerCase().indexOf('hi')===0})[0]||null}
  return v}
 function say(text,lang,force){
  var c=cfg();if(!synth||(!c.on&&!force)||!text)return false;
  try{
   synth.cancel();var u=new SpeechSynthesisUtterance(String(text));
   var v=pick(lang);if(v){u.voice=v;u.lang=v.lang}else u.lang={mr:'mr-IN',hi:'hi-IN',en:'en-IN'}[lang||'mr']||'mr-IN';
   u.rate=Math.max(.5,Math.min(1.6,Number(c.rate)||1));u.pitch=1;u.volume=1;
   synth.speak(u);return true}catch(e){return false}}
 function opts(sel){var h='<option value="">स्वयंचलित (फोनचा डिफॉल्ट)</option>',vs=sorted();
  vs.forEach(function(v){h+='<option value="'+String(v.name).replace(/"/g,'&quot;')+'"'+(v.name===sel?' selected':'')+'>'+String(v.name).replace(/</g,'&lt;')+' · '+v.lang+'</option>'});return h}
 function card(){
  var c=cfg();
  if(!synth)return '<div class="card" style="margin-bottom:14px"><h2>🔊 आवाज</h2><p class="sm mut" style="margin:0">या फोनच्या ब्राउझरमध्ये आवाजाची सोय नाही.</p></div>';
  return '<div class="card" style="margin-bottom:14px"><h2>🔊 आवाज (Voice)</h2>'
  +'<p class="sm mut" style="margin-top:0">बॉटल नोंदवली, ऑर्डर आली अशा वेळी app बोलून सांगतो. तुमच्या फोनमधील आवाज खाली निवडा.</p>'
  +'<label class="row" style="gap:10px;margin:8px 0;align-items:center"><input type="checkbox" data-vc="on" '+(c.on?'checked':'')+' style="width:22px;height:22px"><span>आवाज चालू</span></label>'
  +'<label class="sm mut" style="display:block;margin-top:8px">आवाज निवडा</label><select data-vc="voice" style="width:100%;padding:10px;border-radius:10px;border:1px solid #ccd6e6;font-size:15px;margin:4px 0">'+opts(c.name)+'</select>'
  +'<label class="sm mut" style="display:block;margin-top:8px">बोलण्याचा वेग</label><input type="range" data-vc="rate" min="0.6" max="1.4" step="0.1" value="'+(Number(c.rate)||1)+'" style="width:100%">'
  +'<button type="button" class="btn gr full" data-vc="test" style="margin-top:8px">▶ ऐकून पहा</button>'
  +'<p class="sm mut" id="vcnote" style="margin-bottom:0">'+(voices().length?'':'आवाजांची यादी लोड होत आहे…')+'</p></div>'}
 function refresh(){document.querySelectorAll('select[data-vc=voice]').forEach(function(s){s.innerHTML=opts(cfg().name)});document.querySelectorAll('#vcnote').forEach(function(n){n.textContent=voices().length?'':'या फोनमध्ये कोणताही आवाज सापडला नाही.'})}
 if(synth){try{synth.onvoiceschanged=refresh}catch(e){}voices();setTimeout(refresh,800)}
 document.addEventListener('change',function(e){var k=e.target&&e.target.getAttribute&&e.target.getAttribute('data-vc');if(!k)return;var c=cfg();
  if(k==='on')c.on=e.target.checked;else if(k==='voice')c.name=e.target.value;else return;save(c);
  if(k==='voice'||(k==='on'&&c.on))say('नमस्कार, भीमाशंकर ॲपचा आवाज',null,true)});
 document.addEventListener('input',function(e){if(e.target&&e.target.getAttribute&&e.target.getAttribute('data-vc')==='rate'){var c=cfg();c.rate=Number(e.target.value)||1;save(c)}});
 document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-vc=test]');if(b){if(!say('नमस्कार, रमेश पाटील यांची एक बॉटल नोंदवली आहे',null,true))alert('या फोनमध्ये आवाज चालत नाही')}});
 window.BHVoice={say:say,card:card,cfg:cfg};
})();
