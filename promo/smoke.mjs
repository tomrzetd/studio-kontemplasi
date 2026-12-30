// Node 20+: node promo/smoke.mjs
// Smoke deterministic tanpa browser dan TANPA akun/server sekolah nyata.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
const match=html.match(/<script>([\s\S]*?)<\/script>/);
assert(match,'Script promo ditemukan');
assert(!/fetch\s*\(|XMLHttpRequest|google\.script\.run/.test(match[1]),'Promo tidak menghubungi server');
const handlers={}, fields={};
const app={innerHTML:'',addEventListener:(name,fn)=>{handlers[name]=fn;}};
const store={};
const document={
 getElementById(id){return id==='app'?app:(fields[id]||null);},
 createElement(){return {setAttribute(){},remove(){},isConnected:false};},
 body:{appendChild(){}}
};
const window={};
vm.runInNewContext(match[1],{
 document,window,sessionStorage:{
   getItem(k){return store[k]||null;},
   setItem(k,v){store[k]=v;}
 },
 confirm(){return true;},setTimeout(){}
},{timeout:3000});

const click=(selector)=>{
 handlers.click({target:{closest(query){
   return query===selector?{
     getAttribute(name){return name==='data-nav'?'reader':null;}
   }:null;
 }}});
};
const nav=(name)=>{
 handlers.click({target:{closest(query){
   return query==='[data-view],[data-nav]'?{
     getAttribute(attr){return attr==='data-nav'?name:null;}
   }:null;
 }}});
};
function login(role,username,password){
 fields.role={value:role};fields.user={value:username};fields.pass={value:password};
 click('#enter');
}
assert(app.innerHTML.includes('Masuk ke akun demo'));
assert.equal(window.StudioPromoTest.roleNames.length,5);
login('operator','operator.demo','incorrect');
assert.equal(window.StudioPromoTest.getState().role,null,'sandi salah ditolak');
login('kepsek','kepsek.demo','demo2026');
assert.equal(window.StudioPromoTest.getState().role,'kepsek');
assert(!app.innerHTML.includes('Reader RFID virtual'),'kepsek tidak bisa menjalankan reader');
click('#switch');
login('guru','guru.demo','demo2026');
assert.equal(window.StudioPromoTest.getState().role,'guru');
click('#switch');
login('wakakur','wakakur.demo','demo2026');
assert.equal(window.StudioPromoTest.getState().role,'wakakur');
click('#switch');
login('operator','operator.demo','demo2026');
nav('reader');
assert(app.innerHTML.includes('Reader RFID virtual'));
click('#tap');
assert.equal(window.StudioPromoTest.getState().records.S001.masuk,'07:05');
click('#tap');
assert.equal(window.StudioPromoTest.getState().log.length,1,'tap ganda tidak diduplikasi');
handlers.change({target:{id:'tap-mode',value:'pulang'}});
handlers.change({target:{id:'tap-time',value:'14:10'}});
click('#tap');
assert.equal(window.StudioPromoTest.getState().records.S001.pulang,'14:10');
assert.equal(window.StudioPromoTest.getState().log.length,2);
click('#switch');
login('ortu','0099000001','123456');
assert.equal(window.StudioPromoTest.getState().role,'ortu');
assert(app.innerHTML.includes('Presensi anak tercatat'),'portal orang tua membaca data tap demo');
assert(app.innerHTML.includes('14:10'),'portal memuat jam pulang');
assert(!app.innerHTML.includes('Reader RFID virtual'),'ortu tidak punya kendali alat');
assert(store['studio-promo-demo-v1'],'persistensi hanya sessionStorage terpisah');
console.log('PASS: 5 peran, sandi salah, MIFARE virtual masuk/pulang, anti tap ganda, portal ortu');
