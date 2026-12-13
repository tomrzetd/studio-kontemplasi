/* DocxSoal — membaca soal dari berkas Word (.docx) langsung di browser, tanpa server.
   Mendukung: teks berformat, gambar (PNG/JPG/GIF/WebP/BMP/SVG), persamaan Equation Editor (OMML → MathML),
   tabel, penomoran manual ("1.", "A.") maupun penomoran otomatis Word, baris Kunci/Skor/Jenis/Pembahasan.
   Butuh XL.unzip dari xlsx.js. Lisensi MIT. */
window.DocxSoal = (() => {
  const td = new TextDecoder();
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const kids = el => el ? Array.from(el.childNodes).filter(n => n.nodeType === 1) : [];
  const kid = (el, name) => kids(el).find(k => k.nodeName === name) || null;
  const val = (el, name) => { const k = name ? kid(el, name) : el; if (!k) return null; const v = k.getAttribute('m:val') ?? k.getAttribute('w:val'); return v; };
  const on = (el, name) => { const k = kid(el, name); if (!k) return false; const v = val(k); return v == null || !/^(0|false|off|none)$/i.test(v); };
  const xml = s => new DOMParser().parseFromString(s, 'application/xml');

  /* ---------------- OMML → MathML ---------------- */
  const ACC = { '̂': '^', '̃': '~', '̇': '˙', '̈': '¨', '⃗': '→', '̄': '¯', '̅': '¯', '́': '´', '̀': '`', '̌': 'ˇ', '̆': '˘', '⃖': '←', '⃡': '↔' };
  const BIG = '∑∏∐⋃⋂⋁⋀⨁⨂⨀';
  const FUNCS = /^(sin|cos|tan|cot|sec|csc|log|ln|lim|max|min|exp|det|arcsin|arccos|arctan|sinh|cosh|tanh)$/;
  function mrow(arr) { const s = arr.join(''); return arr.length === 1 ? s : `<mrow>${s}</mrow>`; }
  function mo(c) { return `<mo>${esc(c)}</mo>`; }
  function seq(el, ctx) { return kids(el).map(k => om(k, ctx)).join(''); }
  function arg(el, name, ctx) { const k = kid(el, name); return `<mrow>${k ? seq(k, ctx) : ''}</mrow>`; }
  function runText(r, ctx) {
    const t = kids(r).filter(k => k.nodeName === 'm:t' || k.nodeName === 'w:t').map(k => k.textContent).join('');
    if (!t) return '';
    const rPr = kid(r, 'm:rPr');
    const normal = rPr && (on(rPr, 'm:nor') || val(rPr, 'm:sty') === 'p');
    if (ctx.fname || (normal && /^[A-Za-z]{2,}$/.test(t.trim())) || FUNCS.test(t.trim())) return `<mi mathvariant="normal">${esc(t.trim())}</mi>`;
    if (normal && /\s/.test(t)) return `<mtext>${esc(t)}</mtext>`;
    let out = '';
    for (const m of t.matchAll(/\d+(?:[.,]\d+)*|[A-Za-zͰ-Ͽ]|\s+|./gu)) {
      const s = m[0];
      if (/^\s+$/.test(s)) continue;
      if (/^\d/.test(s)) out += `<mn>${esc(s)}</mn>`;
      else if (/^[A-Za-zͰ-Ͽ]$/.test(s)) out += normal ? `<mi mathvariant="normal">${esc(s)}</mi>` : `<mi>${esc(s)}</mi>`;
      else out += mo(s);
    }
    return out;
  }
  function om(el, ctx = {}) {
    const n = el.nodeName;
    switch (n) {
      case 'm:r': return runText(el, ctx);
      case 'm:e': case 'm:num': case 'm:den': case 'm:sub': case 'm:sup': case 'm:deg': case 'm:lim': case 'm:oMath':
        return `<mrow>${seq(el, ctx)}</mrow>`;
      case 'm:fName': return `<mrow>${seq(el, { ...ctx, fname: true })}</mrow>`;
      case 'm:f': {
        const type = val(kid(el, 'm:fPr'), 'm:type') || 'bar';
        const a = arg(el, 'm:num', ctx), b = arg(el, 'm:den', ctx);
        if (type === 'lin') return `<mrow>${a}${mo('/')}${b}</mrow>`;
        return `<mfrac${type === 'noBar' ? ' linethickness="0"' : ''}>${a}${b}</mfrac>`;
      }
      case 'm:sSup': return `<msup>${arg(el, 'm:e', ctx)}${arg(el, 'm:sup', ctx)}</msup>`;
      case 'm:sSub': return `<msub>${arg(el, 'm:e', ctx)}${arg(el, 'm:sub', ctx)}</msub>`;
      case 'm:sSubSup': return `<msubsup>${arg(el, 'm:e', ctx)}${arg(el, 'm:sub', ctx)}${arg(el, 'm:sup', ctx)}</msubsup>`;
      case 'm:sPre': return `<mmultiscripts>${arg(el, 'm:e', ctx)}<mprescripts/>${arg(el, 'm:sub', ctx)}${arg(el, 'm:sup', ctx)}</mmultiscripts>`;
      case 'm:rad': {
        const hide = on(kid(el, 'm:radPr') || el, 'm:degHide');
        const deg = kid(el, 'm:deg');
        if (hide || !deg || !kids(deg).length) return `<msqrt>${arg(el, 'm:e', ctx)}</msqrt>`;
        return `<mroot>${arg(el, 'm:e', ctx)}${arg(el, 'm:deg', ctx)}</mroot>`;
      }
      case 'm:d': {
        const pr = kid(el, 'm:dPr');
        const g = (k, d) => { const v = val(pr, k); return v == null ? d : v; };
        const beg = g('m:begChr', '('), end = g('m:endChr', ')'), sep = g('m:sepChr', '|');
        const es = kids(el).filter(k => k.nodeName === 'm:e').map(e => om(e, ctx));
        return `<mrow>${beg ? mo(beg) : ''}${es.join(sep ? mo(sep) : '')}${end ? mo(end) : ''}</mrow>`;
      }
      case 'm:nary': {
        const pr = kid(el, 'm:naryPr');
        const chr = val(pr, 'm:chr') || '∫';
        const loc = val(pr, 'm:limLoc') || (BIG.includes(chr) ? 'undOvr' : 'subSup');
        const subH = on(pr || el, 'm:subHide'), supH = on(pr || el, 'm:supHide');
        const sub = arg(el, 'm:sub', ctx), sup = arg(el, 'm:sup', ctx);
        const op = `<mo largeop="true">${esc(chr)}</mo>`;
        let head;
        if (subH && supH) head = op;
        else if (loc === 'undOvr') head = subH ? `<mover>${op}${sup}</mover>` : supH ? `<munder>${op}${sub}</munder>` : `<munderover>${op}${sub}${sup}</munderover>`;
        else head = subH ? `<msup>${op}${sup}</msup>` : supH ? `<msub>${op}${sub}</msub>` : `<msubsup>${op}${sub}${sup}</msubsup>`;
        return `<mrow>${head}${arg(el, 'm:e', ctx)}</mrow>`;
      }
      case 'm:func': return `<mrow>${om(kid(el, 'm:fName') || el, { ...ctx, fname: true })}<mo>&#x2061;</mo>${arg(el, 'm:e', ctx)}</mrow>`;
      case 'm:acc': {
        const c = val(kid(el, 'm:accPr'), 'm:chr') || '̂';
        return `<mover accent="true">${arg(el, 'm:e', ctx)}${mo(ACC[c] || c)}</mover>`;
      }
      case 'm:bar': {
        const pos = val(kid(el, 'm:barPr'), 'm:pos') || 'bot';
        return pos === 'top' ? `<mover accent="true">${arg(el, 'm:e', ctx)}${mo('¯')}</mover>` : `<munder>${arg(el, 'm:e', ctx)}${mo('_')}</munder>`;
      }
      case 'm:groupChr': {
        const pr = kid(el, 'm:groupChrPr'); const c = val(pr, 'm:chr') || '⏟', pos = val(pr, 'm:pos') || 'bot';
        return pos === 'top' ? `<mover>${arg(el, 'm:e', ctx)}${mo(c)}</mover>` : `<munder>${arg(el, 'm:e', ctx)}${mo(c)}</munder>`;
      }
      case 'm:limLow': return `<munder>${arg(el, 'm:e', ctx)}${arg(el, 'm:lim', ctx)}</munder>`;
      case 'm:limUpp': return `<mover>${arg(el, 'm:e', ctx)}${arg(el, 'm:lim', ctx)}</mover>`;
      case 'm:m': return `<mtable>${kids(el).filter(k => k.nodeName === 'm:mr').map(r => `<mtr>${kids(r).filter(k => k.nodeName === 'm:e').map(e => `<mtd>${om(e, ctx)}</mtd>`).join('')}</mtr>`).join('')}</mtable>`;
      case 'm:eqArr': return `<mtable>${kids(el).filter(k => k.nodeName === 'm:e').map(e => `<mtr><mtd>${om(e, ctx)}</mtd></mtr>`).join('')}</mtable>`;
      case 'm:box': case 'm:borderBox': case 'm:phant': return arg(el, 'm:e', ctx);
      case 'w:r': return runText(el, ctx);
      default:
        if (/Pr$/.test(n) || n === 'm:ctrlPr') return '';
        return seq(el, ctx);
    }
  }
  function mathML(el, block) { return `<math${block ? ' display="block"' : ''}>${mrow(kids(el).map(k => om(k)).filter(Boolean))}</math>`; }

  /* ---------------- simbol font Symbol ---------------- */
  const WING = { 0xDF: '←', 0xE0: '→', 0xE1: '↑', 0xE2: '↓', 0xE3: '↖', 0xE4: '↗', 0xE5: '↙', 0xE6: '↘', 0xE8: '➔', 0xF0: '⇨', 0xD8: '➢', 0xFB: '✗', 0xFC: '✓', 0xFD: '☒', 0xFE: '☑', 0x6C: '●', 0x6E: '■', 0x71: '❑', 0xA7: '▪', 0xA8: '◻', 0x9F: '•', 0x4A: '☺' };
  const SYM = { 0x61: 'α', 0x62: 'β', 0x67: 'γ', 0x64: 'δ', 0x65: 'ε', 0x71: 'θ', 0x6C: 'λ', 0x6D: 'μ', 0x70: 'π', 0x72: 'ρ', 0x73: 'σ', 0x74: 'τ', 0x66: 'φ', 0x77: 'ω', 0x44: 'Δ', 0x57: 'Ω', 0x53: 'Σ', 0xB4: '×', 0xB8: '÷', 0xA3: '≤', 0xB3: '≥', 0xB9: '≠', 0xB1: '±', 0xB0: '°', 0xBB: '≈', 0xD6: '√', 0xA5: '∞', 0xAE: '→', 0xAC: '←', 0xDE: '⇒', 0xDB: '⇔', 0xCE: '∈', 0xC7: '∩', 0xC8: '∪', 0xD7: '·' };

  /* ---------------- gambar ---------------- */
  const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', webp: 'image/webp', svg: 'image/svg+xml' };
  function b64(bytes) { let s = ''; const ch = 0x8000; for (let i = 0; i < bytes.length; i += ch) s += String.fromCharCode.apply(null, bytes.subarray(i, i + ch)); return btoa(s); }
  async function kecilkan(bytes, mime, wantW) {
    const url = `data:${mime};base64,${b64(bytes)}`;
    if (mime === 'image/svg+xml' || mime === 'image/gif' || typeof document === 'undefined') return url;
    try {
      const img = new Image(); img.src = url; await img.decode();
      const maxW = Math.min(1200, Math.max(400, Math.round((wantW || img.naturalWidth) * 2)));
      if (img.naturalWidth <= maxW && bytes.length < 250000) return url;
      const w = Math.min(img.naturalWidth, maxW), h = Math.round(img.naturalHeight * w / img.naturalWidth);
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
      const out = c.toDataURL('image/webp', 0.85);
      return out.length < url.length ? out : url;
    } catch (e) { return url; }
  }

  /* ---------------- membaca dokumen ---------------- */
  async function baca(buf) {
    const z = await XL.unzip(buf);
    const docXml = await z.text('word/document.xml');
    if (!docXml) throw new Error('Berkas ini bukan dokumen Word (.docx).');
    const doc = xml(docXml);
    const rels = {}; const relXml = await z.text('word/_rels/document.xml.rels');
    if (relXml) for (const r of xml(relXml).getElementsByTagName('Relationship')) rels[r.getAttribute('Id')] = r.getAttribute('Target');
    // penomoran otomatis
    const numFmt = {};
    const numXml = await z.text('word/numbering.xml');
    if (numXml) {
      const nd = xml(numXml), abs = {};
      for (const a of nd.getElementsByTagName('w:abstractNum')) {
        const lv = {}; for (const l of kids(a).filter(k => k.nodeName === 'w:lvl')) lv[l.getAttribute('w:ilvl')] = { fmt: val(l, 'w:numFmt') || 'decimal', text: val(l, 'w:lvlText') || '', start: +(val(l, 'w:start') || 1) };
        abs[a.getAttribute('w:abstractNumId')] = lv;
      }
      for (const n of nd.getElementsByTagName('w:num')) numFmt[n.getAttribute('w:numId')] = abs[val(n, 'w:abstractNumId')] || {};
    }
    const styleNum = {};
    const stXml = await z.text('word/styles.xml');
    if (stXml) for (const s of xml(stXml).getElementsByTagName('w:style')) {
      const np = kid(kid(s, 'w:pPr'), 'w:numPr'); if (np) styleNum[s.getAttribute('w:styleId')] = { numId: val(np, 'w:numId'), ilvl: val(np, 'w:ilvl') || '0' };
    }
    const warn = new Set();
    const media = {};
    async function gambar(rid, cx) {
      const target = rels[rid]; if (!target) return null;
      const path = target.startsWith('/') ? target.slice(1) : 'word/' + target.replace(/^\.\//, '');
      const ext = (path.split('.').pop() || '').toLowerCase();
      if (!MIME[ext]) { warn.add(`Gambar format ${ext.toUpperCase()} tidak bisa ditampilkan di browser. Simpan ulang gambar sebagai PNG/JPG.`); return { bad: ext }; }
      const key = path + '@' + (cx || 0);
      if (!media[key]) { const bytes = await z.bytes(path); if (!bytes) return null; media[key] = await kecilkan(bytes, MIME[ext], cx); }
      return { src: media[key] };
    }

    const txbx = el => Array.from(el.getElementsByTagName('w:txbxContent')).map(t => Array.from(t.getElementsByTagName('w:t')).map(x => x.textContent).join('')).filter(x => x.trim()).join(' · ');
    async function runChild(c, f, out) {
      const cn = c.nodeName;
      if (cn === 'w:t') out.push({ t: 'text', s: c.textContent, f });
      else if (cn === 'w:tab') out.push({ t: 'text', s: '\t', f });
      else if (cn === 'w:br' || cn === 'w:cr') out.push({ t: 'br' });
      else if (cn === 'w:noBreakHyphen') out.push({ t: 'text', s: '-', f });
      else if (cn === 'w:sym') { const code = parseInt(c.getAttribute('w:char'), 16); const lo = code >= 0xF000 ? code - 0xF000 : code; const map = /wingdings/i.test(c.getAttribute('w:font') || '') ? WING : SYM; out.push({ t: 'text', s: map[lo] || String.fromCharCode(lo), f }); }
      else if (cn === 'mc:AlternateContent') { const ch = kid(c, 'mc:Choice') || kid(c, 'mc:Fallback'); for (const x of kids(ch)) await runChild(x, f, out); }
      else if (cn === 'w:drawing') {
        const anchor = !!kid(c, 'wp:anchor'); const ext = c.getElementsByTagName('wp:extent')[0];
        const cx = ext ? Math.round(+ext.getAttribute('cx') / 9525) : 0;
        const blips = Array.from(c.getElementsByTagName('a:blip')); const label = txbx(c);
        for (const blip of blips) {
          const g = await gambar(blip.getAttribute('r:embed'), blips.length > 1 ? 0 : cx);
          if (g && g.src) out.push({ t: anchor ? 'float' : 'img', src: g.src, w: blips.length > 1 ? 0 : cx });
          else if (g && g.bad) out.push({ t: 'text', s: `[gambar ${g.bad.toUpperCase()}]`, f: {} });
        }
        if (label && blips.length) out.push({ t: 'note', s: `Gambar berkelompok berisi teks (${label.slice(0, 80)}) — label teks tidak ikut terbaca. Sebaiknya ganti dengan satu gambar utuh (PNG).` });
        else if (!blips.length && c.getElementsByTagName('wps:wsp').length && label && label.length <= 40) out.push({ t: 'note', s: `Ada kotak teks/bentuk Word (“${label.slice(0, 60)}”) yang tidak ikut terbaca.` });
      } else if (cn === 'w:pict' || cn === 'w:object') {
        const im = c.getElementsByTagName('v:imagedata')[0];
        if (im) {
          const g = await gambar(im.getAttribute('r:id'), 0);
          if (cn === 'w:object') warn.add('Ada persamaan/objek lama (mis. MathType) yang hanya tersimpan sebagai gambar pratinjau. Sebaiknya ketik ulang dengan Equation Editor bawaan Word (Insert → Equation).');
          if (g && g.src) out.push({ t: 'img', src: g.src }); else if (g && g.bad) out.push({ t: 'text', s: '[objek/persamaan lama]', f: {} });
        }
      }
    }
    async function runs(el, fmt, out) {
      for (const k of kids(el)) {
        const n = k.nodeName;
        if (n === 'w:r') {
          const rPr = kid(k, 'w:rPr'); const f = { ...fmt };
          if (rPr) {
            if (kid(rPr, 'w:b')) f.b = on(rPr, 'w:b'); if (kid(rPr, 'w:i')) f.i = on(rPr, 'w:i');
            const u = kid(rPr, 'w:u'); if (u) f.u = val(u) !== 'none';
            if (kid(rPr, 'w:strike')) f.s = on(rPr, 'w:strike');
            const va = val(rPr, 'w:vertAlign'); if (va) { f.sup = va === 'superscript'; f.sub = va === 'subscript'; }
          }
          for (const c of kids(k)) await runChild(c, f, out);
        } else if (n === 'm:oMathPara') {
          for (const m of kids(k).filter(x => x.nodeName === 'm:oMath')) out.push({ t: 'math', html: mathML(m, true) });
        } else if (n === 'm:oMath') out.push({ t: 'math', html: mathML(k, false) });
        else if (n === 'mc:AlternateContent') { const ch = kid(k, 'mc:Choice') || kid(k, 'mc:Fallback'); await runs(ch, fmt, out); }
        else if (n === 'w:hyperlink' || n === 'w:ins' || n === 'w:smartTag' || n === 'w:sdt' || n === 'w:sdtContent' || n === 'w:fldSimple' || n === 'w:customXml') await runs(k, fmt, out);
      }
      return out;
    }

    const blocks = [];
    async function para(p) {
      const pPr = kid(p, 'w:pPr');
      let num = null;
      const np = kid(pPr, 'w:numPr');
      if (np && val(np, 'w:numId') && val(np, 'w:numId') !== '0') num = { numId: val(np, 'w:numId'), ilvl: val(np, 'w:ilvl') || '0' };
      else { const st = val(pPr, 'w:pStyle'); if (st && styleNum[st]) num = { ...styleNum[st] }; }
      if (num) { const lv = (numFmt[num.numId] || {})[num.ilvl] || {}; num.fmt = lv.fmt || 'decimal'; num.text = lv.text || ''; num.start = lv.start || 1; }
      const parts = await runs(p, {}, []);
      const style = val(pPr, 'w:pStyle') || '';
      blocks.push({ type: 'p', parts, num, center: val(pPr, 'w:jc') === 'center', heading: /^(heading|judul|title)/i.test(style) });
    }
    async function tabel(t) {
      let h = '<table class="tb">';
      for (const tr of kids(t).filter(k => k.nodeName === 'w:tr')) {
        h += '<tr>';
        for (const tc of kids(tr).filter(k => k.nodeName === 'w:tc')) {
          const tcPr = kid(tc, 'w:tcPr'); const span = +val(tcPr, 'w:gridSpan') || 1;
          const vm = kid(tcPr, 'w:vMerge'); if (vm && val(vm) !== 'restart') continue;
          let inner = [];
          for (const c of kids(tc)) { if (c.nodeName === 'w:p') { const parts = await runs(c, {}, []); inner.push(html(parts)); } else if (c.nodeName === 'w:tbl') inner.push(await tabel(c)); }
          h += `<td${span > 1 ? ` colspan="${span}"` : ''}>${inner.filter(Boolean).join('<br>')}</td>`;
        }
        h += '</tr>';
      }
      return h + '</table>';
    }
    async function walk(el) {
      for (const k of kids(el)) {
        if (k.nodeName === 'w:p') await para(k);
        else if (k.nodeName === 'w:tbl') blocks.push({ type: 'tbl', html: await tabel(k) });
        else if (k.nodeName === 'w:sdt') await walk(kid(k, 'w:sdtContent'));
      }
    }
    await walk(doc.getElementsByTagName('w:body')[0]);
    return { blocks, warn: [...warn] };
  }

  /* ---------------- bagian → HTML ---------------- */
  function html(parts) {
    let out = '';
    for (const p of parts) {
      if (p.t === 'text') {
        let s = esc(p.s); const f = p.f || {};
        if (f.sup) s = `<sup>${s}</sup>`; if (f.sub) s = `<sub>${s}</sub>`;
        if (f.b) s = `<b>${s}</b>`; if (f.i) s = `<i>${s}</i>`; if (f.u) s = `<u>${s}</u>`; if (f.s) s = `<s>${s}</s>`;
        out += s;
      } else if (p.t === 'br') out += '<br>';
      else if (p.t === 'img') out += `<img src="${p.src}" alt=""${p.w ? ` width="${p.w}"` : ''}>`;
      else if (p.t === 'math') out += p.html;
    }
    return out.replace(/<\/b><b>|<\/i><i>|<\/u><u>/g, '').replace(/^(\s|&nbsp;|<br>)+|(\s|<br>)+$/g, '');
  }
  const plain = parts => parts.map(p => p.t === 'text' ? p.s : p.t === 'br' ? '\n' : '\u0001').join('');
  function potong(parts, n) {
    const out = []; let left = n;
    for (const p of parts) {
      if (left > 0 && p.t === 'text') { if (p.s.length <= left) { left -= p.s.length; continue; } out.push({ ...p, s: p.s.slice(left) }); left = 0; }
      else if (left > 0 && p.t === 'br') { left--; }
      else out.push(p);
    }
    while (out.length && out[0].t === 'text' && !out[0].s.trim()) out.shift();
    if (out.length && out[0].t === 'text') out[0] = { ...out[0], s: out[0].s.replace(/^\s+/, '') };
    return out;
  }
  function belah(parts, start, end) { // ambil sub-bagian teks berdasar posisi karakter (hanya paragraf teks)
    const out = []; let pos = 0;
    for (const p of parts) {
      if (p.t !== 'text') continue;
      const a = Math.max(start, pos), b = Math.min(end, pos + p.s.length);
      if (b > a) out.push({ ...p, s: p.s.slice(a - pos, b - pos) });
      pos += p.s.length;
    }
    return out;
  }

  /* ---------------- menyusun soal ---------------- */
  const HURUF = 'ABCDEFGH';
  function jenisDari(s) {
    s = String(s || '').toLowerCase();
    if (/kompleks|pgk|ganda.*lebih|lebih dari satu/.test(s)) return 'pgk';
    if (/benar.{0,3}salah|\bbs\b|b\/s/.test(s)) return 'bs';
    if (/menjodohkan|jodohkan/.test(s)) return 'pg';
    if (/isian|isilah|singkat|jawaban singkat|melengkapi/.test(s)) return 'isian';
    if (/uraian|esai|essay|essai|jawablah|kerjakan|uraikan|jelaskan/.test(s)) return 'uraian';
    if (/pilihan ganda|\bpg\b|pilihlah|berilah tanda silang|silanglah/.test(s)) return 'pg';
    return '';
  }
  const RE_HEAD = /^(?:(?:bagian|soal)\s+\S+\s*[:.-]?\s*)?(?:soal\s+)?(pilihan ganda( kompleks)?|benar\s*[-–/]?\s*salah|isian( singkat)?|uraian|esai|essay|menjodohkan)\b.{0,60}$/i;
  const RE_HEAD_LTR = /^[A-H]\s*[.)]\s+(pilih|isilah|jawablah|kerjakan|uraikan|jodohkan|tentukan|berilah|silanglah)/i;
  const isLetter = b => b && b.type === 'p' && !b.heading && !RE_HEAD_LTR.test(plain(b.parts).trim()) && ((b.num && /letter/i.test(b.num.fmt)) || /^\s*[A-Ha-h]\s*[.)]\s+/.test(plain(b.parts)));
  const kosongP = b => b.type === 'p' && !plain(b.parts.filter(p => p.t !== 'float' && p.t !== 'note')).trim();
  function susun(blocks) {
    const soal = []; let cur = null, mode = null, expect = null, sectJenis = '', qNumId = null, qIlvl = '0', preamble = 0, run = 0;
    const lepas = [];
    // daftar bernomor yang tampak seperti soal: butirnya langsung diikuti pilihan huruf
    const qlike = new Set();
    const META = /^\s*(kunci(\s*jawaban)?|jenis|tipe|skor|bobot)\s*[:=]/i;
    blocks.forEach((b, i) => {
      if (b.type !== 'p' || !b.num || !/decimal/.test(b.num.fmt) || qlike.has(b.num.numId)) return;
      for (let j = i + 1; j < blocks.length; j++) {
        const c = blocks[j]; if (c.type !== 'p' || kosongP(c)) continue;
        if (c.heading || (c.num && /decimal/.test(c.num.fmt))) break;
        if (isLetter(c) || META.test(plain(c.parts))) { qlike.add(b.num.numId); break; }
      }
    });
    const tambah = (target, h) => { if (!h) return; if (target === 'stem') cur.teks.push(h); else if (target === 'opsi') { const o = cur.opsi[cur.opsi.length - 1]; o.html += (o.html ? '<br>' : '') + h; } else if (target === 'bahas') cur.bahas.push(h); };
    const baru = (no, parts) => { cur = { no, teks: [], opsi: [], kunciRaw: null, skor: null, jenisRaw: '', bahas: [], sect: sectJenis, warn: [], autoN: 0 }; soal.push(cur); mode = 'stem'; expect = no + 1; run = 0; const h = html(parts); if (h) cur.teks.push(`<p>${h}</p>`); };
    const opsiDari = (parts, own) => { // satu paragraf bisa memuat dua pilihan: "120 c    C. 1200 c"
      const txt = plain(parts), used = new Set(cur.opsi.map(o => o.id));
      if (parts.every(p => p.t === 'text')) {
        const re = /(\t|\s)\s*([B-H])\s*[.)]\s+/g; let x;
        while ((x = re.exec(txt))) {
          const L = x[2];
          if (L > own && !used.has(L) && x.index > 0) {
            cur.opsi.push({ id: own, html: html(belah(parts, 0, x.index)).trim() });
            cur.opsi.push({ id: L, html: html(belah(parts, x.index + x[0].length, txt.length)).trim() });
            return;
          }
        }
      }
      cur.opsi.push({ id: own, html: html(parts) });
    };
    let pend = null, kunciMassal = ''; const cnt = {};
    const roman = n => { let r = '', v = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; for (const [k, c] of v) while (n >= k) { r += c; n -= k; } return r; };
    const fmtN = (n, f) => /upperLetter/.test(f) ? HURUF[n - 1] || n : /lowerLetter/.test(f) ? (HURUF[n - 1] || String(n)).toLowerCase() : /upperRoman/.test(f) ? roman(n) : /lowerRoman/.test(f) ? roman(n).toLowerCase() : /bullet/.test(f) ? '•' : String(n);
    const label = num => { const k = num.numId + ':' + num.ilvl; cnt[k] = (cnt[k] == null ? num.start - 1 : cnt[k]) + 1; Object.keys(cnt).forEach(x => { const [a, l] = x.split(':'); if (a === num.numId && +l > +num.ilvl) delete cnt[x]; }); return /bullet/.test(num.fmt) ? '•' : (num.text || '%' + (+num.ilvl + 1) + '.').replace(/%(\d)/g, (_, d) => +d - 1 === +num.ilvl ? fmtN(cnt[k], num.fmt) : String(cnt[num.numId + ':' + (+d - 1)] || 1)).trim(); };
    const flush = () => { if (pend && cur) { pend.floats.forEach(f => lepas.push({ ...f, dari: soal.length - 1 })); pend.notes.forEach(n => cur.warn.includes(n.s) || cur.warn.push(n.s)); } pend = null; };
    for (const b of blocks) {
      if (mode === 'kunci') { kunciMassal += ' ' + (b.type === 'tbl' ? b.html.replace(/<\/t[dh]>/g, ' ').replace(/<\/tr>/g, ' ; ').replace(/<[^>]+>/g, '') : plain(b.parts)); continue; }
      if (b.type === 'tbl') { if (cur && mode !== 'antara') tambah(mode === 'meta' ? 'bahas' : mode, b.html); else preamble++; continue; }
      // gambar mengambang dan catatan bentuk Word dipisahkan dulu
      flush(); pend = { floats: b.parts.filter(p => p.t === 'float'), notes: b.parts.filter(p => p.t === 'note') };
      const parts = b.parts.filter(p => p.t !== 'float' && p.t !== 'note');
      const lbl = b.num ? label(b.num) : '';
      const txt = plain(parts), t = txt.trim();
      if (!t) { if (cur && (mode === 'stem' || mode === 'opsi') && ++run === 2 && cur.ruang == null) cur.ruang = cur.teks.length; continue; }
      run = 0;
      let m;
      // judul bagian
      const j = jenisDari(t);
      if (b.heading || (t.length < 90 && (RE_HEAD.test(t.replace(/^[A-HIVX]{1,4}\s*[.)]\s+/, '')) || RE_HEAD_LTR.test(t))) || (!b.num && (m = t.match(/^([IVX]{1,4})\s*[.)]\s+(.{0,80})$/)))) {
        if (b.heading && !j && !m && cur) { /* judul tanpa kata kunci: tetap anggap pemisah */ }
        sectJenis = j || (m ? jenisDari(m[2]) : sectJenis); expect = null; qNumId = null; if (cur) mode = 'antara'; continue;
      }
      if (/^kunci\s*jawaban\b[^:=]{0,40}$/i.test(t) || /^kunci\s*:?\s*$/i.test(t) && !cur) { mode = 'kunci'; continue; }
      if ((m = t.match(/^kunci(?:\s*jawaban)?\s*[:=]\s*(.*)$/i)) && cur) { cur.kunciRaw = m[1].trim(); mode = 'meta'; continue; }
      if ((m = t.match(/^(?:skor|bobot|poin)\s*[:=]\s*(\d+(?:[.,]\d+)?)\s*$/i)) && cur) { cur.skor = parseFloat(m[1].replace(',', '.')); continue; }
      if ((m = t.match(/^(?:jenis|tipe)(?:\s*soal)?\s*[:=]\s*(.+)$/i)) && cur) { cur.jenisRaw = jenisDari(m[1]) || m[1].trim(); continue; }
      if ((m = txt.match(/^\s*(?:pembahasan|penjelasan)\s*[:=]\s*/i)) && cur) { mode = 'bahas'; const h = html(potong(parts, m[0].length)); if (h) cur.bahas.push(`<p>${h}</p>`); continue; }
      // penomoran otomatis Word
      if (b.num && /decimal/.test(b.num.fmt) && mode !== 'bahas') {
        const id = b.num.numId; let q = false;
        if (qNumId === id) q = b.num.ilvl === qIlvl;
        else if (qNumId === null) q = qlike.has(id) || !!sectJenis;
        else if (mode !== 'stem' && mode !== 'opsi') q = qlike.has(id);
        if (q) { qNumId = id; qIlvl = b.num.ilvl; const no = expect === null ? 1 : expect; baru(no, parts); continue; }
      }
      // nomor manual
      if ((m = txt.match(/^\s*(\d{1,3})\s*([.)])\s+/)) && !b.num) {
        const no = +m[1], sep = m[2]; let q = false;
        if (!cur || mode === 'antara') q = true;
        else if (mode === 'bahas') {
          if (cur.bahasNo && no === cur.bahasNo + 1) cur.bahasNo = no;
          else if (no === expect) q = true;
          else if (no === 1) cur.bahasNo = 1;
        } else if (mode === 'stem') {
          if (sep === ')' && (no === 1 || (cur.stemNo && no === cur.stemNo + 1))) cur.stemNo = no;
          else if (expect === null || no === expect) q = true;
        } else if (expect === null || no === expect || no === 1) q = true;
        if (q) { baru(no, potong(parts, m[0].length)); continue; }
      }
      // pilihan jawaban
      if (cur && (mode === 'stem' || mode === 'opsi')) {
        if (b.num && /letter/i.test(b.num.fmt)) { const own = HURUF[cur.autoN++] || 'H'; opsiDari(parts, own); mode = 'opsi'; continue; }
        const nextL = HURUF[cur.opsi.length];
        if ((m = txt.match(/^\s*([A-Ha-h])\s*[.)]\s+/)) && m[1].toUpperCase() === nextL) {
          const rest = potong(parts, m[0].length);
          // "A. 3   B. 4   C. 5" dalam satu baris
          const onlyText = rest.every(p => p.t === 'text'), rt = plain(rest);
          const marks = []; const re = /(\t|\s{2,})([B-H])\s*[.)]\s+/g; let x;
          while ((x = re.exec(rt))) marks.push({ at: x.index, len: x[0].length, L: x[2] });
          const seqOk = marks.length > 0 && marks.every((mk, i) => mk.L === HURUF[cur.opsi.length + 1 + i]);
          if (onlyText && seqOk) {
            cur.opsi.push({ id: nextL, html: html(belah(rest, 0, marks[0].at)).trim() });
            marks.forEach((mk, i) => cur.opsi.push({ id: mk.L, html: html(belah(rest, mk.at + mk.len, i + 1 < marks.length ? marks[i + 1].at : rt.length)).trim() }));
          } else opsiDari(rest, nextL);
          mode = 'opsi'; continue;
        }
      }
      if (!cur || mode === 'antara') { preamble++; continue; }
      const h = (lbl ? esc(lbl) + ' ' : '') + html(parts); const wrapped = b.center ? `<p style="text-align:center">${h}</p>` : `<p>${h}</p>`;
      if (mode === 'opsi') tambah('opsi', h);
      else if (mode === 'bahas' || mode === 'meta') cur.bahas.push(wrapped);
      else cur.teks.push(wrapped);
    }
    flush();
    // gambar mengambang: taruh di soal pertama (mulai dari soal tempat jangkarnya) yang menyisakan ruang kosong
    lepas.forEach(f => {
      let k = soal.findIndex((q, i) => i >= f.dari && q.ruang != null);
      if (k < 0) k = Math.max(0, f.dari);
      const q = soal[k]; if (!q) return;
      const at = q.ruang != null ? q.ruang : q.teks.length;
      q.teks.splice(at, 0, `<p style="text-align:center"><img src="${f.src}" alt=""${f.w ? ` width="${f.w}"` : ''}></p>`);
      if (q.ruang != null) q.ruang++;
      q.warn.push('Gambar berposisi bebas di Word dipasang otomatis di soal ini — periksa letaknya.');
    });
    soal.forEach(q => q.opsi.sort((a, b) => a.id < b.id ? -1 : 1));
    return { soal: soal.map(final), preamble, kunciMassal: kunciMassal.trim() };
  }
  const polos = h => String(h).replace(/<math[\s\S]*?<\/math>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim().toLowerCase();
  function final(c) {
    const w = c.warn; const raw = (c.kunciRaw || '').trim();
    let jenis = jenisDari(c.jenisRaw) || '';
    const q = { no: c.no, jenis: '', teks: c.teks.join(''), opsi: c.opsi.map(o => ({ id: o.id, html: o.html })), kunci: '', skor: c.skor || 1, pembahasan: c.bahas.join(''), peringatan: w };
    if (!q.teks) w.push('Teks soal kosong.');
    if (q.opsi.length) {
      let letters = (raw.toUpperCase().match(/\b[A-H]\b/g) || []);
      if (!letters.length && /^[A-Ha-h]{2,5}$/.test(raw.replace(/[\s,.]/g, ''))) letters = raw.replace(/[\s,.]/g, '').toUpperCase().split('');
      if (!letters.length && raw) { const hit = q.opsi.find(o => polos(o.html) === raw.toLowerCase()); if (hit) letters = [hit.id]; }
      letters = [...new Set(letters)];
      const bad = letters.filter(L => !q.opsi.some(o => o.id === L));
      if (bad.length) w.push(`Kunci ${bad.join(',')} tidak ada di pilihan.`);
      jenis = jenis === 'pgk' || letters.length > 1 || c.sect === 'pgk' ? 'pgk' : (jenis === 'bs' && q.opsi.length === 2 ? 'bs' : 'pg');
      q.kunci = jenis === 'pgk' ? letters : (letters[0] || '');
      if (!letters.length) w.push(raw ? `Kunci "${raw}" tidak dikenali.` : 'Belum ada kunci jawaban.');
      if (q.opsi.length < 2) w.push('Pilihan jawaban kurang dari 2.');
      if (jenis === 'bs') q.opsi = [{ id: 'B', html: 'Benar' }, { id: 'S', html: 'Salah' }];
    } else {
      const sect = c.sect;
      const isBS = /^(b|benar|true|s|salah|false)$/i.test(raw);
      if (jenis === 'bs' || (sect === 'bs' && raw) || (!jenis && !sect && isBS)) {
        jenis = 'bs'; q.opsi = [{ id: 'B', html: 'Benar' }, { id: 'S', html: 'Salah' }];
        q.kunci = /^(b|benar|true)$/i.test(raw) ? 'B' : /^(s|salah|false)$/i.test(raw) ? 'S' : '';
        if (!q.kunci) w.push('Kunci benar-salah harus "Benar" atau "Salah".');
      } else if (jenis === 'uraian' || sect === 'uraian' || !raw || raw === '-') {
        jenis = 'uraian'; q.kunci = ''; if (raw && raw !== '-') q.pembahasan = `<p><b>Kunci/rubrik:</b> ${esc(raw)}</p>` + q.pembahasan;
      } else {
        jenis = 'isian'; q.kunci = raw.split(/\s*\|\s*|\s*;\s*|\s+atau\s+/i).map(s => s.trim()).filter(Boolean);
      }
    }
    q.jenis = jenis;
    return q;
  }

  /* Kunci massal: "1A 2C 3B", "1. A, 2. C", tabel No|Kunci, atau deretan huruf "ACBDA…".
     Nomor ke-n = soal ke-n yang punya pilihan (urut dokumen). PG kompleks: "4 A,C". */
  function terapkanKunci(soal, str) {
    const pg = soal.filter(q => q.opsi && q.opsi.length && q.jenis !== 'bs');
    const S = String(str || '').toUpperCase(); let n = 0;
    const set = (q, letters) => {
      letters = [...new Set(letters)].filter(L => q.opsi.some(o => o.id === L)); if (!letters.length) return;
      if (letters.length > 1 || q.jenis === 'pgk') { q.jenis = 'pgk'; q.kunci = letters; } else { q.jenis = 'pg'; q.kunci = letters[0]; }
      q.peringatan = (q.peringatan || []).filter(w => !/kunci/i.test(w)); n++;
    };
    const pairs = [...S.matchAll(/(\d{1,3})\s*[.\-:=)]?\s*([A-H](?:\s*[,+&/]\s*[A-H])*)(?![A-Z])/g)];
    if (pairs.length) pairs.forEach(m => { const q = pg[+m[1] - 1]; if (q) set(q, m[2].match(/[A-H]/g)); });
    else (S.match(/[A-H]/g) || []).forEach((L, i) => { if (pg[i]) set(pg[i], [L]); });
    return n;
  }
  async function parse(file) {
    const buf = file instanceof ArrayBuffer ? file : await file.arrayBuffer();
    const { blocks, warn } = await baca(buf);
    const { soal, preamble, kunciMassal } = susun(blocks);
    if (kunciMassal) { const n = terapkanKunci(soal, kunciMassal); if (n) warn.push(`${n} kunci diambil dari bagian "Kunci Jawaban" di akhir dokumen.`); }
    if (!soal.length) warn.push('Tidak ada soal yang dikenali. Pastikan tiap soal diawali nomor ("1." atau penomoran otomatis Word) dan pilihan diawali huruf ("A.").');
    return { soal, peringatan: warn, abaikan: preamble, kunciMassal };
  }
  return { parse, terapkanKunci, _mathML: mathML, _html: html };
})();
