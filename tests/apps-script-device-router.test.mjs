// node tests/apps-script-device-router.test.mjs
// Uji rute public perangkat dengan payload fiktif. Tidak memanggil Apps Script / database sungguhan.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync('apps-script/Code.gs','utf8');
new vm.Script(source,{filename:'Code.gs'});
assert.match(source,/catat_tap:\s*alatTap_,\s*lapor_alat:\s*alatLapor_/);
assert.match(source,/if \(rpc\) \{ try \{/,'rute pathInfo lama tetap tersedia');
assert.match(source,/function alatSah_\(id, pesan, tanda\)/);
assert.match(source,/getProperty\('ALAT:' \+ id\)/,'HMAC per alat tetap divalidasi');
const begin=source.indexOf('function doGet(e) {');
const end=source.indexOf('function keluar_(o)',begin);
assert(begin>0 && end>begin,'fungsi doGet dan doPost tersedia');
const handlers=source.slice(begin,end);
let taps=0,lapor=0;
const ctx={
  keluar_:x=>x,
  alatTap_: b=>{taps++;return {hasil:b.p_alat==='TESTALAT'?'format_salah':'tanda_salah'};},
  alatLapor_: b=>{lapor++;return {hasil:'format_salah'};},
  AKSI:{catat_tap:b=>{taps++;return {hasil:'format_salah'};},
        lapor_alat:b=>{lapor++;return {hasil:'format_salah'};}},
  VERSI:'0.7.3',
  ss_:()=>({getName:()=> 'CBT Contoh'}),
  Date,
  JSON,
  String
};
vm.runInNewContext(handlers,ctx,{timeout:3000});
const post=(body,pathInfo='')=>ctx.doPost({pathInfo,postData:{contents:JSON.stringify(body)}});
assert.equal(post({aksi:'lapor_alat',p_alat:'TESTALAT'}).hasil,'format_salah');
assert.equal(lapor,1,'laporan perangkat diproses pada POST /exec');
assert.equal(post({aksi:'catat_tap',p_alat:'TESTALAT'}).hasil,'format_salah');
assert.equal(taps,1,'tap kartu diproses pada POST /exec');
assert.equal(post({p_alat:'TESTALAT'},'rest/v1/rpc/lapor_alat').hasil,'format_salah');
assert.equal(lapor,2,'firmware lawas pathInfo tetap kompatibel');
assert.equal(post({aksi:'perintah_tidak_sah'}).ok,false);
assert.equal(ctx.doPost({postData:{contents:'not-json'}}).ok,false);
const root=ctx.doGet({});
assert.equal(root.ok,true);
assert(Number.isFinite(root.waktu_server),'GET /exec mengembalikan waktu_server');
assert.equal(ctx.doGet({pathInfo:'rest/v1/'}).ok,true,'legacy GET path masih berlaku');
console.log('PASS: Apps Script root POST dua aksi, legacy pathInfo, HMAC guard, GET waktu server');
