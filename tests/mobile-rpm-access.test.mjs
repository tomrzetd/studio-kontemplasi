// Node 22: node tests/mobile-rpm-access.test.mjs
// Kontrak editor RPM mobile + penjelasan batas hak, tanpa server sekolah.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const canvas=fs.readFileSync('canvas.js','utf8');
const akun=fs.readFileSync('akun.js','utf8');
const app=fs.readFileSync('app.js','utf8');
const html=fs.readFileSync('index.html','utf8');
new vm.Script(canvas,{filename:'canvas.js'});
new vm.Script(akun,{filename:'akun.js'});
new vm.Script(app,{filename:'app.js'});
assert(html.includes('.cvwrap.cv-list-mode .cv{display:none}'));
assert(html.includes('.cv-mobile-form') && html.includes('font-size:16px'));
assert(canvas.includes("max-width: 700px"),'HP membuka mode daftar lebih dahulu');
assert(canvas.includes("if (V.mode === 'graph' &&"),'jangan fit graf tersembunyi');
assert(canvas.includes('renderMobile(); bindBar(); bindCanvas(); bindMobile()'));
assert(canvas.includes('data-f="materi"')||canvas.includes('data-f=\\"materi\\"'));
assert(app.includes('Akun.infoAkses(k)'),'router memanggil ringkasan hak');
assert(app.includes('Akun.boleh(x)'),'tautan alternatif difilter hak');

const noop=()=>{};
const dom={
  querySelector(){return null;},activeElement:null
};
const win={App:{
  esc:s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),
  save:noop
}};
const ctx=vm.createContext({
  window:win,document:dom,
  requestAnimationFrame:noop,console
});
const exposed=canvas.replace('window.Kanvas = { mount, NT, MODELS };',
  'window.Kanvas = { mount, NT, MODELS }; window.__cvTest={V,NT,renderMobile,bindMobile,setMode};');
assert.notEqual(exposed,canvas);
vm.runInContext(exposed,ctx,{timeout:5000});
const {V,NT,renderMobile,bindMobile,setMode}=win.__cvTest;
const n={id:'M1',type:'murid',x:20,y:20,
  f:{v:40,a:25,k:35,kesiapan:'sedang',khusus:0,minat:'',awal:''}};
const n2={id:'M2',type:'murid',x:400,y:20,
  f:{v:40,a:25,k:35,kesiapan:'sedang',khusus:0,minat:'',awal:''}};
for(const item of [n,n2])item._out=NT.murid.run({},item.f);
const handlers={};
const sum={innerHTML:''};
const editor={
  contains(){return true;},dataset:{cvEditor:'M1'},querySelector(){return null;}
};
V.mobile={
  innerHTML:'',scrollTop:10,
  addEventListener:(name,cb)=>{handlers[name]=cb;},
  querySelector:(selector)=>selector.includes('summary')?sum:selector.includes('editor')?editor:null
};
V.g={nodes:[n,n2],wires:[],view:{x:0,y:0,z:.62},_fitted:false};
V.fokus='M1';V.mode='list';
renderMobile();
assert(V.mobile.innerHTML.includes('Profil Kelas'));
assert(V.mobile.innerHTML.includes('data-cv-focus="M2"'),'semua node punya navigasi');
assert(V.mobile.innerHTML.includes('data-cv-editor="M1"'));
assert(V.mobile.innerHTML.includes('data-f="minat"'),'form utuh terbaca di daftar');
assert(V.mobile.innerHTML.includes('Terhubung')===false || V.mobile.innerHTML.includes('Masukan:'));

// Navigasi tidak memodifikasi data graf.
bindMobile();
const oldView=JSON.stringify(V.g.view);
handlers.click({target:{closest:s=>s==='[data-cv-focus]'?{dataset:{cvFocus:'M2'}}:null}});
assert.equal(V.fokus,'M2');
assert.equal(V.mobile.scrollTop,0);
assert.equal(JSON.stringify(V.g.view),oldView);
assert(V.mobile.innerHTML.includes('data-cv-editor="M2"'));

// Form input memakai event yang sama; perubahan terjaga dalam model RPM.
let saved=0;
win.App.save=()=>{saved++;};
V.world={
  querySelector:()=>({
    contains:()=>true,
    querySelector:()=>({innerHTML:''})
  })
};
V.svg={innerHTML:''};
const input={
  id:'',type:'text',dataset:{f:'minat'},value:'Eksperimen sains kelas IX',
  closest:s=>s==='[data-cv-editor]'?{dataset:{cvEditor:'M2'},contains:()=>true}:null,
  matches:()=>true
};
handlers.input({target:input});
assert.equal(n2.f.minat,'Eksperimen sains kelas IX');
assert(saved>=1,'perubahan memicu simpan ke IndexedDB melalui App.save()');
assert(!n.f.minat,'node lain tetap utuh');

// Beralih ke graf tidak mengganti node dan tidak menyimpan layout sementara.
let pressed='';
V.wrap={classList:{toggle:noop}};
const modeButton={textContent:'',setAttribute:(k,v)=>{if(k==='aria-pressed')pressed=v;}};
dom.getElementById=(id)=>id==='gmode'?modeButton:null;
setMode('list');
assert.equal(pressed,'true');
assert.equal(V.g.nodes.length,2);

// Hak akses guru: Auto Jadwal ditolak; kepala sekolah atau wakakur diizinkan
// sesuai kebijakan HAK asli. Tidak pernah mengubah profil/server.
const serverProfile={token:'example',profil:{username:'guru38',peran:['guru']}};
const mockApp={esc:s=>s,I:{},VIEWS:{},Store:{get:async()=>null,set:noop},S:()=>({}),route:noop,toast:noop};
const acctContext=vm.createContext({
  window:{}, App:mockApp,
  URLSearchParams,location:{search:'',href:'https://example.test/'},
  document:{querySelector:()=>null},setTimeout:noop,console
});
const acctWithTest=akun.replace('  return { ready, api, url,',
  '  window.__setFakeAccount = a => { A = a; }; return { ready, api, url,');
assert.notEqual(acctWithTest,akun);
vm.runInContext(acctWithTest,acctContext,{timeout:3000});
acctContext.window.__setFakeAccount(serverProfile);
const Akun=acctContext.window.Akun;
assert.equal(Akun.boleh('auto'),false);
assert.equal(Akun.boleh('jadwal'),true);
assert.equal(Akun.infoAkses('auto').username,'guru38');
assert.equal(Akun.infoAkses('auto').roleLabels[0],'Guru mapel');
assert(Akun.infoAkses('auto').requiredLabels.includes('Wakakur'));
acctContext.window.__setFakeAccount({token:'example',profil:{username:'guru01',peran:['kepsek']}});
assert.equal(Akun.boleh('guru'),true);
assert.equal(Akun.boleh('auto'),false);
acctContext.window.__setFakeAccount({token:'example',profil:{username:'guru04',peran:['wakakur','guru']}});
assert.equal(Akun.boleh('auto'),true);
console.log('PASS: RPM mode daftar, form editable tersimpan, navigasi node, hak guru/kepsek/wakakur');
