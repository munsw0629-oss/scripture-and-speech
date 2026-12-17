/* Scripture & Speech — Scripture reader and "grammar in the original text".
   Greek New Testament: Nestle 1904 (public domain), morphology and word glosses from MACULA Greek
   (© Biblica, CC BY 4.0; Berean Interlinear glosses, public domain).
   Hebrew Bible: Westminster Leningrad Codex, morphology and glosses from MACULA Hebrew (© Biblica, CC BY 4.0,
   including OpenScriptures Hebrew Bible morphology and Cherith glosses, CC BY 4.0).
   English: World English Bible (public domain).
   Spanish: Versión Biblia Libre, © 2018-2020 Jonathan Gallagher y Shelly Barrios de Avila, CC BY-SA 4.0 (eBible.org).
   Text files live in bible/ and are downloaded one book at a time, then kept for offline use. */
'use strict';
(function () {
  const SX = window.SX = {};
  const OPTKEY = 'sns-reader-options';
  const R = {lang: 'G', book: 'JHN', ch: 1, range: null, sel: null, whole: false};
  let opt = {gloss: true, eng: true, es: false, snd: true, tr: true, acc: false, size: 1, gv: 'e'};
  try { Object.assign(opt, JSON.parse(localStorage.getItem(OPTKEY) || '{}')); } catch (e) {}
  const saveOpt = () => { try { localStorage.setItem(OPTKEY, JSON.stringify(opt)); } catch (e) {} };
  const cache = {}, pending = {};
  let plan = null, planErr = false;
  const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  // ---------- data loading ----------
  function get(path) {
    if (cache[path]) return cache[path];
    if (!pending[path]) pending[path] = fetch(path).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(d => { cache[path] = d; delete pending[path]; rerender(); return d; })
      .catch(e => { delete pending[path]; cache['err:' + path] = true; rerender(); });
    return null;
  }
  const failed = path => !!cache['err:' + path];
  function rerender() { clearTimeout(SX._t); SX._t = setTimeout(() => { if (typeof render === 'function' && (view === 'Read' || view === 'Study')) { const y = scrollY; render(); scrollTo(0, y); } }, 30); }
  function loadPlan() { if (plan) return plan; const p = get('bible/plan.json'); if (p) plan = p; else if (failed('bible/plan.json')) planErr = true; return plan; }
  const bookPath = (L, b) => `bible/${L.toLowerCase()}/${b}.json`;
  const lex = L => get(`bible/${L.toLowerCase()}/lex.json`);

  // Hebrew cantillation marks (accents) can be hidden for easier reading; vowels stay.
  const noAcc = s => s.replace(/[֑-ֽׅ֯ׄ]/g, '');
  const H = s => (opt.acc ? s : noAcc(s));
  const books = L => (plan ? plan.books[L] : []);
  const bookName = (L, b) => ((books(L).find(x => x[0] === b) || [b, b])[1]);

  // ---------- pronunciation ----------
  // Greek → the course's classroom (Erasmian) respelling: syllables with hyphens, stressed syllable in capitals
  // (ὁ λόγος → ho LO-gos, ἐκκλησία → ek-klē-SI-a). The same syllables drive the classroom voice.
  const G_V = {'α': 'a', 'ε': 'e', 'η': 'ē', 'ι': 'i', 'ο': 'o', 'υ': 'y', 'ω': 'ō'};
  const G_D = {'αι': 'ai', 'ει': 'ei', 'οι': 'oi', 'υι': 'yi', 'αυ': 'au', 'ευ': 'eu', 'ηυ': 'ēu', 'ου': 'ou'};
  const G_C = {'β': 'b', 'γ': 'g', 'δ': 'd', 'ζ': 'z', 'θ': 'th', 'κ': 'k', 'λ': 'l', 'μ': 'm', 'ν': 'n', 'ξ': 'x', 'π': 'p', 'ρ': 'r', 'σ': 's', 'ς': 's', 'τ': 't', 'φ': 'ph', 'χ': 'ch', 'ψ': 'ps'};
  const G_ES_V = {'a': 'a', 'e': 'e', 'ē': 'e', 'i': 'i', 'o': 'o', 'y': 'i', 'ō': 'o', 'ai': 'ai', 'ei': 'ei', 'oi': 'oi', 'yi': 'ui', 'au': 'au', 'eu': 'eu', 'ēu': 'eu', 'ou': 'u'};
  const G_ES_C = {'th': 'z', 'ph': 'f', 'ch': 'j', 'x': 'ks', 'z': 'ds', 'ps': 'ps'};
  const G_ONSET = /^[βγδκπτθφχ][λρ]$/; // pairs that start the next syllable (bi-BLI-on, AN-thrō-pos)
  function grkSyl(word) {
    const ch = []; for (const c of word.toLowerCase().normalize('NFD')) { if (/[\u0300-\u036f]/.test(c)) { if (ch.length) ch[ch.length - 1].m += c; } else if (/[α-ως]/.test(c)) ch.push({b: c, m: ''}); }
    const tk = [];
    for (let i = 0; i < ch.length; i++) {
      const c = ch[i];
      if (G_V[c.b]) {
        const n = ch[i + 1], d = n && G_D[c.b + n.b] && !/\u0308/.test(n.m) ? c.b + n.b : null, m = c.m + (d ? n.m : '');
        tk.push({v: true, g: d || c.b, t: d ? G_D[d] : G_V[c.b], acc: /[\u0301\u0300\u0342]/.test(m), h: /\u0314/.test(m)}); if (d) i++;
      } else tk.push({v: false, g: c.b, t: c.b === 'γ' && ch[i + 1] && /[γκξχ]/.test(ch[i + 1].b) ? 'n' : G_C[c.b]});
    }
    const vi = tk.map((x, i) => x.v ? i : -1).filter(i => i >= 0); if (!vi.length) return null;
    const syl = vi.map(i => ({on: [], nuc: tk[i], co: []}));
    tk.slice(0, vi[0]).forEach(x => syl[0].on.push(x));
    for (let k = 0; k < vi.length; k++) {
      const between = tk.slice(vi[k] + 1, k + 1 < vi.length ? vi[k + 1] : tk.length);
      if (k + 1 >= vi.length) { syl[k].co = between; break; }
      let cut = between.length ? between.length - 1 : 0;
      if (between.length >= 2 && G_ONSET.test(between[between.length - 2].g + between[between.length - 1].g)) cut = between.length - 2;
      syl[k].co = between.slice(0, cut); syl[k + 1].on = between.slice(cut);
    }
    let st = syl.findIndex(x => x.nuc.acc); if (syl.length < 2) st = -1;
    return {syl, st};
  }
  function grkPron(word) {
    const r = grkSyl(word); if (!r) return '';
    return r.syl.map((x, i) => { const t = (x.nuc.h && !x.on.length ? 'h' : '') + x.on.map(c => c.t).join('') + x.nuc.t + x.co.map(c => c.t).join(''); return i === r.st ? t.toUpperCase() : t; }).join('-');
  }
  const ES_ACC = {a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú'};
  function grkEs(word) { // classroom pronunciation written the Spanish way, for a Spanish voice (pure vowels, like Erasmian Greek)
    const r = grkSyl(word); if (!r) return '';
    let out = r.syl.map((x, i) => {
      let v = G_ES_V[x.nuc.t] || x.nuc.t; if (i === r.st) v = v.replace(/^([aeo])|^([iu])(?![aeo])/, (m) => ES_ACC[m] || m);
      const c = cs => cs.map(z => G_ES_C[z.t] || z.t).join('');
      let on = (x.nuc.h && !x.on.length ? 'j' : '') + c(x.on); if (/g$/.test(on) && /^[ei]/.test(v)) on += 'u';
      return on + v + c(x.co);
    }).join('');
    return out.replace(/ll/g, 'l');
  }
  // Spanish: syllables with the stressed one in capitals (principio → prin-CI-pio)
  function esPron(word) {
    const w = word.toLowerCase().replace(/[^a-záéíóúüñ]/g, ''); if (!w) return '';
    const V = 'aeiouáéíóúü', strong = /[aeoáéíóú]/, units = [];
    for (let i = 0; i < w.length; i++) { const two = w.slice(i, i + 2); if (['ch', 'll', 'rr', 'qu', 'gu'].includes(two) && (two !== 'qu' && two !== 'gu' || /[eéií]/.test(w[i + 2] || ''))) { units.push(two); i++; } else units.push(w[i]); }
    const isV = u => V.includes(u), nuc = [];
    for (let i = 0; i < units.length; i++) if (isV(units[i])) {
      if (nuc.length && nuc[nuc.length - 1].end === i - 1) { const a = units[i - 1], b = units[i]; if (!(strong.test(a) && strong.test(b)) && !/[íú]/.test(a + b)) { nuc[nuc.length - 1].end = i; continue; } }
      nuc.push({start: i, end: i});
    }
    if (!nuc.length) return w;
    const OK = /^(pl|pr|bl|br|fl|fr|tr|dr|cl|cr|gl|gr|kl|kr)$/, cuts = [0];
    for (let k = 1; k < nuc.length; k++) { const cons = units.slice(nuc[k - 1].end + 1, nuc[k].start); let n = cons.length ? 1 : 0; if (cons.length >= 2 && OK.test(cons.slice(-2).join(''))) n = 2; cuts.push(nuc[k].start - n); }
    const syl = cuts.map((c, k) => units.slice(c, cuts[k + 1] ?? units.length).join(''));
    let st = syl.findIndex(x => /[áéíóú]/.test(x)); if (st < 0) st = syl.length < 2 ? -1 : /[aeiouns]$/.test(w) ? syl.length - 2 : syl.length - 1;
    return syl.map((x, i) => i === st && syl.length > 1 ? x.toUpperCase() : x).join('-');
  }

  // Hebrew → the course's easy respelling (בְּרֵאשִׁית → be-re-SHIT; capitals = stressed syllable).
  // Sounds come from the scholarly transliteration; the stress comes from the accent marks in the Hebrew text.
  const H_C = {'š': 'sh', 'ś': 's', 'ṯ': 't', 'ḏ': 'd', 'ḡ': 'g', 'ḵ': 'kh', 'p̄': 'f', 'ḇ': 'v', 'ṭ': 't', 'ṣ': 'ts', 'ḥ': 'kh', 'q': 'k', 'w': 'v', 'ʾ': '', 'ʿ': ''};
  const H_FULL = {'a': 'a', 'ā': 'a', 'â': 'a', 'e': 'e', 'ē': 'e', 'ê': 'e', 'i': 'i', 'ī': 'i', 'î': 'i', 'o': 'o', 'ō': 'o', 'ô': 'o', 'u': 'u', 'ū': 'u', 'û': 'u'};
  const H_RED = {'ə': 'e', 'ă': 'a', 'ĕ': 'e', 'ŏ': 'o', 'ᵃ': 'a'};
  const H_POST = /[\u0599\u0592\u05AE\u05A9\u05A0\u059A\u05AD]/; // accents written at the edge of a word, not on the stressed syllable
  function hebStressK(heb) { // how many full vowels from the stressed syllable to the end (0 = unknown)
    const L = []; for (const c of heb.normalize('NFD')) { if (/[\u05D0-\u05EA]/.test(c)) L.push({c, m: ''}); else if (L.length && /[\u0591-\u05C7]/.test(c)) L[L.length - 1].m += c; }
    const full = (x, i) => { if (/[\u05B4-\u05BB\u05C7]/.test(x.m)) { // furtive patach (final ח ע הּ after a vowel) is not a syllable of its own
        if (i === L.length - 1 && /\u05B7/.test(x.m) && /[חעה]/.test(x.c) && i > 0 && (/[\u05B4-\u05BB\u05C7]/.test(L[i - 1].m) || /[וי]/.test(L[i - 1].c))) return 0; return 1; }
      if (x.c === 'ו' && /\u05BC/.test(x.m) && i > 0 && !/[\u05B0-\u05BB\u05C7]/.test(L[i - 1].m)) return 1; return 0; };
    let at = -1; L.forEach((x, i) => { if (/[\u0591-\u05AF]/.test(x.m.replace(new RegExp(H_POST.source, 'g'), ''))) at = i; }); // the last accent marks the main stress
    if (at < 0) { const p = L.map((x, i) => /\u0599/.test(x.m) ? i : -1).filter(i => i >= 0); if (p.length > 1) at = p[0]; }
    if (at < 0 && /\u05C3\s*$/.test(heb)) { for (let i = L.length - 1; i >= 0; i--) if (/\u05BD/.test(L[i].m)) { at = i; break; } } // silluq on the last word of a verse
    if (at < 0) return 0;
    let k = 0; L.forEach((x, i) => { if (i >= at) k += full(x, i); }); return k;
  }
  function hebPron(heb, tr) {
    if (!tr) return '';
    const cons = heb.replace(/[^\u05D0-\u05EA]/g, '');
    if (cons.endsWith('יהוה')) { // the divine name is read “Adonai”
      const nfd = heb.normalize('NFD'), at = nfd.lastIndexOf('י'), preH = nfd.slice(0, at), pc = preH.replace(/[^\u05D0-\u05EA]/g, '');
      const p = pc ? hebPron(preH, hebTr(preH)).toLowerCase() : '';
      return p ? (/a$/.test(p) ? p + '-do-NAI' : p + '-a-do-NAI') : 'a-do-NAI';
    }
    let t = tr.normalize('NFC').replace(/[*:\u2013\uFFFD]/g, '').replace(/-+$/, '').replace(/-/g, '');
    // split into sound units
    const U = []; const s = t.normalize('NFD');
    for (let i = 0; i < s.length; i++) {
      let u = s[i]; while (i + 1 < s.length && /[\u0300-\u036f]/.test(s[i + 1])) u += s[++i]; u = u.normalize('NFC');
      if (u === 'i' && s[i + 1] === 'y' && !/[aeiouāēīōūâêîôûəăĕŏ]/.test((s[i + 2] || '').normalize('NFC'))) { U.push({v: 1, t: 'i', full: 1}); i++; continue; }
      if (H_FULL[u]) U.push({v: 1, t: H_FULL[u], full: 1}); else if (H_RED[u]) U.push({v: 1, t: H_RED[u], full: 0});
      else if (/[a-zšśṯḏḡḵḇṭṣḥʾʿ]|p̄/.test(u)) U.push({v: 0, t: u in H_C ? H_C[u] : u, raw: u});
    }
    if (U.length > 1 && U[U.length - 1].v && !U[U.length - 1].full && U[U.length - 1].t === 'e' && /ə$/.test(t.normalize('NFC'))) U.pop(); // a final shewa is silent
    for (let i = U.length - 1; i > 0; i--) if (!U[i].v && !U[i - 1].v && U[i].raw === U[i - 1].raw) U.splice(i, 1); // doubled letters are said once
    if (U.length > 1 && !U[U.length - 1].v && U[U.length - 1].raw === 'h' && U[U.length - 2].v) U.pop();        // silent final ה
    const vi = U.map((x, i) => x.v ? i : -1).filter(i => i >= 0); if (!vi.length) return t;
    const syl = vi.map(i => ({on: '', nuc: U[i], co: ''}));
    syl[0].on = U.slice(0, vi[0]).map(x => x.t).join('');
    for (let k = 0; k < vi.length; k++) {
      const mid = U.slice(vi[k] + 1, k + 1 < vi.length ? vi[k + 1] : U.length);
      if (k + 1 >= vi.length) { syl[k].co = mid.map(x => x.t).join(''); break; }
      const cut = mid.length ? mid.length - 1 : 0; syl[k].co = mid.slice(0, cut).map(x => x.t).join(''); syl[k + 1].on = mid.slice(cut).map(x => x.t).join('');
    }
    const fullIdx = syl.map((x, i) => x.nuc.full ? i : -1).filter(i => i >= 0);
    let k = hebStressK(heb), st = -1;
    if (/־$/.test(heb) && !k) st = -2;                 // joined to the next word by a maqaf: no stress of its own
    else if (k && k <= fullIdx.length) st = fullIdx[fullIdx.length - k];
    else if (fullIdx.length) { const a = syl[fullIdx[fullIdx.length - 1]], b = syl[fullIdx[fullIdx.length - 2]];
      st = b && (a.nuc.t === 'e' && b.nuc.t === 'e' || a.nuc.t === 'i' && b.nuc.t === 'a' && a.on === 'y') ? fullIdx[fullIdx.length - 2] : fullIdx[fullIdx.length - 1]; }
    let out = syl.map((x, i) => { const w = x.on + x.nuc.t + x.co; return i === st && syl.length > 1 ? w.toUpperCase() : w; });
    return out.join('-').replace(/--+/g, '-').replace(/^-|-$/g, '');
  }
  // Fallback when the source has no transliteration: read the vowel points directly (same spelling scheme).
  const H_L = {'א': 'ʾ', 'ב': 'ḇ', 'ג': 'ḡ', 'ד': 'ḏ', 'ה': 'h', 'ו': 'w', 'ז': 'z', 'ח': 'ḥ', 'ט': 'ṭ', 'י': 'y', 'כ': 'ḵ', 'ך': 'ḵ', 'ל': 'l', 'מ': 'm', 'ם': 'm', 'נ': 'n', 'ן': 'n', 'ס': 's', 'ע': 'ʿ', 'פ': 'p̄', 'ף': 'p̄', 'צ': 'ṣ', 'ץ': 'ṣ', 'ק': 'q', 'ר': 'r', 'ש': 'š', 'ת': 'ṯ'};
  const H_HARD = {'ב': 'b', 'ג': 'g', 'ד': 'd', 'כ': 'k', 'ך': 'k', 'פ': 'p', 'ף': 'p', 'ת': 't'};
  const H_PT = {'\u05B4': 'i', '\u05B5': 'ē', '\u05B6': 'e', '\u05B7': 'a', '\u05B8': 'ā', '\u05C7': 'o', '\u05B9': 'ō', '\u05BA': 'ō', '\u05BB': 'u', '\u05B1': 'ĕ', '\u05B2': 'ă', '\u05B3': 'ŏ'};
  function hebTr(heb) {
    const L = []; for (const c of heb.normalize('NFD')) { if (/[\u05D0-\u05EA]/.test(c)) L.push({c, m: ''}); else if (L.length && /[\u05B0-\u05C7]/.test(c)) L[L.length - 1].m += c; }
    const vow = m => { for (const k in H_PT) if (m.includes(k)) return H_PT[k]; return m.includes('\u05B0') ? 'shewa' : ''; };
    let out = '', prev = null;
    L.forEach((x, i) => {
      let v = vow(x.m), dag = x.m.includes('\u05BC'), last = i === L.length - 1, nx = L[i + 1];
      // a letter with no vowel of its own followed by וֹ / וּ takes that vowel (תְהוֹם, הָאוֹר, מִלְאוּ)
      if (!v && nx && nx.c === 'ו' && (/[\u05B9\u05BA]/.test(nx.m) || (nx.m.includes('\u05BC') && !vow(nx.m.replace('\u05BC', ''))))) {
        const c = x.c === 'ש' ? (x.m.includes('\u05C2') ? 'ś' : 'š') : (dag && H_HARD[x.c]) || H_L[x.c];
        out += c + (/[\u05B9\u05BA]/.test(nx.m) ? 'ô' : 'û'); prev = {v: 'ô'}; L[i + 1].done = 1; return; }
      if (x.done) return;
      if (x.c === 'כ' && nx && nx.c === 'ל' && i === L.length - 2 && /\u05B8/.test(x.m)) v = 'o'; // כָּל is read "kol"
      if (x.c === 'ו' && prev !== null && !prev.v) { if (dag && !v) { out += 'û'; prev = {v: 'û'}; return; } if (v === 'ō') { out += 'ô'; prev = {v: 'ô'}; return; } }
      if (x.c === 'ו' && i === 0 && dag && !v) { out += 'û'; prev = {v: 'û'}; return; }
      if (x.c === 'י' && !v && !dag && prev && /^[iēe]$/.test(prev.v)) { if (prev.v === 'i') out += 'y'; return; }
      if ((x.c === 'א' || x.c === 'ה') && !v && !dag && (last || (prev && prev.v))) { if (x.c === 'ה' && last) out += 'h'; return; }
      let c = x.c === 'ש' ? (x.m.includes('\u05C2') ? 'ś' : 'š') : (dag && H_HARD[x.c]) || H_L[x.c];
      if (last && v === 'a' && /[חעה]/.test(x.c) && prev && prev.v) { out += 'ᵃ' + c; return; }
      if (v === 'shewa') v = (i === 0 || (prev && prev.v === 'shewa') || dag) && !last ? 'ə' : '';
      out += c + (v === 'shewa' ? '' : v); prev = {v: v || (vow(x.m) === 'shewa' ? 'shewa' : '')};
    });
    return out;
  }
  // The source transliteration is used when it covers the whole word; otherwise the vowel points are read.
  function hebSay2(heb, tr) {
    const letters = heb.replace(/[^\u05D0-\u05EA]/g, '').length, tc = (tr || '').normalize('NFD').replace(/[^a-zʾʿ]/g, '').replace(/[aeiouy]/g, '').length;
    const use = tr && tc >= Math.max(1, letters * .5) ? tr : hebTr(heb);
    return {tr: use, pr: hebPron(heb, use)};
  }

  // ---------- word rendering ----------
  // Greek word: [surface, gloss, lemmaId, morphId]; Hebrew word: [[[text, gloss, lemmaId, morphId], ...], after, translit]
  function wordHtml(L, w, id) {
    if (L === 'G') {
      return `<span class="sx-w" role="button" tabindex="0" data-sx="w" data-id="${id}"><b>${E(w[0])}</b>${opt.tr ? `<em>${E(grkPron(w[0]))}</em>` : ''}${opt.gloss ? `<i>${E(w[1] || '·')}</i>` : ''}</span>`;
    }
    const surf = w[0].map(m => m[0]).join('') + (w[1] === '־' ? '־' : w[1] === '׃' ? '׃' : '');
    const gl = w[0].map(m => m[1]).filter(Boolean).join(' ');
    return `<span class="sx-w" role="button" tabindex="0" data-sx="w" data-id="${id}"><b>${E(H(surf))}</b>${opt.tr ? `<em dir="ltr">${E(hebSay2(surf, w[2]).pr)}</em>` : ''}${opt.gloss ? `<i dir="ltr">${E(gl || '·')}</i>` : ''}</span>`;
  }
  // Spanish (VBL) uses English verse numbers: Hebrew rows carry the English reference when it differs.
  function spaFor(L, b, c, row) {
    const d = cache[bookPath('S', b)]; if (!d) return null;
    const [v, , , lab] = row;
    if (lab === 'title') return v === 1 ? ((d.t || {})[c] || '') : '';
    let cc = c, vv = v; const m = /(\d+):(\d+)/.exec(lab || ''); if (m) { cc = +m[1]; vv = +m[2]; }
    const r = d.c[cc - 1] && d.c[cc - 1].find(x => x[0] === vv); return r ? r[1] : '';
  }
  function verseHtml(L, b, c, row, inRange) {
    if (L === 'S') return spaVerseHtml(b, c, row, inRange);
    const [v, ws, eng, lab] = row, es = opt.es ? spaFor(L, b, c, row) : null;
    const label = lab && lab !== 'title' ? ` <small class="sx-elab">(English ${E(lab)})</small>` : lab === 'title' ? ' <small class="sx-elab">(title)</small>' : '';
    return `<div class="sx-verse ${inRange === false ? 'sx-dim' : ''}" id="sx-${c}-${v}">
      <div class="sx-orig ${L === 'H' ? 'sx-heb' : 'sx-grk'}" dir="${L === 'H' ? 'rtl' : 'ltr'}" lang="${L === 'H' ? 'he' : 'grc'}"><sup dir="ltr">${v}</sup>${ws.map((w, i) => wordHtml(L, w, `${b}|${c}|${v}|${i}`)).join(' ')}</div>
      ${opt.eng ? `<p class="sx-eng">${eng ? E(eng) : '<span class="muted">—</span>'}${label}</p>` : ''}
      ${opt.es ? (es === null ? '<p class="sx-es muted">Cargando…</p>' : es ? `<p class="sx-es" lang="es-MX"><span class="sx-tag">ES</span> ${E(es)}</p>` : '') : ''}
      ${soundRow(L, c, v, opt.eng && eng)}</div>`;
  }
  // Spanish Bible row: [v, spanish, english]
  function spaVerseHtml(b, c, row, inRange) {
    const [v, es, eng] = row;
    return `<div class="sx-verse ${inRange === false ? 'sx-dim' : ''}" id="sx-${c}-${v}">
      <p class="sx-spa" lang="es-MX"><sup>${v}</sup>${es ? E(es).split(/(\s+)/).map(t => /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(t) ? `<span class="sx-sw" role="button" tabindex="0" data-sx="sw" data-w="${t}">${t}</span>` : t).join('') : '<span class="muted">—</span>'}</p>
      ${opt.eng ? `<p class="sx-eng">${eng ? E(eng) : '<span class="muted">—</span>'}</p>` : ''}
      ${soundRow('S', c, v, opt.eng && eng)}</div>`;
  }
  // ---------- sound: Greek (el-GR), Hebrew (he-IL), English, Spanish (es-MX) ----------
  const VOICE = {G: ['el-gr', 'el', 'Greek'], H: ['he-il', 'he', 'Hebrew'], E: ['en-us', 'en', 'English'], S: ['es-mx', 'es', 'Spanish']};
  // Greek: polytonic → accents the device voice understands (breathings and iota subscript dropped).
  const grkSay = t => t.normalize('NFD').replace(/[\u0300\u0342]/g, '\u0301').replace(/[\u0313\u0314\u0345]/g, '').normalize('NFC');
  // Hebrew: vowels kept, cantillation and verse marks dropped, maqaf read as a space.
  const hebSay = t => noAcc(t).replace(/[\u05BE]/g, ' ').replace(/[\u05C0\u05C3]/g, '');
  function soundRow(L, c, v, hasEng, exi) {
    if (!opt.snd) return '';
    const b = (k, lab) => `<button data-sx="say" data-l="${k}" data-c="${c}" data-v="${v}"${exi !== undefined ? ` data-x="${exi}"` : ''} aria-label="Listen in ${VOICE[k][2]}">🔊 ${lab}</button>`;
    return `<div class="sx-sound">${L === 'S' ? b('S', 'Español') : b(L, L === 'G' ? 'Greek' : 'Hebrew')}${hasEng ? b('E', 'English') : ''}${L !== 'S' && opt.es ? b('S', 'Español') : ''}</div>`;
  }
  let warned = {};
  function say(k, list, slow) { const sl = slow ? .62 : 1;
    if (!('speechSynthesis' in window)) { alert('Text-to-speech is not available in this browser.'); return; }
    if (k === 'G' && opt.gv !== 'm') { // classroom (Erasmian) Greek: read with a Spanish voice, which has the same pure vowels
      speechSynthesis.cancel(); const vs = speechSynthesis.getVoices(), vc = vs.find(x => /^es[-_]es$/i.test(x.lang)) || vs.find(x => /^es/i.test(x.lang));
      list.filter(Boolean).forEach(t => { const u = new SpeechSynthesisUtterance(t.split(/\s+/).map(grkEs).filter(Boolean).join(' ')); u.lang = vc ? vc.lang : 'es-ES'; u.rate = .78 * sl; if (vc) u.voice = vc; speechSynthesis.speak(u); });
      return;
    }
    speechSynthesis.cancel(); const voices = speechSynthesis.getVoices(), [full, short, name] = VOICE[k];
    const vc = voices.find(x => x.lang.toLowerCase().replace('_', '-') === full) || voices.find(x => x.lang.toLowerCase().startsWith(short));
    if (!vc && voices.length && !warned[k] && (k === 'G' || k === 'H')) { warned[k] = true;
      alert(`This device has no ${name} voice yet, so the audio may not sound right. To add one: on iPhone/iPad, Settings › Accessibility › Spoken Content › Voices › ${name}; on Android, Settings › Text-to-speech › Google › Install voice data › ${name}; on Windows, Settings › Time & language › Speech › Add voices.`); }
    list.filter(Boolean).forEach(t => { const u = new SpeechSynthesisUtterance(k === 'G' ? grkSay(t) : k === 'H' ? hebSay(t) : t); u.lang = vc ? vc.lang : full; u.rate = (k === 'E' ? .9 : .8) * sl; if (vc) u.voice = vc; speechSynthesis.speak(u); });
  }
  // text of one verse row in a language
  function rowText(L, k, b, c, row) {
    if (L === 'S') return k === 'S' ? row[1] : row[2];
    if (k === 'E') return row[2];
    if (k === 'S') return spaFor(L, b, c, row);
    if (L === 'G') return row[1].map(w => w[0]).join(' ');
    return row[1].map(w => w[0].map(m => m[0]).join('') + (w[1] === '־' ? '־' : ' ')).join('').trim();
  }
  // Spanish text-to-speech (Mexican Spanish voice when the device has one); plays verses one after another.
  function sayEs(list) { return say('S', list);
  }
  function shownRows() { // [chapter, row] pairs currently on screen
    const L = R.lang, d = cache[bookPath(L, R.book)]; if (!d) return [];
    const rg = R.range && R.range.b === R.book && R.range.L === L && !R.whole ? R.range : null, out = [];
    if (rg) { for (let c = rg.c1; c <= rg.c2; c++) d.c[c - 1].forEach(r => { if ((c > rg.c1 || r[0] >= rg.v1) && (c < rg.c2 || r[0] <= rg.v2)) out.push([c, r]); }); }
    else { const t = L === 'S' && (d.t || {})[R.ch]; if (t) out.push([R.ch, [0, t, '']]); d.c[R.ch - 1].forEach(r => out.push([R.ch, r])); }
    return out;
  }

  // ---------- word details ----------
  function findWord(id) {
    const [b, c, v, i] = id.split('|'), L = R.lang, d = cache[bookPath(L, b)];
    const row = d && d.c[+c - 1] && d.c[+c - 1].find(r => r[0] === +v);
    return row && {L, w: row[1][+i], ref: `${bookName(L, b)} ${c}:${v}`};
  }
  function detailHtml() {
    if (!R.sel) return '';
    let body = '';
    if (R.sel.kind === 'ex') { // a word from a grammar example
      const {L, w, ref} = R.sel;
      if (L === 'G') body = `<div class="sx-dw sx-grk" lang="grc">${E(w[0])}</div>${sayRow('G', w[0], grkPron(w[0]))}<p><b>Meaning here:</b> ${E(w[1] || '—')}</p><p><b>Parsing:</b> ${E(w[2])}</p>`;
      else { const parts = w[4].split('|'), pr = w[2].split(' + ');
        const hs = hebSay2(w[0], w[7]);
        body = `<div class="sx-dw sx-heb" dir="rtl" lang="he">${E(H(w[0]))}</div>${sayRow('H', w[0], hs.pr)}<p class="small muted">Transliteration: ${E(hs.tr)}</p><p><b>Meaning here:</b> ${E(w[1] || '—')}</p>
          ${parts.map((p, k) => `<div class="sx-part"><span class="sx-heb" dir="rtl" lang="he">${E(H(p))}</span><span>${E(pr[k] || '')}</span></div>`).join('')}`; }
      return sheet(ref, body);
    }
    if (R.sel.kind === 'sw') { const w = R.sel.w;
      return sheet(R.sel.ref, `<div class="sx-dw sx-spa" lang="es-MX">${E(w)}</div>${sayRow('S', w, esPron(w))}<p class="small muted">Capital letters show the stressed syllable.</p>`); }
    const f = findWord(R.sel.id), lx = lex(R.lang);
    if (!f || !lx) return '';
    if (f.L === 'G') {
      const w = f.w;
      body = `<div class="sx-dw sx-grk" lang="grc">${E(w[0])}</div>${sayRow('G', w[0], grkPron(w[0]))}
        <p><b>Dictionary form:</b> <span class="sx-grk" lang="grc">${E(lx.lemma[w[2]])}</span> — ${E(lx.gloss[w[2]] || '')}</p>
        <p><b>Meaning here:</b> ${E(w[1] || '—')}</p><p><b>Parsing:</b> ${E(lx.parse[w[3]])}</p>`;
    } else {
      const w = f.w, surf = w[0].map(m => m[0]).join(''), hs = hebSay2(surf + (w[1] === '׃' ? '׃' : ''), w[2]);
      body = `<div class="sx-dw sx-heb" dir="rtl" lang="he">${E(H(surf))}</div>${sayRow('H', surf, hs.pr)}<p class="small muted">Transliteration: ${E(hs.tr)}</p>
        ${w[0].map(m => `<div class="sx-part"><span class="sx-heb" dir="rtl" lang="he">${E(H(m[0]))}</span><span><b>${E(m[1] || '—')}</b><br><small>${E(lx.parse[m[3]])} · from <span class="sx-heb" lang="he">${E(H(lx.lemma[m[2]]))}</span> (${E(lx.gloss[m[2]] || '')})</small></span></div>`).join('')}`;
    }
    return sheet(f.ref, body);
  }
  const voiceSw = () => `<div class="sx-gv"><span class="small muted">Greek voice:</span><button class="${opt.gv !== 'm' ? 'active' : ''}" data-sx="gv" data-v="e">Classroom (Erasmian)</button><button class="${opt.gv === 'm' ? 'active' : ''}" data-sx="gv" data-v="m">Modern Greek</button></div>`;
  const sayRow = (L, word, pron) => `<div class="sx-say-w"><button class="primary" data-sx="sayw" data-l="${L}" data-t="${E(word)}">🔊 Hear it</button><button data-sx="sayw" data-l="${L}" data-t="${E(word)}" data-slow="1">🐢 Slowly</button><span class="sx-pron">${E(pron)}</span></div>${L === 'G' ? voiceSw() : ''}`;
  const sheet = (ref, body) => `<div class="sx-sheet" role="dialog" aria-label="Word details"><div class="sx-sheet-in"><div class="sx-sheet-h"><span class="eyebrow">${E(ref)}</span><button data-sx="close" aria-label="Close">✕</button></div>${body}</div></div>`;

  // ---------- Read view ----------
  function optsHtml() {
    const t = (k, l) => `<button class="${opt[k] ? 'active' : ''}" data-sx="opt" data-k="${k}" aria-pressed="${!!opt[k]}">${l}</button>`;
    const snd = `${t('snd', 'Sound buttons')}<button data-sx="sayall" data-l="${R.lang}">🔊 Listen to all${R.lang === 'S' ? '' : R.lang === 'G' ? ' (Greek)' : ' (Hebrew)'}</button>${opt.eng ? `<button data-sx="sayall" data-l="E">🔊 All in English</button>` : ''}${R.lang !== 'S' && opt.es ? `<button data-sx="sayall" data-l="S">🔊 Todo en español</button>` : ''}<button data-sx="stop" aria-label="Stop audio">■ Stop</button>`;
    if (R.lang === 'S') return `<div class="sx-opts">${t('eng', 'English')}${snd}
      <button data-sx="size" data-d="-1" aria-label="Smaller text">A−</button><button data-sx="size" data-d="1" aria-label="Larger text">A+</button></div>`;
    return `<div class="sx-opts">${t('gloss', 'Word glosses')}${t('eng', 'English')}${t('es', 'Español')}${t('tr', 'Pronunciation')}${R.lang === 'H' ? t('acc', 'Accent marks') : ''}${snd}
      <button data-sx="size" data-d="-1" aria-label="Smaller text">A−</button><button data-sx="size" data-d="1" aria-label="Larger text">A+</button></div>`;
  }
  SX.read = function () {
    if (!loadPlan()) return planErr ? `<div class="panel">The reading texts could not be loaded. Connect to the internet once and try again.</div>` : `<div class="panel">Loading…</div>`;
    const L = R.lang, bl = books(L); if (!bl.find(x => x[0] === R.book)) { R.book = L === 'H' ? 'GEN' : 'JHN'; R.ch = 1; }
    const nch = bl.find(x => x[0] === R.book)[2]; R.ch = Math.max(1, Math.min(nch, R.ch));
    const d = get(bookPath(L, R.book)); if (L !== 'S') lex(L);
    if (L !== 'S' && opt.es) get(bookPath('S', R.book));
    const rg = R.range && R.range.b === R.book && R.range.L === L ? R.range : null;
    let text = '';
    if (failed(bookPath(L, R.book))) text = '<p class="error">This book could not be loaded. Check your internet connection and try again.</p>';
    else if (!d) text = '<p class="muted">Loading the text…</p>';
    else if (rg && !R.whole) {
      for (let c = rg.c1; c <= rg.c2; c++) {
        if (rg.c2 > rg.c1) text += `<h3 class="sx-ch">Chapter ${c}</h3>`;
        if (L === 'S' && c === rg.c1 && rg.v1 === 1 && (d.t || {})[c]) text += `<p class="sx-ptitle" lang="es-MX">${E(d.t[c])}</p>`;
        text += d.c[c - 1].filter(r => (c > rg.c1 || r[0] >= rg.v1) && (c < rg.c2 || r[0] <= rg.v2)).map(r => verseHtml(L, R.book, c, r)).join('');
      }
    } else text = (L === 'S' && (d.t || {})[R.ch] ? `<p class="sx-ptitle" lang="es-MX">${E(d.t[R.ch])}</p>` : '') + d.c[R.ch - 1].map(r => verseHtml(L, R.book, R.ch, r, rg ? ((R.ch > rg.c1 || (R.ch === rg.c1 && r[0] >= rg.v1)) && (R.ch < rg.c2 || (R.ch === rg.c2 && r[0] <= rg.v2))) : undefined)).join('');
    const wkKey = rg ? `read-${L}-${rg.week}` : '';
    return `<div class="hero"><div><div class="eyebrow">Read the original text with translation</div><h1>${rg && !R.whole ? E(rg.label) : `${E(bookName(L, R.book))} ${R.ch}`}</h1>
        <p class="muted">${L === 'S' ? 'Biblia en español (Versión Biblia Libre) · English: World English Bible. Tap 🔊 to hear a verse in Spanish.' : `${L === 'G' ? 'Greek New Testament (Nestle 1904)' : 'Hebrew Bible (Westminster Leningrad Codex)'} · English: World English Bible. Tap any word for its meaning and parsing.`}</p></div></div>
      <div class="panel sx-panel" style="--sx:${opt.size}">
        <div class="langs" role="group" aria-label="Text">${[['G', 'Greek New Testament'], ['H', 'Hebrew Bible'], ['S', 'Biblia en español']].map(([k, l]) => `<button class="${L === k ? 'active' : ''}" data-sx="lang" data-k="${k}">${l}</button>`).join('')}</div>
        ${rg ? `<div class="callout sx-wk"><b>Week ${rg.week} reading: ${E(rg.label)}</b><div class="actions">
            <button class="${data.done[wkKey] ? '' : 'primary'}" data-sx="wkdone" data-k="${wkKey}">${data.done[wkKey] ? '✓ Read (undo)' : '✓ Mark read'}</button>
            <button data-sx="whole">${R.whole ? 'Reading only' : 'Whole chapter'}</button><button data-sx="unrange">Close</button></div></div>` : ''}
        ${!rg || R.whole ? `<div class="sx-nav"><select class="select" data-sx="book" aria-label="Book">${bl.map(x => `<option value="${x[0]}" ${x[0] === R.book ? 'selected' : ''}>${E(x[1])}</option>`).join('')}</select>
          <select class="select" data-sx="ch" aria-label="Chapter">${Array.from({length: nch}, (_, i) => `<option value="${i + 1}" ${i + 1 === R.ch ? 'selected' : ''}>Chapter ${i + 1}</option>`).join('')}</select>
          <button data-sx="step" data-d="-1" aria-label="Previous chapter">‹</button><button data-sx="step" data-d="1" aria-label="Next chapter">›</button></div>` : ''}
        ${optsHtml()}
        <div class="sx-text">${text}</div>
        ${d && (!rg || R.whole) ? `<div class="actions"><button data-sx="step" data-d="-1">‹ Previous chapter</button><button data-sx="step" data-d="1">Next chapter ›</button></div>` : ''}
      </div>
      <div class="panel"><h3>This week's readings</h3><p class="muted">Each week has a Greek and a Hebrew passage that grows with your grammar, plus a Spanish Bible passage for reading and listening.</p><div class="actions">
        ${['G', 'H', 'S'].map(k => { const r = plan.read[k][data.week - 1]; return `<button data-sx="openwk" data-k="${k}">${{G: 'Greek', H: 'Hebrew', S: 'Spanish'}[k]}: ${E(r.label)}${data.done[`read-${k}-${data.week}`] ? ' ✓' : ''}</button>`; }).join('')}</div>
        <p class="footer">Offline: books you open are saved on this device. <button data-sx="saveall">Save all texts for offline use (about 11 MB)</button> <span id="sxSave"></span></p></div>
      <p class="footer sx-credit">Greek: Nestle 1904 (public domain). Hebrew: Westminster Leningrad Codex. Morphology and word glosses: <a href="https://github.com/Clear-Bible/macula-greek" target="_blank" rel="noopener">MACULA Greek</a> and <a href="https://github.com/Clear-Bible/macula-hebrew" target="_blank" rel="noopener">MACULA Hebrew</a> © Biblica, Inc., <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> (including Berean Interlinear glosses, public domain; OpenScriptures Hebrew Bible morphology and Cherith glosses, CC BY 4.0). English: World English Bible (public domain). Spanish: <a href="https://ebible.org/find/details.php?id=spavbl" target="_blank" rel="noopener">Versión Biblia Libre</a> © 2018-2020 Jonathan Gallagher y Shelly Barrios de Avila (contributors Gustavo Sanabria y Rebekah Põldaas), <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>; shown without its footnotes, and Romans 16:25-27 is paired with the English doxology. Hebrew verse numbers follow the Hebrew Bible; where English numbering differs it is shown in brackets.</p>
      ${detailHtml()}`;
  };

  // ---------- Study view: weekly reading + grammar in the original text ----------
  SX.studyExtras = function () {
    if (!loadPlan()) return planErr ? '' : `<div class="section"><h3>Reading & grammar in the original text</h3><p class="muted">Loading…</p></div>`;
    if (data.lang === 'S') { const n = data.week, rd = plan.read.S[n - 1], k = `read-S-${n}`;
      return `<div class="section"><h3>📖 Lectura bíblica semanal: ${E(rd.label)}</h3><p>Read a whole Bible passage in Spanish with the English beside it, and listen to each verse with a Mexican Spanish voice.</p>
        <div class="actions"><button class="primary" data-sx="openwk" data-k="S">Leer y escuchar</button>${data.done[k] ? '<span class="tag">✓ Read this week</span>' : ''}</div></div>`; }
    const L = data.lang, n = data.week, rd = plan.read[L][n - 1], g = plan.gram[L + n], wkKey = `read-${L}-${n}`;
    let out = `<div class="section"><h3>📖 Weekly reading: ${E(rd.label)}</h3><p>Read the whole passage in ${L === 'G' ? 'Greek' : 'Hebrew'} with word-by-word glosses and an English translation. Tap any word for its parsing.</p>
      <div class="actions"><button class="primary" data-sx="openwk" data-k="${L}">Read with translation</button>${data.done[wkKey] ? '<span class="tag">✓ Read this week</span>' : ''}</div></div>`;
    if (!g) return out;
    const Q = quizState(L, n);
    out += `<div class="section sx-gram"><h3>🔎 Grammar in the original text</h3><p>${E(g.focus)}</p><p class="muted">Highlighted words show this week's grammar in real verses. Tap a word for its meaning and parsing.</p><div class="sx-opts"><button class="${opt.es ? 'active' : ''}" data-sx="opt" data-k="es" aria-pressed="${!!opt.es}">Show Spanish too</button></div>
      ${g.ex.map((x, xi) => `<div class="sx-ex"><div class="eyebrow">${E(refLabel(L, x.r))}${x.l && x.l !== 'title' ? ` (English ${E(x.l)})` : ''}</div>
        <div class="sx-orig ${L === 'H' ? 'sx-heb' : 'sx-grk'}" dir="${L === 'H' ? 'rtl' : 'ltr'}" lang="${L === 'H' ? 'he' : 'grc'}">${x.w.map((w, wi) => `<span class="sx-w ${w[3] ? 'sx-hl' : ''}" role="button" tabindex="0" data-sx="exw" data-x="${xi}" data-i="${wi}"><b>${E(L === 'H' ? H(w[0]) : w[0])}</b>${opt.gloss ? `<i dir="ltr">${E(w[1] || '·')}</i>` : ''}</span>`).join(' ')}</div>
        <p class="sx-eng">${E(x.e)}</p>${opt.es && x.s ? `<p class="sx-es" lang="es-MX"><span class="sx-tag">ES</span> ${E(x.s)}</p>` : ''}${soundRow(L, 0, 0, true, xi)}</div>`).join('')}
      ${g.qz.length ? `<h3 style="margin-top:16px">Parse practice</h3>${g.qz.map((q, i) => { const a = Q.ans[i], done = Q.checked;
        const prompt = q.k === 'gloss' ? `What does <b class="${L === 'H' ? 'sx-heb' : 'sx-grk'}">${E(L === 'H' ? H(q.w) : q.w)}</b> mean in ${E(refLabel(L, q.r))}?`
          : L === 'H' && q.part ? `In <b class="sx-heb">${E(H(q.w))}</b> (${E(refLabel(L, q.r))}), what is <b class="sx-heb">${E(H(q.part))}</b>?` : `Parse <b class="${L === 'H' ? 'sx-heb' : 'sx-grk'}">${E(L === 'H' ? H(q.w) : q.w)}</b> (${E(refLabel(L, q.r))}).`;
        return `<div class="quizitem"><b>${i + 1}. ${prompt}</b>${q.o.map((o, k) => `<label class="choice ${done ? (o === q.a ? 'correct' : o === a ? 'wrong' : '') : ''}"><input type="radio" name="sxq${i}" data-sx="qa" data-i="${i}" data-v="${k}" ${a === o ? 'checked' : ''} ${done ? 'disabled' : ''}> ${E(o)}</label>`).join('')}</div>`; }).join('')}
        ${Q.checked ? `<p class="feedback">Score: ${Q.score} / ${g.qz.length}</p><div class="actions"><button data-sx="qreset">Try again</button></div>`
          : `<div class="actions"><button class="primary" data-sx="qcheck" ${Object.keys(Q.ans).length < g.qz.length ? 'disabled' : ''}>Check answers</button></div>`}` : ''}
    </div>`;
    return out + (R.sel && R.sel.kind === 'ex' ? detailHtml() : '');
  };
  const quizStates = {};
  function quizState(L, n) { return quizStates[L + n] || (quizStates[L + n] = {ans: {}, checked: false, score: 0}); }
  function refLabel(L, r) { const [b, cv] = r.split(' '); return `${bookName(L, b)} ${cv}`; }

  function openWeek(L) {
    const r = plan.read[L][data.week - 1];
    R.lang = L; R.book = r.b; R.ch = r.c1; R.range = Object.assign({L, week: data.week}, r); R.whole = false; R.sel = null;
    view = 'Read'; render(); scrollTo(0, 0);
  }
  SX.openWeek = openWeek;

  // ---------- events ----------
  async function saveAll(btn) {
    const all = ['bible/g/lex.json', 'bible/h/lex.json'].concat(plan.books.G.map(x => bookPath('G', x[0])), plan.books.H.map(x => bookPath('H', x[0])), plan.books.S.map(x => bookPath('S', x[0])));
    btn.disabled = true; let n = 0, bad = 0; const out = document.getElementById('sxSave');
    for (const p of all) { try { const r = await fetch(p); if (!r.ok) bad++; } catch (e) { bad++; } n++; if (out) out.textContent = `${n} / ${all.length}`; }
    if (out) out.textContent = bad ? `Saved ${n - bad} of ${all.length}. Try again for the rest when online.` : '✓ All texts saved for offline use.';
    btn.disabled = false;
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-sx]'); if (!t) { return; }
    const a = t.dataset.sx;
    if (a === 'say') { const k = t.dataset.l;
      if (t.dataset.x !== undefined) { const L = data.lang, x = plan.gram[L + data.week].ex[+t.dataset.x];
        say(k, [k === 'E' ? x.e : k === 'S' ? x.s : L === 'G' ? x.w.map(w => w[0]).join(' ') : x.w.map(w => w[0]).join(' ')]); return; }
      const L = R.lang, d = cache[bookPath(L, R.book)], c = +t.dataset.c, v = +t.dataset.v;
      const r = v === 0 ? (shownRows().find(p => p[1][0] === 0) || [])[1] : d && d.c[c - 1].find(x => x[0] === v);
      if (r) say(k, [rowText(L, k, R.book, c, r)]); return; }
    if (a === 'sayall') { const k = t.dataset.l; say(k, shownRows().map(([c, r]) => rowText(R.lang, k, R.book, c, r))); return; }
    if (a === 'stop') { if ('speechSynthesis' in window) speechSynthesis.cancel(); return; }
    if (a === 'sw') { R.sel = {kind: 'sw', w: t.dataset.w.replace(/^[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+|[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+$/g, ''), ref: `${bookName('S', R.book)} ${R.ch}`}; const y = scrollY; render(); scrollTo(0, y); return; }
    if (a === 'sayw') { const k = t.dataset.l, w = t.dataset.t;
      say(k, [k === 'H' ? w.replace(/[\u0591-\u05AF\u05BD\u05C4\u05C5]/g, '') : k === 'S' ? w.replace(/^[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+|[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+$/g, '') : w], !!t.dataset.slow); return; }
    if (a === 'gv') { opt.gv = t.dataset.v; saveOpt(); const y = scrollY; render(); scrollTo(0, y); return; }
    if (a === 'w') { R.sel = {kind: 'read', id: t.dataset.id}; render(); return; }
    if (a === 'exw') { const g = plan.gram[data.lang + data.week], x = g.ex[+t.dataset.x]; R.sel = {kind: 'ex', L: data.lang, w: x.w[+t.dataset.i], ref: refLabel(data.lang, x.r)}; const y = scrollY; render(); scrollTo(0, y); return; }
    if (a === 'close') { R.sel = null; const y = scrollY; render(); scrollTo(0, y); return; }
    if (a === 'lang') { R.lang = t.dataset.k; R.range = null; R.sel = null; R.book = R.lang === 'H' ? 'GEN' : 'JHN'; R.ch = 1; if ('speechSynthesis' in window) speechSynthesis.cancel(); render(); return; }
    if (a === 'opt') { opt[t.dataset.k] = !opt[t.dataset.k]; saveOpt(); const y = scrollY; render(); scrollTo(0, y); return; }
    if (a === 'size') { opt.size = Math.max(0.8, Math.min(1.8, Math.round((opt.size + 0.1 * +t.dataset.d) * 10) / 10)); saveOpt(); const y = scrollY; render(); scrollTo(0, y); return; }
    if (a === 'step') { const bl = books(R.lang), i = bl.findIndex(x => x[0] === R.book), d = +t.dataset.d; let c = R.ch + d, bi = i;
      if (c < 1) { bi = Math.max(0, i - 1); c = bi === i ? 1 : bl[bi][2]; } else if (c > bl[i][2]) { bi = Math.min(bl.length - 1, i + 1); c = bi === i ? bl[i][2] : 1; }
      R.book = bl[bi][0]; R.ch = c; R.sel = null; if (R.range && R.range.b !== R.book) R.range = null; render(); scrollTo(0, 0); return; }
    if (a === 'openwk') { openWeek(t.dataset.k); return; }
    if (a === 'wkdone') { const k = t.dataset.k; if (data.done[k]) delete data.done[k]; else data.done[k] = true; save(); render(); return; }
    if (a === 'whole') { R.whole = !R.whole; R.ch = R.range.c1; render(); return; }
    if (a === 'unrange') { R.range = null; render(); return; }
    if (a === 'saveall') { saveAll(t); return; }
    if (a === 'qcheck' || a === 'qreset') {
      const L = data.lang, n = data.week, g = plan.gram[L + n], Q = quizState(L, n);
      if (a === 'qreset') { quizStates[L + n] = {ans: {}, checked: false, score: 0}; }
      else { Q.checked = true; Q.score = g.qz.filter((q, i) => Q.ans[i] === q.a).length; data.quizzes[`text-${L}-${n}`] = {score: Q.score, total: g.qz.length, date: new Date().toISOString()}; save(); }
      const y = scrollY; render(); scrollTo(0, y); return;
    }
  });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.sx-w')) { e.preventDefault(); e.target.click(); } if (e.key === 'Escape' && R.sel) { R.sel = null; render(); } });
  document.addEventListener('change', e => {
    const t = e.target; if (!t.dataset || !t.dataset.sx) return;
    if (t.dataset.sx === 'book') { R.book = t.value; R.ch = 1; R.sel = null; render(); scrollTo(0, 0); }
    else if (t.dataset.sx === 'ch') { R.ch = +t.value; R.sel = null; render(); scrollTo(0, 0); }
    else if (t.dataset.sx === 'qa') { const g = plan.gram[data.lang + data.week]; const Q = quizState(data.lang, data.week); Q.ans[+t.dataset.i] = g.qz[+t.dataset.i].o[+t.dataset.v]; const y = scrollY; render(); scrollTo(0, y); }
  });
  loadPlan();

  // ---------- styles ----------
  const css = `.sx-panel{font-size:calc(1rem*var(--sx,1))}
  .sx-nav{display:grid;grid-template-columns:1.6fr 1fr auto auto;gap:6px;margin:10px 0}
  .sx-opts{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 14px}.sx-opts button{min-height:38px;padding:6px 11px;font-size:.85rem}
  .sx-verse{padding:10px 0;border-bottom:1px solid var(--line)}.sx-verse:last-child{border:0}.sx-dim{opacity:.45}
  .sx-orig{line-height:1.5}.sx-orig sup{font-size:.7rem;color:var(--muted);font-family:system-ui;margin:0 4px;vertical-align:top}
  .sx-grk{font-family:"Gentium Plus","Gentium Book Plus","SBL Greek","Noto Serif","Times New Roman",serif}
  .sx-heb{font-family:"SBL Hebrew","Ezra SIL","Noto Serif Hebrew","Taamey Frank CLM","Times New Roman",serif}
  .sx-w{display:inline-flex;flex-direction:column;align-items:center;margin:2px 2px 6px;padding:2px 3px;border-radius:7px;cursor:pointer;vertical-align:top}
  .sx-w:hover,.sx-w:focus-visible{background:var(--light);outline:none}
  .sx-w b{font-weight:500;font-size:1.32em}.sx-heb .sx-w b{font-size:1.55em}
  .sx-w i,.sx-w em{font-style:normal;font-size:.72em;color:var(--muted);font-family:system-ui;max-width:9.5em;text-align:center;line-height:1.2}
  .sx-w em{color:var(--gold)}
  .sx-hl{background:#f6e7c8;box-shadow:inset 0 -2px 0 var(--gold)}
  .sx-eng{color:var(--ink);opacity:.86;font-size:.95em;margin-top:4px}.sx-elab{color:var(--muted)}
  .sx-ch{margin:16px 0 4px}.sx-ex{padding:10px 0;border-bottom:1px solid var(--line)}
  .sx-sheet{position:fixed;left:0;right:0;bottom:0;z-index:50;display:flex;justify-content:center;padding:0 10px 10px;pointer-events:none}
  .sx-sheet-in{pointer-events:auto;width:100%;max-width:640px;max-height:60vh;overflow:auto;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:16px;padding:14px 16px;box-shadow:0 -6px 30px #0003}
  .sx-sheet-h{display:flex;justify-content:space-between;align-items:center}.sx-sheet-h button{min-height:36px;padding:4px 10px}
  .sx-dw{font-size:2rem;margin:4px 0}
  .sx-part{display:grid;grid-template-columns:minmax(70px,auto) 1fr;gap:10px;align-items:start;padding:7px 0;border-top:1px solid var(--line)}.sx-part .sx-heb{font-size:1.5rem;text-align:right}
  .sx-credit{line-height:1.5}
  .sx-es{color:var(--ink);opacity:.86;font-size:.95em;margin-top:4px}.sx-tag{display:inline-block;font:600 .62rem system-ui;letter-spacing:.04em;color:var(--gold);border:1px solid var(--gold);border-radius:5px;padding:0 4px;vertical-align:2px}
  .sx-spa{font-family:Georgia,"Noto Serif","Times New Roman",serif;font-size:1.15em;line-height:1.6;margin:0}.sx-spa sup{font-size:.62rem;color:var(--muted);font-family:system-ui;margin-right:4px}
  .sx-sound{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.sx-sound button{min-height:34px;padding:3px 10px;font-size:.8rem;border-radius:999px}
  .sx-w em{display:block;font-style:normal;font-size:.68rem;color:var(--gold);font-family:system-ui;letter-spacing:.01em;margin-top:1px}
  .sx-sw{cursor:pointer;border-radius:4px}.sx-sw:hover,.sx-sw:focus{background:rgba(197,139,42,.18);outline:none}
  .sx-say-w{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0}.sx-say-w button{min-height:40px}.sx-pron{font:700 1.15rem system-ui;letter-spacing:.02em;color:var(--gold)}
  .sx-gv{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:8px}.sx-gv button{min-height:34px;font-size:.8rem;padding:3px 10px;border-radius:999px}.sx-gv button.active{outline:2px solid var(--gold)}
  .sx-ptitle{font-style:italic;color:var(--muted);margin:6px 0 2px}
  @media(max-width:760px){.sx-nav{grid-template-columns:1fr 1fr auto auto}.sx-w b{font-size:1.25em}.sx-heb .sx-w b{font-size:1.45em}}
  @media(prefers-color-scheme:dark){.sx-hl{background:#5a4a2a}.sx-w:hover{background:#344d44}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();
