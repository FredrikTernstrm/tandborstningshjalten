/* app-release: 1.6 */
'use strict';
(() => {
const $=id=>document.getElementById(id), stage=document.querySelector('.stage'), art=$('privateArt'), setup=$('setup');
// Each Pages project has a unique storage key; not a security boundary between same-origin projects.
const dbName='tandborstningshjalten-local-v1:'+new URL('./',location.href).pathname;
let db, current=null, objectURL=null, busy=false;
const status=m=>{$('setupStatus').textContent=m;};
function openDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open(dbName,1);r.onupgradeneeded=()=>r.result.createObjectStore('local');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
function transaction(mode,action){return new Promise((resolve,reject)=>{const t=db.transaction('local',mode),req=action(t.objectStore('local'));t.oncomplete=()=>resolve(req.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||new Error('Avbruten lagring'));});}
// Validate/decode only locally. No upload or external image request.
async function valid(blob){
 if(!(blob instanceof Blob)||blob.size>25*1024*1024||blob.size<24)throw new Error('Välj en bild på högst 25 MB.');
 const bytes=new Uint8Array(await blob.slice(0,24).arrayBuffer());
 const png=[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v);
 const v=new DataView(bytes.buffer);
 const legacy=png&&v.getUint32(16)===941&&v.getUint32(20)===1672;
 const jpeg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 const webp=String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';
 const heif=String.fromCharCode(...bytes.slice(4,8))==='ftyp'&&['heic','heix','hevc','hevx','mif1','msf1'].includes(String.fromCharCode(...bytes.slice(8,12)));
 if(!png&&!jpeg&&!webp&&!heif)throw new Error('Välj ett JPG-, PNG- eller HEIC-foto.');
 const url=URL.createObjectURL(blob);try{const img=new Image();img.src=url;await img.decode();if(!img.naturalWidth||!img.naturalHeight)throw Error();}catch{throw new Error('Mobilen kunde inte läsa bilden. Prova att välja ett JPG- eller PNG-foto.');}finally{URL.revokeObjectURL(url);}
 return {blob,legacy};
}
function showArt(value){
 if(objectURL)URL.revokeObjectURL(objectURL);
 objectURL=URL.createObjectURL(value.blob);art.src=objectURL;art.hidden=false;current=value;const atmosphere=$('photoAtmosphere');if(value.legacy){atmosphere.removeAttribute('src');atmosphere.hidden=true;}else{atmosphere.src=objectURL;atmosphere.hidden=false;}
 stage.classList.toggle('photo-mode',!value.legacy);stage.hidden=false;setup.hidden=true;$('settings').hidden=false;
 window.dispatchEvent(new Event('brush-art'));
}
function showSetup(){stage.hidden=true;setup.hidden=false;$('settings').hidden=true;$('cancelSetup').hidden=!current;$('deleteArt').hidden=!current;}
$('settings').addEventListener('click',()=>{$('reset').click();showSetup();status('Bilden är sparad lokalt. Du kan välja en ny eller radera den.');});
$('cancelSetup').addEventListener('click',()=>{if(current&&!busy)showArt(current);});
$('choose').addEventListener('change',async e=>{const f=e.target.files[0];if(!f||busy)return;busy=true;e.target.disabled=true;try{if(!db)throw new Error('Lokal lagring är inte tillgänglig.');const value=await valid(f);await transaction('readwrite',s=>s.put(value.blob,'design'));showArt(value);try{await navigator.storage?.persist?.();}catch{}status('Bilden är sparad lokalt.');}catch(err){status(err.message||'Kunde inte spara bilden. Försök igen.');}finally{e.target.value='';e.target.disabled=false;busy=false;maybeReload();}});
$('deleteArt').addEventListener('click',async()=>{if(busy||!db||!confirm('Vill du ta bort den privata bilden från denna enhet?'))return;busy=true;try{await transaction('readwrite',s=>s.delete('design'));current=null;if(objectURL)URL.revokeObjectURL(objectURL);objectURL=null;art.removeAttribute('src');art.hidden=true;$('photoAtmosphere').removeAttribute('src');$('photoAtmosphere').hidden=true;showSetup();status('Bilden har raderats från appens lokala lagring.');}catch{status('Bilden kunde inte raderas. Försök igen.');}finally{busy=false;maybeReload();}});
(async()=>{try{db=await openDB();const blob=await transaction('readonly',s=>s.get('design'));if(blob)showArt(await valid(blob));else status('Välj ditt privata foto för att börja.');}catch{status('Lokal lagring kunde inte öppnas. Använd en vanlig webbläsarflik, inte privat läge.');}})();
const VERSION='1.6', swApi=navigator.serviceWorker, version=$('version');
let pending=null, reloading=false, registration=null, checking=false, initializing=true;
function maybeReload(){
 if(!pending||reloading||busy||initializing||document.hidden||document.activeElement===$('choose')||document.documentElement.dataset.brushing!=='idle')return;
 // Never clear IndexedDB or any website data. Guard against reload loops.
 const key='tandborstningshjalten-reload:'+pending;
 try{if(sessionStorage.getItem(key)){version.textContent='v'+VERSION+' · Öppna igen för uppdatering';return;}sessionStorage.setItem(key,'1');}catch{}
 reloading=true;location.reload();
}
function askVersion(){try{swApi?.controller?.postMessage({type:'VERSION'});}catch{}}
async function checkUpdate(){
 if(!registration||checking||document.hidden)return;
 checking=true;try{await registration.update();}catch{}finally{checking=false;askVersion();}
}
if(swApi){
 swApi.addEventListener('message',e=>{
  if(e.source!==swApi.controller||e.data?.type!=='VERSION'||typeof e.data.version!=='string')return;
  if(e.data.version===VERSION){pending=null;version.textContent='v'+VERSION;return;}
  pending=e.data.version;version.textContent='v'+VERSION+' · Uppdatering klar';maybeReload();
 });
 swApi.addEventListener('controllerchange',askVersion);
 window.addEventListener('brush-idle',maybeReload);
 window.addEventListener('focus',()=>{checkUpdate();maybeReload();});
 window.addEventListener('online',checkUpdate);
 window.addEventListener('pageshow',()=>{checkUpdate();maybeReload();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){checkUpdate();maybeReload();}});
 $('choose').addEventListener('blur',maybeReload);
 $('choose').addEventListener('cancel',maybeReload);
 setInterval(()=>{if(!document.hidden){checkUpdate();maybeReload();}},60000);
}
(async()=>{const el=$('offlineStatus');try{
 if(!swApi)throw new Error();
 registration=await swApi.register('./sw.js',{scope:'./',updateViaCache:'none'});
 await swApi.ready;
 el.textContent='Offlinepaketet är installerat. Testa gärna i flygplansläge.';
 askVersion();checkUpdate();
 }catch{el.textContent='Offlineinstallation kunde inte bekräftas. Öppna HTTPS-sidan och försök igen.';}
 finally{initializing=false;maybeReload();}
})();
})();
