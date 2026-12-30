// node tests/presensi-monitor.test.mjs
// Uji kontrak endpoint Apps Script tanpa Spreadsheet/kartu nyata.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const server=fs.readFileSync('apps-script/Code.gs','utf8');
const ui=fs.readFileSync('presensi.js','utf8');
new vm.Script(server,{filename:'Code.gs'});
new vm.Script(ui,{filename:'presensi.js'});
assert(server.includes("if (op === 'pantauTap')"),'endpoint monitor harus tersedia');
assert(ui.includes("Monitor tap · Piket"),'tab monitor harus tersedia');
assert(ui.includes('12000'),'poll 12 detik harus terpasang');
assert(ui.includes('monitorAwal !== null'),'poll pertama tidak boleh mengirim notifikasi historis');
assert(ui.includes('document.hidden'),'pemantauan berhenti saat tab tak terlihat');
assert(!ui.includes('p_uid'),'web tidak boleh meminta UID fisik');

// Ekstraksi blok operasi monitor dari fungsi server untuk uji perilaku read-only.
const marker="  if (op === 'pantauTap') {";
let start=server.indexOf(marker);
assert(start>=0);
let i=start+marker.length,depth=1;
for(;i<server.length && depth;i++) {
  if(server[i]==='{')depth++;
  if(server[i]==='}')depth--;
}
assert.equal(depth,0);
const snippet=server.slice(start,i);
const run=new Function('op','H','sheet_','SH','siswaSemua_','sekarangIso_','tglIso_','Utilities','zona_','bool_',snippet);
const newRow=(n,time,sid,result,off=false)=>['READER:'+n,new Date(time),new Date(time),'GATEA001',off,sid,result,'{hidden}'];
const rows=[
 newRow(1,'2026-12-29T07:00:00.000Z','S01','hadir'),
 newRow(2,'2026-12-30T00:05:00.000Z','S01','hadir'),
 newRow(3,'2026-12-30T00:08:00.000Z','S02','terlambat'),
 newRow(4,'2026-12-30T00:10:00.000Z','S03','tidak_dikenal'),
 newRow(5,'2026-12-30T00:14:00.000Z','S01','pulang',true)
];
const sheet={getLastRow:()=>rows.length+1,getRange:(row,col,count,width)=>{
 assert.equal(col,1);assert.equal(width,8);
 return {getValues:()=>rows.slice(row-2,row-2+count)};
}};
const deps=[()=>sheet,{tap:'TAP'},
 ()=>[{id:'S01',nama:'Nara Pertiwi',kelas:'IX-A'},{id:'S02',nama:'Bima Fiktif',kelas:'IX-B'}],
 ()=>'2026-12-30',
 d=>d.toISOString().slice(0,10),
 {formatDate:d=>d.toISOString().slice(11,16)},()=>'Asia/Jakarta',
 x=>x===true];
const denied=run('pantauTap',{monitorTap:false},...deps);
assert.equal(denied.ok,false,'guru tanpa hak tidak boleh membuka monitor');
const visible=run('pantauTap',{monitorTap:true},...deps);
assert.equal(visible.ok,true);
assert.equal(visible.terbaru.length,3,'hanya transaksi valid, hari yang sama, dan siswa terdaftar');
assert.deepEqual(visible.terbaru.map(x=>x.urut),[6,4,3]);
assert.equal(visible.terbaru[0].nama,'Nara Pertiwi');
assert.equal(visible.terbaru[0].tertunda,true);
assert.equal(visible.terbaru[0].jam,'00:14');
for(const row of visible.terbaru){
 assert(!('uid' in row) && !('nonce' in row) && !('p_tanda' in row) && !('nisn' in row));
}
assert(!server.includes('eval(b.') && !snippet.includes('appendRow') && !snippet.includes('setValues'));
const readme=fs.readFileSync('README.md','utf8');
assert(readme.includes('www.paypal.com/donate/?business=jatihisivalley%40gmail.com'));
assert(readme.includes('docs/gambar/qris-dukungan.png'));
assert(fs.existsSync('docs/gambar/qris-dukungan.png'));
assert(readme.includes('Google Spreadsheet')&&readme.includes('Supabase'));
console.log('PASS: monitor role, filtering TAP, offline delay, no secret fields, README donation & architecture');
