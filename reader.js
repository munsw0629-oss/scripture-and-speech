/* Scripture & Speech — Scripture reader and "grammar in the original text".
   Greek New Testament: Nestle 1904 (public domain), morphology and word glosses from MACULA Greek
   (© Biblica, CC BY 4.0; Berean Interlinear glosses, public domain).
   Hebrew Bible: Westminster Leningrad Codex, morphology and glosses from MACULA Hebrew (© Biblica, CC BY 4.0,
   including OpenScriptures Hebrew Bible morphology and Cherith glosses, CC BY 4.0).
   English: World English Bible (public domain).
   Text files live in bible/ and are downloaded one book at a time, then kept for offline use. */
'use strict';
(function () {
  const SX = window.SX = {};
  const OPTKEY = 'sns-reader-options';
  const R = {lang: 'G', book: 'JHN', ch: 1, range: null, sel: null, whole: false};
  let opt = {gloss: true, eng: true, tr: false, acc: false, size: 1};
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

  // ---------- word rendering ----------
  // Greek word: [surface, gloss, lemmaId, morphId]; Hebrew word: [[[text, gloss, lemmaId, morphId], ...], after, translit]
  function wordHtml(L, w, id) {
    if (L === 'G') {
      return `<span class="sx-w" role="button" tabindex="0" data-sx="w" data-id="${id}"><b>${E(w[0])}</b>${opt.gloss ? `<i>${E(w[1] || '·')}</i>` : ''}</span>`;
    }
    const surf = w[0].map(m => m[0]).join('') + (w[1] === '־' ? '־' : w[1] === '׃' ? '׃' : '');
    const gl = w[0].map(m => m[1]).filter(Boolean).join(' ');
    return `<span class="sx-w" role="button" tabindex="0" data-sx="w" data-id="${id}"><b>${E(H(surf))}</b>${opt.tr ? `<em dir="ltr">${E(w[2])}</em>` : ''}${opt.gloss ? `<i dir="ltr">${E(gl || '·')}</i>` : ''}</span>`;
  }
  function verseHtml(L, b, c, row, inRange) {
    const [v, ws, eng, lab] = row;
    const label = lab && lab !== 'title' ? ` <small class="sx-elab">(English ${E(lab)})</small>` : lab === 'title' ? ' <small class="sx-elab">(title)</small>' : '';
    return `<div class="sx-verse ${inRange === false ? 'sx-dim' : ''}" id="sx-${c}-${v}">
      <div class="sx-orig ${L === 'H' ? 'sx-heb' : 'sx-grk'}" dir="${L === 'H' ? 'rtl' : 'ltr'}" lang="${L === 'H' ? 'he' : 'grc'}"><sup dir="ltr">${v}</sup>${ws.map((w, i) => wordHtml(L, w, `${b}|${c}|${v}|${i}`)).join(' ')}</div>
      ${opt.eng ? `<p class="sx-eng">${eng ? E(eng) : '<span class="muted">—</span>'}${label}</p>` : ''}</div>`;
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
      if (L === 'G') body = `<div class="sx-dw sx-grk" lang="grc">${E(w[0])}</div><p><b>Meaning here:</b> ${E(w[1] || '—')}</p><p><b>Parsing:</b> ${E(w[2])}</p>`;
      else { const parts = w[4].split('|'), pr = w[2].split(' + ');
        body = `<div class="sx-dw sx-heb" dir="rtl" lang="he">${E(H(w[0]))}</div><p class="muted">${E(w[7] || '')}</p><p><b>Meaning here:</b> ${E(w[1] || '—')}</p>
          ${parts.map((p, k) => `<div class="sx-part"><span class="sx-heb" dir="rtl" lang="he">${E(H(p))}</span><span>${E(pr[k] || '')}</span></div>`).join('')}`; }
      return sheet(ref, body);
    }
    const f = findWord(R.sel.id), lx = lex(R.lang);
    if (!f || !lx) return '';
    if (f.L === 'G') {
      const w = f.w;
      body = `<div class="sx-dw sx-grk" lang="grc">${E(w[0])}</div>
        <p><b>Dictionary form:</b> <span class="sx-grk" lang="grc">${E(lx.lemma[w[2]])}</span> — ${E(lx.gloss[w[2]] || '')}</p>
        <p><b>Meaning here:</b> ${E(w[1] || '—')}</p><p><b>Parsing:</b> ${E(lx.parse[w[3]])}</p>`;
    } else {
      const w = f.w, surf = w[0].map(m => m[0]).join('');
      body = `<div class="sx-dw sx-heb" dir="rtl" lang="he">${E(H(surf))}</div><p class="muted">${E(w[2])}</p>
        ${w[0].map(m => `<div class="sx-part"><span class="sx-heb" dir="rtl" lang="he">${E(H(m[0]))}</span><span><b>${E(m[1] || '—')}</b><br><small>${E(lx.parse[m[3]])} · from <span class="sx-heb" lang="he">${E(H(lx.lemma[m[2]]))}</span> (${E(lx.gloss[m[2]] || '')})</small></span></div>`).join('')}`;
    }
    return sheet(f.ref, body);
  }
  const sheet = (ref, body) => `<div class="sx-sheet" role="dialog" aria-label="Word details"><div class="sx-sheet-in"><div class="sx-sheet-h"><span class="eyebrow">${E(ref)}</span><button data-sx="close" aria-label="Close">✕</button></div>${body}</div></div>`;

  // ---------- Read view ----------
  function optsHtml() {
    const t = (k, l) => `<button class="${opt[k] ? 'active' : ''}" data-sx="opt" data-k="${k}" aria-pressed="${!!opt[k]}">${l}</button>`;
    return `<div class="sx-opts">${t('gloss', 'Word glosses')}${t('eng', 'English')}${R.lang === 'H' ? t('tr', 'Transliteration') + t('acc', 'Accent marks') : ''}
      <button data-sx="size" data-d="-1" aria-label="Smaller text">A−</button><button data-sx="size" data-d="1" aria-label="Larger text">A+</button></div>`;
  }
  SX.read = function () {
    if (!loadPlan()) return planErr ? `<div class="panel">The reading texts could not be loaded. Connect to the internet once and try again.</div>` : `<div class="panel">Loading…</div>`;
    const L = R.lang, bl = books(L); if (!bl.find(x => x[0] === R.book)) { R.book = L === 'G' ? 'JHN' : 'GEN'; R.ch = 1; }
    const nch = bl.find(x => x[0] === R.book)[2]; R.ch = Math.max(1, Math.min(nch, R.ch));
    const d = get(bookPath(L, R.book)); lex(L);
    const rg = R.range && R.range.b === R.book && R.range.L === L ? R.range : null;
    let text = '';
    if (failed(bookPath(L, R.book))) text = '<p class="error">This book could not be loaded. Check your internet connection and try again.</p>';
    else if (!d) text = '<p class="muted">Loading the text…</p>';
    else if (rg && !R.whole) {
      for (let c = rg.c1; c <= rg.c2; c++) {
        if (rg.c2 > rg.c1) text += `<h3 class="sx-ch">Chapter ${c}</h3>`;
        text += d.c[c - 1].filter(r => (c > rg.c1 || r[0] >= rg.v1) && (c < rg.c2 || r[0] <= rg.v2)).map(r => verseHtml(L, R.book, c, r)).join('');
      }
    } else text = d.c[R.ch - 1].map(r => verseHtml(L, R.book, R.ch, r, rg ? ((R.ch > rg.c1 || (R.ch === rg.c1 && r[0] >= rg.v1)) && (R.ch < rg.c2 || (R.ch === rg.c2 && r[0] <= rg.v2))) : undefined)).join('');
    const wkKey = rg ? `read-${L}-${rg.week}` : '';
    return `<div class="hero"><div><div class="eyebrow">Read the original text with translation</div><h1>${rg && !R.whole ? E(rg.label) : `${E(bookName(L, R.book))} ${R.ch}`}</h1>
        <p class="muted">${L === 'G' ? 'Greek New Testament (Nestle 1904)' : 'Hebrew Bible (Westminster Leningrad Codex)'} · English: World English Bible. Tap any word for its meaning and parsing.</p></div></div>
      <div class="panel sx-panel" style="--sx:${opt.size}">
        <div class="langs" role="group" aria-label="Text">${[['G', 'Greek New Testament'], ['H', 'Hebrew Bible']].map(([k, l]) => `<button class="${L === k ? 'active' : ''}" data-sx="lang" data-k="${k}">${l}</button>`).join('')}</div>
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
      <div class="panel"><h3>This week's readings</h3><p class="muted">Each week has a Greek and a Hebrew passage that grows with your grammar.</p><div class="actions">
        ${['G', 'H'].map(k => { const r = plan.read[k][data.week - 1]; return `<button data-sx="openwk" data-k="${k}">${k === 'G' ? 'Greek' : 'Hebrew'}: ${E(r.label)}${data.done[`read-${k}-${data.week}`] ? ' ✓' : ''}</button>`; }).join('')}</div>
        <p class="footer">Offline: books you open are saved on this device. <button data-sx="saveall">Save all texts for offline use (about 8 MB)</button> <span id="sxSave"></span></p></div>
      <p class="footer sx-credit">Greek: Nestle 1904 (public domain). Hebrew: Westminster Leningrad Codex. Morphology and word glosses: <a href="https://github.com/Clear-Bible/macula-greek" target="_blank" rel="noopener">MACULA Greek</a> and <a href="https://github.com/Clear-Bible/macula-hebrew" target="_blank" rel="noopener">MACULA Hebrew</a> © Biblica, Inc., <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> (including Berean Interlinear glosses, public domain; OpenScriptures Hebrew Bible morphology and Cherith glosses, CC BY 4.0). English: World English Bible (public domain). Hebrew verse numbers follow the Hebrew Bible; where English numbering differs it is shown in brackets.</p>
      ${detailHtml()}`;
  };

  // ---------- Study view: weekly reading + grammar in the original text ----------
  SX.studyExtras = function () {
    if (data.lang === 'S') return '';
    if (!loadPlan()) return planErr ? '' : `<div class="section"><h3>Reading & grammar in the original text</h3><p class="muted">Loading…</p></div>`;
    const L = data.lang, n = data.week, rd = plan.read[L][n - 1], g = plan.gram[L + n], wkKey = `read-${L}-${n}`;
    let out = `<div class="section"><h3>📖 Weekly reading: ${E(rd.label)}</h3><p>Read the whole passage in ${L === 'G' ? 'Greek' : 'Hebrew'} with word-by-word glosses and an English translation. Tap any word for its parsing.</p>
      <div class="actions"><button class="primary" data-sx="openwk" data-k="${L}">Read with translation</button>${data.done[wkKey] ? '<span class="tag">✓ Read this week</span>' : ''}</div></div>`;
    if (!g) return out;
    const Q = quizState(L, n);
    out += `<div class="section sx-gram"><h3>🔎 Grammar in the original text</h3><p>${E(g.focus)}</p><p class="muted">Highlighted words show this week's grammar in real verses. Tap a word for its meaning and parsing.</p>
      ${g.ex.map((x, xi) => `<div class="sx-ex"><div class="eyebrow">${E(refLabel(L, x.r))}${x.l && x.l !== 'title' ? ` (English ${E(x.l)})` : ''}</div>
        <div class="sx-orig ${L === 'H' ? 'sx-heb' : 'sx-grk'}" dir="${L === 'H' ? 'rtl' : 'ltr'}" lang="${L === 'H' ? 'he' : 'grc'}">${x.w.map((w, wi) => `<span class="sx-w ${w[3] ? 'sx-hl' : ''}" role="button" tabindex="0" data-sx="exw" data-x="${xi}" data-i="${wi}"><b>${E(L === 'H' ? H(w[0]) : w[0])}</b>${opt.gloss ? `<i dir="ltr">${E(w[1] || '·')}</i>` : ''}</span>`).join(' ')}</div>
        <p class="sx-eng">${E(x.e)}</p></div>`).join('')}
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
    const all = ['bible/g/lex.json', 'bible/h/lex.json'].concat(plan.books.G.map(x => bookPath('G', x[0])), plan.books.H.map(x => bookPath('H', x[0])));
    btn.disabled = true; let n = 0, bad = 0; const out = document.getElementById('sxSave');
    for (const p of all) { try { const r = await fetch(p); if (!r.ok) bad++; } catch (e) { bad++; } n++; if (out) out.textContent = `${n} / ${all.length}`; }
    if (out) out.textContent = bad ? `Saved ${n - bad} of ${all.length}. Try again for the rest when online.` : '✓ All texts saved for offline use.';
    btn.disabled = false;
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-sx]'); if (!t) { return; }
    const a = t.dataset.sx;
    if (a === 'w') { R.sel = {kind: 'read', id: t.dataset.id}; render(); return; }
    if (a === 'exw') { const g = plan.gram[data.lang + data.week], x = g.ex[+t.dataset.x]; R.sel = {kind: 'ex', L: data.lang, w: x.w[+t.dataset.i], ref: refLabel(data.lang, x.r)}; const y = scrollY; render(); scrollTo(0, y); return; }
    if (a === 'close') { R.sel = null; const y = scrollY; render(); scrollTo(0, y); return; }
    if (a === 'lang') { R.lang = t.dataset.k; R.range = null; R.sel = null; R.book = R.lang === 'G' ? 'JHN' : 'GEN'; R.ch = 1; render(); return; }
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
  @media(max-width:760px){.sx-nav{grid-template-columns:1fr 1fr auto auto}.sx-w b{font-size:1.25em}.sx-heb .sx-w b{font-size:1.45em}}
  @media(prefers-color-scheme:dark){.sx-hl{background:#5a4a2a}.sx-w:hover{background:#344d44}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();
