/* AJ — engine Auto Jadwal (pengembangan dari AutoJadwal Progressive v2.3).
   Perbaikan utama terhadap engine lama:
   1. Kebutuhan dihitung dari PENUGASAN (guru × mapel × kelas × JP tatap muka), bukan dari kolom beban,
      sehingga JP per kelas tidak pernah melewati batas mapel; guru boleh punya lebih dari satu mapel.
   2. Struktur jam nyata per hari (Senin 7, Selasa 8, Rabu 7, Kamis 8, Jumat 3 jam KBM), lengkap dengan segmen istirahat.
   3. Blok 2 JP tidak dipecah sembarangan; satu mapel hanya satu blok per hari per kelas (aturan keras, dilonggarkan bertahap).
   4. Perbaikan konflik dengan ejection chain: blok yang menghalangi dipindah ke tempat lain, bukan langsung menyerah.
   5. Fase poles (local search) menurunkan penalti lunak: lintas istirahat, beban harian guru, preferensi, jam akhir.
   6. Diagnosis per paket yang gagal: alasan konkret (jam bersama guru-kelas habis, libur, beban harian).
   Fungsi murni: dapat dijalankan di Web Worker maupun di thread utama. */
function AJengine() {
  function rng(seed) { let s = (seed >>> 0) || 88172645; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function run(inp, prog) {
    const t0 = Date.now();
    const { slots, classes, teachers, opt } = inp;
    const S = slots.length, K = classes.length, D = Math.max(...slots.map(s => s.d)) + 1;
    const R = Math.random;
    const rand = rng(opt.seed || Math.floor(R() * 1e9));
    const kIdx = Object.fromEntries(classes.map((k, i) => [k, i]));
    const tList = [...new Set([...inp.reqs.map(r => r.t), ...inp.locks.map(l => l.t)])];
    const tIdx = Object.fromEntries(tList.map((t, i) => [t, i])); const T = tList.length;
    const dayOf = slots.map(s => s.d), posOf = slots.map(s => s.pos), segOf = slots.map(s => s.seg);
    const dayLen = Array.from({ length: D }, (_, d) => slots.filter(s => s.d === d).length);
    const tok = t => String(t).trim();
    const hit = (list, s) => (list || []).some(x => { x = tok(x); return x === s.hari || x === `${s.hari}-${s.jam}` || x === String(s.jam); });
    const avail = tList.map(t => slots.map(s => !(opt.hormatiLibur && hit(teachers[t]?.off, s))));
    const prefer = tList.map(t => { const p = teachers[t]?.pref || []; return slots.map(s => p.length ? hit(p, s) : null); });
    const maxDay = tList.map(t => +teachers[t]?.maxDay || opt.maxHari || 8);

    // kebutuhan dikurangi sel terkunci
    const reqs = inp.reqs.map(r => ({ ...r, ti: tIdx[r.t], ki: kIdx[r.k] })).filter(r => r.ki !== undefined);
    const locks = inp.locks.filter(l => kIdx[l.k] !== undefined && l.i >= 0 && l.i < S);
    locks.forEach(l => { const r = reqs.find(x => x.t === l.t && x.m === l.m && x.k === l.k && x.jp > 0); if (r) r.jp--; });
    const split = (jp, r) => { const out = []; const b = opt.blok || 2; const maxRun = +teachers[r.t]?.maxRun || 3; if (b <= 1 || maxRun <= 1 || r.single) { for (let i = 0; i < jp; i++) out.push(1); return out; } let left = jp; while (left > 0) { if (b >= 3 && left === 3 && maxRun >= 3) { out.push(3); left -= 3; } else if (left >= 2) { out.push(2); left -= 2; } else { out.push(1); left -= 1; } } return out; };
    const baseBlocks = []; reqs.forEach((r, ri) => split(r.jp, r).forEach(len => baseBlocks.push({ r: ri, len })));
    const target = inp.reqs.reduce((s, r) => s + r.jp, 0);

    // posisi awal yang sah secara struktur (berurutan di satu hari)
    const startsFor = len => { const a = []; for (let i = 0; i < S; i++) { const j = i + len - 1; if (j < S && dayOf[j] === dayOf[i] && posOf[j] - posOf[i] === len - 1) a.push(i); } return a; };
    const STARTS = { 1: startsFor(1), 2: startsFor(2), 3: startsFor(3) };
    const crosses = (i, len) => { for (let x = i + 1; x < i + len; x++) if (segOf[x] !== segOf[i]) return true; return false; };

    let best = null;
    const attempts = Math.max(1, opt.attempts || 60), deadline = t0 + (opt.waktu || 10) * 1000;
    for (let at = 1; at <= attempts; at++) {
      const hardDay = at <= Math.ceil(attempts * 0.7);     // satu blok mapel per hari per kelas (dilonggarkan di akhir)
      const cg = new Int32Array(K * S).fill(-1), tg = new Int32Array(T * S).fill(-1);
      const reqDay = new Int16Array(reqs.length * D), tDay = new Int16Array(T * D);
      const blocks = baseBlocks.map((b, id) => ({ ...b, id, at: -1 }));
      const lockMark = -2;
      locks.forEach(l => { cg[kIdx[l.k] * S + l.i] = lockMark; const ti = tIdx[l.t]; if (ti !== undefined) { tg[ti * S + l.i] = lockMark; tDay[ti * D + dayOf[l.i]]++; } const r = reqs.findIndex(x => x.t === l.t && x.m === l.m && x.k === l.k); if (r >= 0) reqDay[r * D + dayOf[l.i]]++; });

      const hardOK = (b, i) => {
        const r = reqs[b.r], d = dayOf[i];
        if (!opt.lintasIstirahat && crosses(i, b.len)) return false;
        if (hardDay && reqDay[b.r * D + d] > 0) return false;
        if (tDay[r.ti * D + d] + b.len > maxDay[r.ti]) return false;
        for (let x = i; x < i + b.len; x++) { if (!avail[r.ti][x] || cg[r.ki * S + x] !== -1 || tg[r.ti * S + x] !== -1) return false; }
        return true;
      };
      const soft = (b, i) => {
        const r = reqs[b.r], d = dayOf[i]; let s = 0;
        for (let x = i; x < i + b.len; x++) { const p = prefer[r.ti][x]; if (p === true) s -= 3; else if (p === false) s += 4; if (posOf[x] >= 6) s += 1.2; }
        if (crosses(i, b.len)) s += 6;
        s += reqDay[b.r * D + d] * 25;                     // mapel sama di hari yang sama
        s += tDay[r.ti * D + d] * 1.6;                     // ratakan beban harian guru
        let cl = 0; for (let x = 0; x < S; x++) if (dayOf[x] === d && cg[r.ki * S + x] !== -1) cl++;
        s += (cl / Math.max(1, dayLen[d])) * 2;            // ratakan isi kelas per hari
        return s;
      };
      const LOG = [];
      const put = (b, i) => { const r = reqs[b.r]; for (let x = i; x < i + b.len; x++) { cg[r.ki * S + x] = b.id; tg[r.ti * S + x] = b.id; } reqDay[b.r * D + dayOf[i]]++; tDay[r.ti * D + dayOf[i]] += b.len; b.at = i; LOG.push([0, b, i]); };
      const take = b => { const r = reqs[b.r], i = b.at; for (let x = i; x < i + b.len; x++) { cg[r.ki * S + x] = -1; tg[r.ti * S + x] = -1; } reqDay[b.r * D + dayOf[i]]--; tDay[r.ti * D + dayOf[i]] -= b.len; b.at = -1; LOG.push([1, b, i]); };
      const undo = n => { while (LOG.length > n) { const [op, b, i] = LOG.pop(); if (op === 0) { take(b); LOG.pop(); } else { put(b, i); LOG.pop(); } } };
      const candidates = b => (STARTS[b.len] || []).filter(i => hardOK(b, i)).map(i => ({ i, s: soft(b, i) + rand() * (opt.acak ?? 3) })).sort((a, c) => a.s - c.s);
      const placeBest = (b, top = 3) => { const c = candidates(b); if (!c.length) return false; put(b, c[Math.floor(rand() * Math.min(top, c.length))].i); return true; };
      const eject = (b, depth = 2, budget = { n: 400 }) => {   // ejection chain: singkirkan ≤2 blok penghalang lalu tempatkan ulang
        const r = reqs[b.r]; const st = (STARTS[b.len] || []).slice().sort(() => rand() - .5);
        for (const i of st) {
          if (budget.n-- <= 0) return false;
          let okk = true; const blockers = new Set();
          for (let x = i; x < i + b.len; x++) {
            if (!avail[r.ti][x]) { okk = false; break; }
            const c = cg[r.ki * S + x], t = tg[r.ti * S + x];
            if (c === lockMark || t === lockMark) { okk = false; break; }
            if (c >= 0) blockers.add(c); if (t >= 0) blockers.add(t);
          }
          if (!okk || !blockers.size || blockers.size > 2) continue;
          const mark = LOG.length;
          const obs = [...blockers].map(id => blocks[id]); obs.forEach(take);
          if (!hardOK(b, i)) { undo(mark); continue; }
          put(b, i);
          if (obs.every(ob => placeBest(ob, 4) || (depth > 1 && eject(ob, depth - 1, budget)))) return true;
          undo(mark);
        }
        return false;
      };
      // urutkan: paling sulit dulu (sedikit posisi sah), blok panjang dulu
      const freeCount = b => { const r = reqs[b.r]; return (STARTS[b.len] || []).filter(i => { for (let x = i; x < i + b.len; x++) if (!avail[r.ti][x]) return false; return true; }).length; };
      const tLoad = new Array(T).fill(0); reqs.forEach(r => tLoad[r.ti] += r.jp);
      const order = blocks.map(b => ({ b, k: freeCount(b) * 10 - b.len * 15 - tLoad[reqs[b.r].ti] * 0.6 + rand() * 12 })).sort((a, c) => a.k - c.k).map(x => x.b);
      const extra = [];
      for (const b of order) {
        if (placeBest(b)) continue;
        if (eject(b)) continue;
        if (b.len > 1) {                                    // pecah menjadi JP tunggal
          for (let j = 0; j < b.len; j++) { const nb = { r: b.r, len: 1, id: blocks.length, at: -1 }; blocks.push(nb); extra.push(nb); }
          b.dead = true;
          for (const nb of extra.filter(x => x.at < 0 && x.r === b.r)) { if (!placeBest(nb)) eject(nb); }
        }
      }
      const live = blocks.filter(b => !b.dead);
      const placed = live.filter(b => b.at >= 0).reduce((s, b) => s + b.len, 0) + locks.length;
      let penalty = 0;
      for (const b of live) { if (b.at < 0) continue; const i = b.at; take(b); penalty += soft(b, i); put(b, i); }
      if (!best || placed > best.placed || (placed === best.placed && penalty < best.penalty)) best = { placed, penalty, at, blocks: live.map(b => ({ r: b.r, len: b.len, at: b.at })), hardDay };
      if (prog) prog({ at, attempts, placed, target, best: best.placed });
      if (Date.now() > deadline) break;
      if (best.placed === target && at >= Math.min(attempts, 8)) break;
    }

    // ---------- fase poles: pindahkan blok ke posisi berpenalti lebih kecil ----------
    const cg = new Int32Array(K * S).fill(-1), tg = new Int32Array(T * S).fill(-1);
    const reqDay = new Int16Array(reqs.length * D), tDay = new Int16Array(T * D);
    locks.forEach(l => { cg[kIdx[l.k] * S + l.i] = -2; const ti = tIdx[l.t]; if (ti !== undefined) { tg[ti * S + l.i] = -2; tDay[ti * D + dayOf[l.i]]++; } });
    const B = best.blocks.map((b, id) => ({ ...b, id }));
    const put = (b, i) => { const r = reqs[b.r]; for (let x = i; x < i + b.len; x++) { cg[r.ki * S + x] = b.id; tg[r.ti * S + x] = b.id; } reqDay[b.r * D + dayOf[i]]++; tDay[r.ti * D + dayOf[i]] += b.len; b.at = i; };
    const take = b => { const r = reqs[b.r], i = b.at; for (let x = i; x < i + b.len; x++) { cg[r.ki * S + x] = -1; tg[r.ti * S + x] = -1; } reqDay[b.r * D + dayOf[i]]--; tDay[r.ti * D + dayOf[i]] -= b.len; b.at = -1; };
    B.filter(b => b.at >= 0).forEach(b => put(b, b.at));
    const ok = (b, i) => { const r = reqs[b.r], d = dayOf[i]; if (!opt.lintasIstirahat && crosses(i, b.len)) return false; if (tDay[r.ti * D + d] + b.len > maxDay[r.ti]) return false; for (let x = i; x < i + b.len; x++) if (!avail[r.ti][x] || cg[r.ki * S + x] !== -1 || tg[r.ti * S + x] !== -1) return false; return true; };
    const pen = (b, i) => { const r = reqs[b.r], d = dayOf[i]; let s = 0; for (let x = i; x < i + b.len; x++) { const p = prefer[r.ti][x]; if (p === true) s -= 3; else if (p === false) s += 4; if (posOf[x] >= 6) s += 1.2; } if (crosses(i, b.len)) s += 6; s += reqDay[b.r * D + d] * 25; s += tDay[r.ti * D + d] * 1.6; return s; };
    const iters = opt.poles ?? 3000; let moved = 0;
    for (let it = 0; it < iters; it++) {
      const b = B[Math.floor(rand() * B.length)]; if (!b || b.at < 0) continue;
      const cur = b.at; take(b); const now = pen(b, cur);
      let bi = cur, bs = now;
      for (const i of STARTS[b.len] || []) { if (i === cur || !ok(b, i)) continue; const s = pen(b, i); if (s < bs - 0.01) { bs = s; bi = i; } }
      put(b, bi); if (bi !== cur) { moved++; continue; }
      // tukar posisi dengan blok lain sepanjang sama di kelas yang sama (grid kelas biasanya penuh)
      const r = reqs[b.r]; const others = B.filter(o => o !== b && o.at >= 0 && o.len === b.len && reqs[o.r].ki === r.ki);
      if (!others.length) continue;
      const o = others[Math.floor(rand() * others.length)], i1 = b.at, i2 = o.at;
      take(b); take(o);
      const before = pen(b, i1) + pen(o, i2), after = pen(b, i2) + pen(o, i1);
      let done = false;
      if (after < before - 0.01 && ok(b, i2)) { put(b, i2); if (ok(o, i1)) { put(o, i1); done = true; moved++; } else take(b); }
      if (!done) { put(b, i1); put(o, i2); }
    }
    // coba sekali lagi tempatkan yang belum tertempat setelah poles
    B.filter(b => b.at < 0).forEach(b => { for (const i of STARTS[b.len] || []) if (ok(b, i)) { put(b, i); break; } });

    // ---------- keluaran + diagnosis ----------
    const cells = locks.map(l => ({ i: l.i, k: l.k, t: l.t, m: l.m, lock: true }));
    B.filter(b => b.at >= 0).forEach(b => { const r = reqs[b.r]; for (let x = b.at; x < b.at + b.len; x++) cells.push({ i: x, k: r.k, t: r.t, m: r.m }); });
    const missingBy = {}; B.filter(b => b.at < 0).forEach(b => { missingBy[b.r] = (missingBy[b.r] || 0) + b.len; });
    const missing = Object.entries(missingBy).map(([ri, jp]) => {
      const r = reqs[ri]; let both = 0, tFree = 0, kFree = 0;
      for (let x = 0; x < S; x++) { const tf = avail[r.ti][x] && tg[r.ti * S + x] === -1, kf = cg[r.ki * S + x] === -1; if (tf) tFree++; if (kf) kFree++; if (tf && kf) both++; }
      const why = both === 0 ? `Tidak ada jam kosong yang sama antara guru dan kelas ${r.k} (guru kosong ${tFree} jam, kelas kosong ${kFree} jam).` : both < jp ? `Hanya ${both} jam kosong bersama untuk ${jp} JP.` : `Ada ${both} jam kosong bersama, tetapi terhalang batas harian guru atau aturan satu blok per hari.`;
      return { t: r.t, m: r.m, k: r.k, jp, why };
    });
    let cross = 0, dup = 0, prefMiss = 0, late = 0;
    B.filter(b => b.at >= 0).forEach(b => { const r = reqs[b.r]; if (crosses(b.at, b.len)) cross++; for (let x = b.at; x < b.at + b.len; x++) { if (prefer[r.ti][x] === false) prefMiss++; if (posOf[x] >= 6) late++; } });
    reqs.forEach((r, ri) => { for (let d = 0; d < D; d++) if (reqDay[ri * D + d] > 1) dup += reqDay[ri * D + d] - 1; });
    const placed = cells.length;
    return { cells, missing, stats: { placed, target, attempts: best.at, ms: Date.now() - t0, moved, cross, dup, prefMiss, late, hardDay: best.hardDay, locks: locks.length } };
  }
  return { run };
}
if (typeof window !== 'undefined') window.AJengine = AJengine;
