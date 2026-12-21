/* Phone contacts picker (Chrome/Android). Falls back gracefully elsewhere. */
(function(){
var L={mr:{btn:'फोन संपर्कातून जोडा',or:'किंवा स्वतः माहिती भरा',na:'हा फोन/ब्राउझर संपर्क निवडण्यास समर्थन देत नाही. कृपया स्वतः भरा.',none:'कोणताही संपर्क निवडला नाही',added:'ग्राहक जोडले',skip:'आधीपासून आहेत'},
 en:{btn:'Add from phone contacts',or:'or enter details manually',na:'This phone/browser cannot open contacts. Please type manually.',none:'No contact selected',added:'customers added',skip:'already present'},
 hi:{btn:'फ़ोन संपर्क से जोड़ें',or:'या खुद जानकारी भरें',na:'यह फ़ोन/ब्राउज़र संपर्क चुनने का समर्थन नहीं करता। कृपया खुद भरें।',none:'कोई संपर्क नहीं चुना',added:'ग्राहक जोड़े',skip:'पहले से हैं'}};
function tx(l){return L[l]||L.mr}
function norm(n){var d=String(n||'').replace(/\D/g,'');if(d.length>10&&d.indexOf('91')===0)d=d.slice(2);if(d.length>10&&d.charAt(0)==='0')d=d.slice(1);if(d.length>10)d=d.slice(-10);return d}
function supported(){return !!(navigator.contacts&&navigator.contacts.select)}
function pick(){
 if(!supported())return Promise.reject({code:'na'});
 return navigator.contacts.select(['name','tel'],{multiple:true}).then(function(r){
  return (r||[]).map(function(c){return{name:((c.name&&c.name[0])||'').trim(),phone:norm(c.tel&&c.tel[0])}}).filter(function(c){return c.name||c.phone})
 })
}
window.BHContacts={pick:pick,supported:supported,norm:norm,tx:tx};
})();
