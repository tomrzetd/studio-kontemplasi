/* XL — baca/tulis Excel (.xlsx) dan CSV tanpa pustaka luar, agar tetap jalan offline.
   Baca: unzip (DecompressionStream deflate-raw) + XML. Tulis: zip STORE + SpreadsheetML minimal. */
window.XL = (() => {
  const td = new TextDecoder(), te = new TextEncoder();
  const u16 = (b, o) => b[o] | (b[o + 1] << 8), u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
  async function inflate(data) {
    const ds = new DecompressionStream('deflate-raw');
    const out = new Response(new Blob([data]).stream().pipeThrough(ds));
    return new Uint8Array(await out.arrayBuffer());
  }
  async function unzip(buf) {
    const b = new Uint8Array(buf); let e = b.length - 22;
    while (e >= 0 && u32(b, e) !== 0x06054b50) e--;
    if (e < 0) throw new Error('Bukan berkas xlsx/zip');
    const n = u16(b, e + 10); let p = u32(b, e + 16); const files = {};
    for (let i = 0; i < n; i++) {
      const method = u16(b, p + 10), csize = u32(b, p + 20), nl = u16(b, p + 28), xl = u16(b, p + 30), cl = u16(b, p + 32), lo = u32(b, p + 42);
      const name = td.decode(b.subarray(p + 46, p + 46 + nl));
      const ds = lo + 30 + u16(b, lo + 26) + u16(b, lo + 28);
      files[name] = { method, data: b.subarray(ds, ds + csize) };
      p += 46 + nl + xl + cl;
    }
    return { async text(name) { const f = files[name]; if (!f) return null; return td.decode(f.method === 8 ? await inflate(f.data) : f.data); }, async bytes(name) { const f = files[name]; if (!f) return null; return f.method === 8 ? await inflate(f.data) : f.data.slice(); }, names: Object.keys(files) };
  }
  const xml = s => new DOMParser().parseFromString(s, 'application/xml');
  const colIdx = ref => { let n = 0; for (const ch of ref.replace(/\d+/g, '')) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
  async function readXlsx(buf) {
    const z = await unzip(buf);
    const wb = xml(await z.text('xl/workbook.xml'));
    const rels = xml(await z.text('xl/_rels/workbook.xml.rels') || '<x/>');
    const relMap = {}; [...rels.getElementsByTagName('Relationship')].forEach(r => relMap[r.getAttribute('Id')] = r.getAttribute('Target'));
    const ssx = await z.text('xl/sharedStrings.xml');
    const ss = ssx ? [...xml(ssx).getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join('')) : [];
    const sheets = {};
    for (const s of [...wb.getElementsByTagName('sheet')]) {
      const rid = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      let target = relMap[rid] || ''; target = target.replace(/^\/?xl\//, ''); const path = 'xl/' + target.replace(/^\//, '');
      const sx = await z.text(path); if (!sx) continue;
      const rows = [];
      [...xml(sx).getElementsByTagName('row')].forEach(r => {
        const ri = (+r.getAttribute('r') || rows.length + 1) - 1; const row = rows[ri] = rows[ri] || [];
        [...r.getElementsByTagName('c')].forEach(c => {
          const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], is = c.getElementsByTagName('is')[0];
          let val = '';
          if (t === 's') val = ss[+v?.textContent] ?? '';
          else if (t === 'inlineStr') val = is ? [...is.getElementsByTagName('t')].map(x => x.textContent).join('') : '';
          else if (t === 'b') val = v?.textContent === '1';
          else if (v) { const x = v.textContent; val = t === 'str' || t === 'e' || isNaN(+x) ? x : +x; }
          row[colIdx(c.getAttribute('r') || 'A')] = val;
        });
      });
      sheets[s.getAttribute('name')] = Array.from(rows, r => Array.from(r || [], x => x ?? ''));
    }
    return sheets;
  }
  function parseCSV(text) {
    const delim = (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true; else if (ch === delim) { row.push(cur); cur = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += ch;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(r => r.some(c => String(c).trim()));
  }
  async function readFile(file) {
    if (/\.csv$/i.test(file.name)) return { [file.name.replace(/\.csv$/i, '')]: parseCSV(await file.text()) };
    return readXlsx(await file.arrayBuffer());
  }
  const toObjects = rows => { if (!rows || !rows.length) return []; const h = rows[0].map(x => String(x).trim().toLowerCase()); return rows.slice(1).filter(r => r.some(c => String(c).trim() !== '')).map(r => Object.fromEntries(h.map((k, i) => [k, r[i] ?? '']))); };

  /* ---------- tulis ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = d => { let c = 0xffffffff; for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function zip(entries) {
    const parts = [], central = []; let off = 0;
    const w16 = v => [v & 255, (v >> 8) & 255], w32 = v => [v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255];
    entries.forEach(([name, str]) => {
      const nb = te.encode(name), d = te.encode(str), c = crc32(d);
      const lh = new Uint8Array([...w32(0x04034b50), ...w16(20), ...w16(0x0800), ...w16(0), ...w16(0), ...w16(0x21), ...w32(c), ...w32(d.length), ...w32(d.length), ...w16(nb.length), ...w16(0)]);
      parts.push(lh, nb, d);
      central.push(new Uint8Array([...w32(0x02014b50), ...w16(20), ...w16(20), ...w16(0x0800), ...w16(0), ...w16(0), ...w16(0x21), ...w32(c), ...w32(d.length), ...w32(d.length), ...w16(nb.length), ...w16(0), ...w16(0), ...w16(0), ...w16(0), ...w32(0), ...w32(off)]), nb);
      off += lh.length + nb.length + d.length;
    });
    const csize = central.reduce((s, x) => s + x.length, 0);
    const end = new Uint8Array([...w32(0x06054b50), ...w16(0), ...w16(0), ...w16(entries.length), ...w16(entries.length), ...w32(csize), ...w32(off), ...w16(0)]);
    return new Blob([...parts, ...central, end], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  const X = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const colName = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  function sheetXML(rows, opt = {}) {
    const widths = []; rows.forEach(r => r.forEach((c, i) => widths[i] = Math.min(60, Math.max(widths[i] || 6, String(c ?? '').length + 2))));
    const cols = widths.length ? `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : '';
    const body = rows.map((r, ri) => `<row r="${ri + 1}">${r.map((c, ci) => { const ref = colName(ci) + (ri + 1), st = ri === 0 && opt.header !== false ? ' s="1"' : ' s="2"'; if (c === '' || c == null) return ''; return typeof c === 'number' && isFinite(c) ? `<c r="${ref}"${st}><v>${c}</v></c>` : `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${X(c)}</t></is></c>`; }).join('')}</row>`).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0">${opt.header !== false ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' : ''}</sheetView></sheetViews>${cols}<sheetData>${body}</sheetData></worksheet>`;
  }
  function writeXlsx(sheets) {
    const names = Object.keys(sheets).map(n => n.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31));
    const E = [
      ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${names.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
      ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${X(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${names.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1565E9"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border/><border><left style="thin"><color rgb="FFD0D8E8"/></left><right style="thin"><color rgb="FFD0D8E8"/></right><top style="thin"><color rgb="FFD0D8E8"/></top><bottom style="thin"><color rgb="FFD0D8E8"/></bottom></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1"><alignment vertical="center" wrapText="1"/></xf><xf borderId="1" applyBorder="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs></styleSheet>`],
      ...Object.values(sheets).map((rows, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXML(rows)])
    ];
    return zip(E);
  }
  const fromObjects = (arr, cols) => { cols = cols || [...new Set(arr.flatMap(o => Object.keys(o)))]; return [cols, ...arr.map(o => cols.map(c => o[c] ?? ''))]; };
  return { readFile, readXlsx, parseCSV, toObjects, writeXlsx, fromObjects, unzip };
})();
