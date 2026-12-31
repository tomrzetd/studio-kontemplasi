/* Editor matriks jadwal: drag-drop atau ketuk, glow per guru, validasi konstrain langsung, notifikasi pemandu */
{
const A = () => window.App;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
let q = '', flt = 'semua', sel = null, drag = null, undo = [], hlT = null, issOpen = false, panelOpen = true;
const hue = t => Math.round((+t * 137.508) % 360);
const LV = { ok: 0, warn: 1, force: 2, err: 3 };
const worst = (...l) => l.reduce((a, b) => LV[b] > LV[a] ? b : a, 'ok');
const nm = t => { const g = A().GURU[t]; return g ? A().short(g.nama) : `kode ${t}`; };
const ms = m => A().MAP[m]?.singkat || m;
const parseKey = key => { const [h, j, k] = key.split('|'); return { h, j: +j, k }; };

/* ---------- indeks jadwal aktif ---------- */
function index(get) {
  const { D, keyOf } = A(); const g = {}, at = {}, cnt = {}, day = {}, kmd = {};
  A().kbmSlots().forEach(s => D.kelas.forEach(k => {
    const key = keyOf(s.hari, s.jam, k); const c = get(key) || [0, '']; g[key] = c; if (!c[0]) return;
    const hj = `${s.hari}|${s.jam}`; ((at[hj] ||= {})[c[0]] ||= []).push(k);
    cnt[`${k}|${c[1]}`] = (cnt[`${k}|${c[1]}`] || 0) + 1;
    day[`${c[0]}|${s.hari}`] = (day[`${c[0]}|${s.hari}`] || 0) + 1;
    (kmd[`${k}|${c[1]}|${s.hari}`] ||= []).push(s.jam);
  }));
  return { g, at, cnt, day, kmd };
}
const activeGet = () => { const { D, cell } = A(); const by = {}; D.jadwal.forEach(s => by[`${s.hari}|${s.jam}`] = s); return key => { const p = parseKey(key); const s = by[`${p.h}|${p.j}`]; return s ? cell(s, p.k) : [0, '']; }; };

/* ---------- pemeriksa konstrain ---------- */
function check(I, t, m, key, ex) {
  const { GURU, MAP, kelasRange, keyOf } = A(); const S = A().S(); const { h, j, k } = parseKey(key);
  const g = GURU[t], r = { lvl: 'ok', msgs: [] }, exs = new Set(ex);
  const err = x => { r.lvl = 'err'; r.msgs.push(x); }, frc = x => { r.lvl = worst(r.lvl, 'force'); r.msgs.push(x); }, wrn = x => { r.lvl = worst(r.lvl, 'warn'); r.msgs.push(x); };
  if (!g) { err('Guru tidak ditemukan di Data Guru.'); return r; }
  const a = g.ajar.find(x => x.mapel === m);
  if (!a || !a.kelas.includes(k)) err(`${nm(t)} tidak mengajar ${ms(m)} di kelas ${k}. Penugasan ${ms(m)}: ${a ? kelasRange(a.kelas) : '—'}.`);
  const others = (I.at[`${h}|${j}`]?.[t] || []).filter(k2 => !exs.has(keyOf(h, j, k2)));
  if (others.length) err(`Bentrok: ${nm(t)} sudah mengajar di ${others.join(', ')} pada ${h} jam ke-${j}.`);
  if (a && a.kelas.includes(k)) {
    const jp = MAP[m].jpTM; const c = (I.cnt[`${k}|${m}`] || 0) - ex.filter(x => parseKey(x).k === k && I.g[x]?.[1] === m).length;
    if (c >= jp) err(`${ms(m)} kelas ${k} sudah ${c}/${jp} JP. Hapus atau geser salah satu dulu.`);
  }
  if ((g.libur || []).some(x => x === h || x === `${h}-${j}` || x === String(j))) frc(`${h} jam ke-${j} termasuk jam libur ${nm(t)} di Data Guru.`);
  const mx = g.maxHari || S.ajOpt.maxHari; const dc = (I.day[`${t}|${h}`] || 0) - ex.filter(x => parseKey(x).h === h && I.g[x]?.[0] === t).length;
  if (dc + 1 > mx) frc(`${nm(t)} akan mengajar ${dc + 1} JP pada ${h} (maksimal ${mx}).`);
  const jams = (I.kmd[`${k}|${m}|${h}`] || []).filter(x => !exs.has(keyOf(h, x, k)));
  if (jams.length && !jams.some(x => Math.abs(x - j) === 1)) wrn(`${ms(m)} ${k} sudah ada pada ${h} jam ke-${jams.join(', ')}; blok jadi terpecah dalam sehari.`);
  else if (jams.length >= 3) wrn(`${ms(m)} ${k} menjadi ${jams.length + 1} JP dalam satu hari.`);
  return r;
}
function suggest(I, t, m, k, n = 3) {
  const out = []; for (const s of A().kbmSlots()) { const key = A().keyOf(s.hari, s.jam, k); if (I.g[key][0]) continue; if (check(I, t, m, key, [key]).lvl === 'ok') out.push(`${s.hari} jam ${s.jam}`); if (out.length >= n) break; }
  return out;
}
function evalOp(I, op, key) {
  if (op.type === 'pkg') { const r = check(I, op.t, op.m, key, [key]); const cur = I.g[key]; if (cur[0] && r.lvl === 'ok') { r.lvl = 'warn'; r.msgs.push(`Menggantikan ${cur[0]} ${ms(cur[1])}.`); } return r; }
  if (key === op.key) return { lvl: 'err', msgs: ['Posisi sama.'] };
  const v = I.g[op.key], w = I.g[key];
  const r1 = check(I, v[0], v[1], key, [op.key, key]);
  const r2 = w[0] ? check(I, w[0], w[1], op.key, [op.key, key]) : { lvl: 'ok', msgs: [] };
  return { lvl: worst(r1.lvl, r2.lvl), msgs: [...r1.msgs, ...r2.msgs.map(x => `Tukar balik: ${x}`)] };
}

/* ---------- isu jadwal keseluruhan ---------- */
function issues(I) {
  const { GURU, MAP, D, keyOf } = A(); const S = A().S(); const out = [];
  Object.entries(I.at).forEach(([hj, m]) => Object.entries(m).forEach(([t, ks]) => { if (ks.length > 1) { const [h, j] = hj.split('|'); out.push({ lvl: 'err', txt: `Bentrok ${nm(t)}: ${ks.join(' & ')} pada ${h} jam ke-${j}`, keys: ks.map(k => keyOf(h, j, k)), t }); } }));
  Object.entries(I.g).forEach(([key, c]) => { if (!c[0]) return; const { h, j, k } = parseKey(key); const g = GURU[c[0]]; const a = g?.ajar.find(x => x.mapel === c[1]);
    if (!a || !a.kelas.includes(k)) out.push({ lvl: 'err', txt: `${c[0]} ${ms(c[1])} di ${k} (${h} jam ${j}) di luar penugasan guru`, keys: [key], t: c[0] });
    else if (S.ajOpt.hormatiLibur && (g.libur || []).some(x => x === h || x === `${h}-${j}` || x === String(j))) out.push({ lvl: 'force', txt: `${nm(c[0])} dijadwalkan pada jam liburnya (${h} jam ${j}, ${k})`, keys: [key], t: c[0] });
  });
  D.kelas.forEach(k => D.mapel.forEach(m => { const n = I.cnt[`${k}|${m.id}`] || 0; if (n > m.jpTM) out.push({ lvl: 'err', txt: `${m.singkat} ${k}: ${n} JP, melebihi ${m.jpTM}`, keys: Object.keys(I.g).filter(x => parseKey(x).k === k && I.g[x][1] === m.id) }); }));
  Object.entries(I.day).forEach(([td, n]) => { const [t, h] = td.split('|'); const g = GURU[t]; const mx = g?.maxHari || S.ajOpt.maxHari; if (g && n > mx) out.push({ lvl: 'force', txt: `${nm(t)} mengajar ${n} JP pada ${h} (maks ${mx})`, keys: Object.keys(I.g).filter(x => parseKey(x).h === h && I.g[x][0] === +t), t: +t }); });
  return out.sort((a, b) => LV[b.lvl] - LV[a.lvl]);
}

/* ---------- paket guru × mapel ---------- */
function packages(I) {
  const { MAP } = A(); const S = A().S(); const out = [];
  S.gl.forEach(g => g.ajar.forEach(a => { const jp = MAP[a.mapel]?.jpTM || 0; if (!jp) return;
    const per = a.kelas.map(k => { let n = 0; Object.entries(I.g).forEach(([key, c]) => { if (c[0] === g.kode && c[1] === a.mapel && parseKey(key).k === k) n++; }); return { k, n }; });
    const placed = per.reduce((s, x) => s + Math.min(x.n, jp), 0), target = a.kelas.length * jp, sisa = target - placed;
    out.push({ t: g.kode, m: a.mapel, nama: g.nama, kelas: a.kelas, per, jp, placed, target, sisa });
  }));
  return out;
}
function rawan(I, p) {
  if (!p.sisa) return false; let free = 0;
  for (const x of p.per) { if (x.n >= p.jp) continue; for (const s of A().kbmSlots()) { const key = A().keyOf(s.hari, s.jam, x.k); if (!I.g[key][0] && check(I, p.t, p.m, key, [key]).lvl !== 'err') free++; } }
  return free < p.sisa;
}

/* ---------- notifikasi pemandu ---------- */
function guide(lvl, title, msgs = [], actions = [], ttl) {
  let box = $('#gts'); if (!box) { box = document.createElement('div'); box.id = 'gts'; box.className = 'gts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
  const el = document.createElement('div'); el.className = `gt ${lvl}`; el.setAttribute('role', lvl === 'err' ? 'alert' : 'status');
  el.innerHTML = `<button class="gx" aria-label="Tutup">×</button><b>${A().esc(title)}</b>${msgs.length ? `<ul>${msgs.map(m => `<li>${A().esc(m)}</li>`).join('')}</ul>` : ''}${actions.length ? `<div class="row">${actions.map((a, i) => `<button class="btn sm2 ${i === 0 ? 'pri' : ''}" data-ga="${i}">${A().esc(a[0])}</button>`).join('')}</div>` : ''}`;
  el.onclick = e => { if (e.target.closest('.gx')) el.remove(); const b = e.target.closest('[data-ga]'); if (b) { actions[+b.dataset.ga][1](); el.remove(); } };
  box.appendChild(el); while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => el.remove(), ttl || (lvl === 'ok' ? 3500 : actions.length ? 12000 : 8000));
  return el;
}

/* ---------- operasi ---------- */
function snapshot() { const S = A().S(); undo.push(JSON.stringify({ jedit: S.jedit, jgen: S.jgen, jgenMeta: S.jgenMeta })); if (undo.length > 60) undo.shift(); }
function commit(changes) { snapshot(); changes.forEach(([k, v]) => A().setCellKey(k, v)); A().save(); refresh(); }
function doUndo() { if (!undo.length) { guide('warn', 'Tidak ada langkah untuk diurungkan'); return; } const S = A().S(); Object.assign(S, JSON.parse(undo.pop())); A().save(); refresh(); guide('ok', 'Langkah terakhir diurungkan'); }
function act(op, key, force) {
  const I = index(activeGet()); const r = evalOp(I, op, key); const { h, j, k } = parseKey(key);
  const label = op.type === 'pkg' ? `${op.t} ${ms(op.m)} → ${k} ${h} jam ${j}` : `${I.g[op.key][0]} ${ms(I.g[op.key][1])} → ${k} ${h} jam ${j}`;
  if (r.lvl === 'err') {
    const t = op.type === 'pkg' ? op.t : I.g[op.key][0], m = op.type === 'pkg' ? op.m : I.g[op.key][1];
    const sg = A().GURU[t]?.ajar.some(a => a.mapel === m && a.kelas.includes(k)) ? suggest(I, t, m, k) : [];
    guide('err', `Tidak bisa: ${label}`, [...r.msgs, ...(sg.length ? [`Jam kosong yang aman di ${k}: ${sg.join(', ')}.`] : [])]); return;
  }
  const run = () => { if (op.type === 'pkg') commit([[key, [op.t, op.m]]]); else { const v = I.g[op.key], w = I.g[key]; commit([[key, v], [op.key, w[0] ? w : [0, '']]]); } };
  if (r.lvl === 'force' && !force) { guide('force', `Perlu konfirmasi: ${label}`, r.msgs, [['Tetap tempatkan', () => act(op, key, true)], ['Batal', () => { }]]); return; }
  run();
  if (r.lvl !== 'ok') guide(r.lvl === 'force' ? 'force' : 'warn', `Ditempatkan dengan catatan: ${label}`, r.msgs, [['Urungkan', doUndo]]);
  else flash([key, ...(op.type === 'cell' ? [op.key] : [])]);
}
function del(key) { const I = index(activeGet()); const c = I.g[key]; if (!c[0]) return; commit([[key, [0, '']]]); guide('ok', `${c[0]} ${ms(c[1])} dihapus dari ${parseKey(key).k}`, [], [['Urungkan', doUndo]]); }
function flash(keys) { keys.forEach(k => { const td = $(`#mxwrap td[data-key="${CSS.escape(k)}"]`); if (td) { td.classList.remove('flash'); void td.offsetWidth; td.classList.add('flash'); } }); }

/* ---------- tampilan ---------- */
const chip = (t, m, key, o = {}) => `<div class="mc${o.bad ? ' bad' : ''}${o.pin ? ' pin' : ''}${o.sel ? ' sel' : ''}" ${o.ro ? '' : 'draggable="true"'} data-t="${t}" data-key="${key}" style="--h:${hue(t)}" title="${A().esc(A().GURU[t]?.nama || 'kode ' + t)} · ${A().esc(A().MAP[m]?.nama || m)}"><b>${t}</b><span>${ms(m)}</span>${o.pin ? '<svg class="i" viewBox="0 0 24 24" style="width:13px;height:13px"><path d="M12 21v-6M8 4h8l-1 6 3 3H6l3-3z"/></svg>' : ''}${o.ro ? '' : '<button class="x" data-del tabindex="-1" aria-label="Hapus">×</button>'}</div>`;
function table(get, o = {}) {
  const { D, keyOf, esc } = A(); const I = o.I || index(get); const bad = o.bad || new Set();
  let h = `<table class="mxj"><thead><tr><th class="sh">Hari</th><th class="sj">Jam</th>${D.kelas.map(k => `<th>${A().ROMAWI[k[0]]} ${k.slice(1)}</th>`).join('')}</tr></thead><tbody>`;
  D.hari.forEach(day => { const rows = D.jadwal.filter(s => s.hari === day);
    rows.forEach((s, i) => { h += `<tr class="${s.jenis === 'kbm' ? '' : 'rest'}${i === rows.length - 1 ? ' dend' : ''}">${i === 0 ? `<td class="sh" rowspan="${rows.length}"><span>${day}</span></td>` : ''}`;
      if (s.jenis !== 'kbm') { h += `<td class="sj"><small>${s.mulai}</small></td><td colspan="${D.kelas.length}" class="rl"><span>${esc(s.label || '')}</span></td></tr>`; return; }
      h += `<td class="sj"><b>${s.jam}</b><small>${s.mulai}–${s.selesai}</small></td>`;
      D.kelas.forEach(k => { const key = keyOf(day, s.jam, k); const c = I.g[key];
        h += `<td data-key="${key}"${o.pinnable ? ` data-pin="${key}" data-c="${c[0]}|${c[1]}"` : ''}>${c[0] ? chip(c[0], c[1], key, { ro: o.ro, bad: bad.has(key), pin: o.pins?.[key], sel: sel?.type === 'cell' && sel.key === key }) : ''}</td>`; });
      h += '</tr>'; });
  });
  return h + '</tbody></table>';
}
function listHTML(I) {
  const ps = packages(I); const ql = q.toLowerCase();
  const rows = ps.map(p => ({ ...p, rw: rawan(I, p) })).filter(p => (flt === 'semua' || (flt === 'sisa' && p.sisa > 0) || (flt === 'tuntas' && !p.sisa) || (flt === 'rawan' && p.rw)) && (!ql || `${p.t} ${p.nama} ${A().MAP[p.m].nama} ${ms(p.m)} ${p.kelas.join(' ')}`.toLowerCase().includes(ql)));
  const cnt = { semua: ps.length, sisa: ps.filter(p => p.sisa).length, tuntas: ps.filter(p => !p.sisa).length };
  $$('#mxf [data-f]').forEach(b => { const n = b.querySelector('i'); if (n && cnt[b.dataset.f] !== undefined) n.textContent = cnt[b.dataset.f]; });
  return rows.map(p => `<div class="pk${p.sisa ? '' : ' done'}${sel?.type === 'pkg' && sel.t === p.t && sel.m === p.m ? ' sel' : ''}" draggable="true" data-t="${p.t}" data-m="${p.m}" style="--h:${hue(p.t)}" title="${p.per.map(x => `${x.k}: ${x.n}/${p.jp}`).join(' · ')}">
    <div class="t1"><code>${p.t}</code><span class="nm">${A().esc(A().short(p.nama))} · ${A().esc(A().MAP[p.m].nama)}</span><span class="cnt">${p.placed}/${p.target}</span></div>
    <div class="bar"><i style="width:${p.target ? p.placed / p.target * 100 : 0}%"></i></div>
    <div class="t2"><span>${A().kelasRange(p.kelas)}</span><span>${p.rw ? '<em class="rw">rawan</em> ' : ''}${p.sisa ? `Sisa ${p.sisa} JP` : 'Tuntas'}</span></div></div>`).join('') || '<p class="sm" style="padding:8px">Tidak ada paket yang cocok.</p>';
}
function topHTML(I, iss) {
  const S = A().S(); const filled = Object.values(I.g).filter(c => c[0]).length; const total = Object.keys(I.g).length;
  const target = packages(I).reduce((s, p) => s + p.target, 0); const placed = packages(I).reduce((s, p) => s + p.placed, 0);
  const nErr = iss.filter(x => x.lvl === 'err').length;
  return `<div class="mxstats"><div><span>Guru mengajar</span><b>${S.gl.filter(g => g.ajar.length).length}</b></div><div><span>Target JP</span><b>${target}</b></div><div class="ok"><span>Terisi sesuai penugasan</span><b>${placed} <small>(${target ? Math.round(placed / target * 100) : 0}%)</small></b></div><div class="${nErr ? 'bad' : iss.length ? 'warn' : 'ok'}"><span>Isu konstrain</span><b>${iss.length}</b></div><div><span>Sel kosong</span><b>${total - filled}</b></div></div>
  ${iss.length ? `<details class="mxiss" ${issOpen ? 'open' : ''}><summary><b>${iss.length} isu konstrain</b> <span class="sm">· klik isu untuk menandai selnya</span></summary><ul>${iss.slice(0, 80).map((x, i) => `<li class="${x.lvl}" data-iss="${i}">${A().esc(x.txt)}</li>`).join('')}</ul></details>` : '<div class="mxok">Tidak ada bentrok atau pelanggaran konstrain.</div>'}`;
}
function view() {
  const S = A().S();
  return `<div id="mxroot" class="mxroot">
  <div class="mxbar"><button class="btn sm2" id="mxundo" ${undo.length ? '' : 'disabled'}>Urungkan</button><button class="btn sm2 pri" id="mxfill">${A().icon('bolt')}Isi sisa otomatis</button><button class="btn sm2" id="mxclear">Kosongkan (mulai manual)</button>${S.jgen || Object.keys(S.jedit).length ? '<button class="btn sm2" id="mxoff">Kembali ke jadwal resmi</button>' : ''}<button class="btn sm2" id="mxexp">${A().icon('dl')}Ekspor .xlsx</button><span class="sm mxhint">Seret kartu guru ke sel, atau ketuk kartu lalu ketuk sel. Seret chip ke sel lain untuk geser/tukar; seret ke daftar guru atau tekan × untuk menghapus.</span></div>
  <div id="mxtop"></div>
  <div class="mxed${panelOpen ? '' : ' closed'}">
   <aside class="card mxpanel" id="mxpanel"><div class="row" style="justify-content:space-between"><b>Daftar guru / mapel</b><button class="btn sm2 mxtog" id="mxtog" aria-expanded="${panelOpen}">${panelOpen ? 'Sembunyikan' : 'Tampilkan'}</button></div>
    <div class="mxpb"><input id="mxq" placeholder="Cari guru, mapel, kelas…" value="${A().esc(q)}" aria-label="Cari guru"><div class="seg" id="mxf">${[['semua', 'Semua'], ['sisa', 'Sisa'], ['tuntas', 'Tuntas'], ['rawan', 'Rawan']].map(([k, l]) => `<button data-f="${k}" class="${flt === k ? 'on' : ''}">${l}${k !== 'rawan' ? ' <i></i>' : ''}</button>`).join('')}</div><div class="mxlist" id="mxlist"></div></div></aside>
   <div class="mxwrap" id="mxwrap"></div>
  </div></div>`;
}
function refresh() {
  const root = $('#mxroot'); if (!root) return;
  const I = index(activeGet()); const iss = issues(I); const bad = new Set(iss.filter(x => x.lvl === 'err').flatMap(x => x.keys));
  root._iss = iss;
  $('#mxtop', root).innerHTML = topHTML(I, iss);
  const L = $('#mxlist', root), sl = L.scrollTop; L.innerHTML = listHTML(I); L.scrollTop = sl;
  const W = $('#mxwrap', root), sx = W.scrollLeft, sy = W.scrollTop; W.innerHTML = table(null, { I, bad }); W.scrollLeft = sx; W.scrollTop = sy;
  const u = $('#mxundo', root); if (u) u.disabled = !undo.length;
  if (sel) mark(sel); if (hlT) setGlow(root, hlT);
}
function setGlow(root, t) {
  $$('.mc.glow', root).forEach(x => x.classList.remove('glow')); root.classList.toggle('focus', !!t);
  if (t) $$(`.mc[data-t="${t}"]`, root).forEach(x => x.classList.add('glow'));
}
function bindGlow(root) {
  root.addEventListener('mouseover', e => { if (drag) return; const el = e.target.closest('[data-t]'); const t = el ? el.dataset.t : (sel ? String(selT()) : null); if (t === hlT) return; hlT = t; setGlow(root, t); });
  root.addEventListener('mouseleave', () => { hlT = sel ? String(selT()) : null; setGlow(root, hlT); });
}
function selT() { if (!sel) return null; if (sel.type === 'pkg') return sel.t; return index(activeGet()).g[sel.key]?.[0]; }
function mark(op) {
  const I = index(activeGet()); const tOp = op.type === 'pkg' ? op.t : I.g[op.key][0]; const mOp = op.type === 'pkg' ? op.m : I.g[op.key][1];
  const teach = new Set(A().GURU[tOp]?.ajar.filter(a => a.mapel === mOp).flatMap(a => a.kelas) || []);
  $$('#mxwrap td[data-key]').forEach(td => { const key = td.dataset.key; if (op.type === 'cell' && key === op.key) { td.dataset.d = 'src'; return; }
    if (op.type === 'pkg' && !teach.has(parseKey(key).k)) { td.dataset.d = 'err'; return; }
    td.dataset.d = evalOp(I, op, key).lvl; });
}
const unmark = () => $$('#mxwrap td[data-d]').forEach(td => { delete td.dataset.d; td.classList.remove('over'); });
function bind() {
  const root = $('#mxroot'); if (!root) return; refresh(); bindGlow(root);
  $('#mxundo').onclick = doUndo;
  $('#mxexp').onclick = () => A().exportJadwalXlsx(true);
  $('#mxfill').onclick = () => { const b = $('#mxfill'); b.disabled = true; const note = guide('ok', 'Engine mengisi sisa jadwal…', ['Sel yang sudah terisi sesuai penugasan dipertahankan sebagai kunci.'], [], 60000);
    snapshot(); A().fillRest(res => { note.remove(); b.disabled = false; refresh(); guide(res.missing.length ? 'warn' : 'ok', res.missing.length ? `Terisi ${res.stats.placed}/${res.stats.target} JP; ${res.missing.length} paket belum masuk` : `Lengkap: ${res.stats.placed}/${res.stats.target} JP tanpa bentrok`, res.missing.slice(0, 6).map(m => `${nm(m.t)} ${ms(m.m)} ${m.k} (${m.jp} JP): ${m.why}`), [['Urungkan', doUndo]]); }); };
  $('#mxclear').onclick = () => A().dialog('Kosongkan seluruh jadwal?', '<p>Semua sel KBM dikosongkan agar jadwal bisa disusun manual dari daftar guru. Jadwal resmi tetap tersimpan; langkah ini bisa diurungkan.</p>', [['Kosongkan', ov => { snapshot(); A().clearAll(); ov.remove(); refresh(); guide('ok', 'Jadwal dikosongkan', ['Seret kartu guru di kiri ke sel, atau tekan “Isi sisa otomatis” setelah menempatkan beberapa sel kunci.']); }]]);
  const off = $('#mxoff'); if (off) off.onclick = () => { snapshot(); const S = A().S(); S.jgen = null; S.jgenMeta = null; S.jedit = {}; A().save(); A().route(); guide('ok', 'Kembali ke jadwal resmi', [], [['Urungkan', doUndo]]); };
  $('#mxtog').onclick = () => { panelOpen = !panelOpen; root.querySelector('.mxed').classList.toggle('closed', !panelOpen); $('#mxtog').textContent = panelOpen ? 'Sembunyikan' : 'Tampilkan'; $('#mxtog').setAttribute('aria-expanded', panelOpen); };
  let tq; $('#mxq').oninput = e => { clearTimeout(tq); tq = setTimeout(() => { q = e.target.value; $('#mxlist').innerHTML = listHTML(index(activeGet())); }, 180); };
  $('#mxf').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; flt = b.dataset.f; $$('#mxf [data-f]').forEach(x => x.classList.toggle('on', x === b)); $('#mxlist').innerHTML = listHTML(index(activeGet())); };
  root.addEventListener('toggle', e => { if (e.target.classList?.contains('mxiss')) issOpen = e.target.open; }, true);
  root.addEventListener('click', e => {
    const li = e.target.closest('[data-iss]'); if (li) { const x = root._iss[+li.dataset.iss]; flash(x.keys); const td = $(`#mxwrap td[data-key="${CSS.escape(x.keys[0])}"]`); td?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' }); return; }
    const dl = e.target.closest('[data-del]'); if (dl) { e.stopPropagation(); del(dl.closest('.mc').dataset.key); return; }
    const td = e.target.closest('#mxwrap td[data-key]');
    if (sel && td) { const op = sel; sel = null; unmark(); if (!(op.type === 'cell' && op.key === td.dataset.key)) act(op, td.dataset.key); else refresh(); return; }
    const mc = e.target.closest('.mc'); if (mc) { sel = { type: 'cell', key: mc.dataset.key }; refresh(); guide('ok', `Dipilih ${mc.dataset.t} ${mc.querySelector('span').textContent}`, ['Ketuk sel tujuan untuk geser/tukar. Hijau aman, kuning catatan, oranye perlu konfirmasi, arsir merah melanggar.'], [], 4000); return; }
    const pk = e.target.closest('.pk'); if (pk) { const t = +pk.dataset.t, m = pk.dataset.m; sel = sel?.type === 'pkg' && sel.t === t && sel.m === m ? null : { type: 'pkg', t, m }; refresh(); if (!sel) unmark(); else if (matchMedia('(max-width:900px)').matches) $('#mxwrap').scrollIntoView({ behavior: 'smooth' }); return; }
    if (sel && !e.target.closest('.mxpanel')) { sel = null; unmark(); refresh(); }
  });
  root.addEventListener('dragstart', e => { const pk = e.target.closest('.pk'), mc = e.target.closest('.mc');
    drag = pk ? { type: 'pkg', t: +pk.dataset.t, m: pk.dataset.m } : mc ? { type: 'cell', key: mc.dataset.key } : null; if (!drag) return;
    e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', JSON.stringify(drag));
    const t = String(drag.type === 'pkg' ? drag.t : mc.dataset.t); hlT = t; setTimeout(() => { setGlow(root, t); mark(drag); }, 0); });
  root.addEventListener('dragover', e => { if (!drag) return; const td = e.target.closest('#mxwrap td[data-key]'); const pn = e.target.closest('#mxpanel');
    if (td || (pn && drag.type === 'cell')) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }
    $$('#mxwrap td.over').forEach(x => x !== td && x.classList.remove('over')); if (td) td.classList.add('over'); });
  root.addEventListener('drop', e => { if (!drag) return; e.preventDefault(); const op = drag; drag = null; unmark();
    const td = e.target.closest('#mxwrap td[data-key]'); if (td) act(op, td.dataset.key); else if (e.target.closest('#mxpanel') && op.type === 'cell') del(op.key); });
  root.addEventListener('dragend', () => { drag = null; unmark(); hlT = null; setGlow(root, null); });
}
document.addEventListener('keydown', e => { if (!$('#mxroot')) return; if (e.key === 'Escape' && sel) { sel = null; unmark(); refresh(); } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) { e.preventDefault(); doUndo(); } });

/* tabel baca-saja untuk pratinjau Auto Jadwal */
function readonly(get, pins) { const I = index(get); const iss = issues(I); return { html: `<div class="mxroot" id="mxro"><div class="mxwrap" style="max-height:72vh">${table(get, { I, ro: true, pinnable: true, pins, bad: new Set(iss.filter(x => x.lvl === 'err').flatMap(x => x.keys)) })}</div></div>`, iss }; }
function bindReadonly() { const r = $('#mxro'); if (r) bindGlow(r); }

window.Matrix = { view, bind, readonly, bindReadonly, index, issues, guide };
}
