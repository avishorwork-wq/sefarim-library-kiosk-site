/* Voice typing for the kiosk keyboard: English and Hebrew, biased to the kiosk's own words.
   No libraries, no network. Additive: if the page has no speech recognition it does nothing. */
(() => {
  'use strict';

  const REC = window.SpeechRecognition || window.webkitSpeechRecognition;
  /* A launcher that adds a microphone later exposes LibraryVoice.listen(lang) and calls
     KioskVoice.insert(text) with what it heard. The key then uses that instead. */
  const BRIDGE = !!(window.LibraryVoice && typeof window.LibraryVoice.listen === 'function');
  const WORDS = window.KIOSK_WORDS || { en: [], he: [] };

  /* ---------- the kiosk's own words: phonetic keys ---------- */
  const HEB_FINALS = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  const HEB_CLASS = {
    'א': '', 'ה': '', 'ע': '', 'י': 'Y', 'ו': 'B', 'ב': 'B', 'פ': 'B',
    'כ': 'K', 'ק': 'K', 'ח': 'K', 'ט': 'T', 'ת': 'T', 'ס': 'S', 'ש': 'S',
    'צ': 'S', 'ז': 'S', 'ג': 'G', 'ד': 'D', 'ל': 'L', 'מ': 'M', 'נ': 'N', 'ר': 'R'
  };
  const LAT_CLASS = {
    b: 'B', p: 'B', f: 'B', v: 'B', k: 'K', g: 'K', q: 'K', c: 'K',
    t: 'T', d: 'T', s: 'S', z: 'S', h: 'H', l: 'L', m: 'M', n: 'N',
    r: 'R', j: 'J', w: 'W', y: 'Y'
  };
  const STOP = new Set(('a an the and or but of in on at to for from by with is are was were be been ' +
    'this that these those it its as my me you your we our they their he she his her i not no ' +
    'book books find show search get want need please what which who where when how about ' +
    'all any some more most other into over under than then there here up down out off').split(' '));

  function heKey(word) {
    let w = String(word || '').replace(/[\u0591-\u05C7]/g, '')
      .replace(/["'\u05F3\u05F4\u2018\u2019\u201B`]/g, '');
    let out = '';
    for (const ch of w) {
      const f = HEB_FINALS[ch] || ch;
      const cls = HEB_CLASS[f];
      if (cls !== undefined) out += cls;
    }
    return out;
  }

  function latKey(word) {
    let w = String(word || '').toLowerCase().replace(/[^a-z]/g, '');
    if (!w) return '';
    w = w.replace(/ph/g, 'f').replace(/tz|ts/g, 's').replace(/ch|kh/g, 'h')
      .replace(/sh/g, 's').replace(/th/g, 't').replace(/ck|qu/g, 'k')
      .replace(/x/g, 'ks');
    let out = '';
    for (const ch of w) {
      if ('aeiou'.includes(ch)) continue;
      const cls = LAT_CLASS[ch];
      if (cls) out += cls;
    }
    return out.replace(/(.)\1+/g, '$1');
  }

  function keyOf(word, lang) {
    return lang === 'he' ? heKey(word) : latKey(word);
  }

  function normWord(word) {
    return String(word || '').replace(/["'\u05F3\u05F4\u2018\u2019\u201B`]/g, '').toLowerCase().trim();
  }

  function distance(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    let prev = new Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }

  /* the kiosk's own words, indexed by first letter and length so a correction stays fast */
  const vocab = { en: null, he: null };
  function buildVocab(lang) {
    if (vocab[lang]) return vocab[lang];
    const exact = new Set();
    const index = new Map();
    for (const raw of (WORDS[lang] || [])) {
      if (typeof raw !== 'string') continue;
      const w = normWord(raw);
      if (w.length < 3 || !/^[a-z\u0590-\u05FF]+$/.test(w)) continue;
      exact.add(w);
      const k = keyOf(w, lang);
      if (k.length < 2) continue;
      const slot = w[0] + '|' + w.length;
      const bucket = index.get(slot) || [];
      bucket.push({ w, k });
      index.set(slot, bucket);
    }
    vocab[lang] = { exact, index };
    return vocab[lang];
  }

  /* One letter off and the same sound, same first letter: only then is a word "the one they meant". */
  function oneOff(candidate, lang) {
    const v = buildVocab(lang);
    const c = normWord(candidate);
    if (c.length < 4) return null;
    const ck = keyOf(c, lang);
    if (!ck) return null;
    let best = null;
    for (const len of [c.length, c.length - 1, c.length + 1]) {
      const bucket = v.index.get(c[0] + '|' + len);
      if (!bucket) continue;
      for (const entry of bucket) {
        if (keyOf(entry.w, lang) !== ck) continue;
        if (distance(c, entry.w) !== 1) continue;
        if (!best || entry.w.length < best.length) best = entry.w;
      }
    }
    return best;
  }

  /* Correct only what is clearly a mangled kiosk word: tokens that join into one exact word
     ("ram bam" -> "rambam"), and single words one letter off with the same sound. */
  function fix(text, lang) {
    lang = lang === 'he' ? 'he' : 'en';
    const v = buildVocab(lang);
    const tokens = String(text || '').trim().split(/\s+/).filter(Boolean);
    const out = [];
    let i = 0;
    while (i < tokens.length) {
      let done = false;
      for (let len = 3; len >= 2 && !done; len--) {
        if (i + len > tokens.length) continue;
        const joined = tokens.slice(i, i + len).map(normWord).join('');
        if (joined.length < (lang === 'he' ? 4 : 5)) continue;
        if (v.exact.has(joined)) { out.push(joined); i += len; done = true; }
      }
      if (done) continue;
      const plain = normWord(tokens[i]);
      if (v.exact.has(plain) || STOP.has(plain)) { out.push(tokens[i]); i++; continue; }
      out.push(oneOff(plain, lang) || tokens[i]);
      i++;
    }
    return out.join(' ');
  }

  window.KioskVoice = window.KioskVoice || {};
  window.KioskVoice.fix = fix;
  window.KioskVoice.available = !!(REC || BRIDGE);
  window.KioskVoice.bridge = BRIDGE;
  window.KioskVoice.start = () => startListening();
  window.KioskVoice.insert = text => {
    const field = currentField();
    if (!field || !text) return;
    put(field, fix(text, currentLang()));
    if (field.id === 'query') submitSearch();
    done();
  };
  window.KioskVoice.done = () => done();

  if (typeof document === 'undefined' || (!REC && !BRIDGE)) return;

  /* ---------- the keyboard bar ---------- */
  let kbd = null, bar = null, mic = null, note = null;
  let target = null, listening = false, rec = null, lang = 'en', baseText = '', baseAt = 0;

  const COPY = {
    en: {
      label: 'Voice typing', listening: 'Listening…', unsupported: 'Voice typing is not available in this app.',
      blocked: 'The microphone is blocked in this app.', failed: 'Voice typing did not start.',
      heard: 'Heard nothing. Try again.'
    },
    he: {
      label: 'הקלדה בקול', listening: 'מקשיב…', unsupported: 'הקלדה בקול אינה זמינה באפליקציה הזאת.',
      blocked: 'המיקרופון חסום באפליקציה הזאת.', failed: 'הקלדה בקול לא התחילה.',
      heard: 'לא שמעתי כלום. נסו שוב.'
    }
  };

  function currentLang() {
    const fromKbd = kbd && kbd.dataset.keyboardLanguage;
    if (fromKbd === 'he' || fromKbd === 'en') return fromKbd;
    const ui = window.KioskUI && window.KioskUI.getLanguage && window.KioskUI.getLanguage();
    return ui === 'he' ? 'he' : (document.documentElement.lang === 'he' ? 'he' : 'en');
  }

  function currentField() {
    if (target && document.contains(target)) return target;
    const a = document.activeElement;
    if (a && a.matches && a.matches('input[inputmode="none"],textarea[inputmode="none"]')) return a;
    return document.getElementById('query');
  }

  function put(field, text) {
    if (!field || !text) return;
    const isQuery = field.id === 'query';
    let start, end;
    if (isQuery) {
      field.value = text;
      start = end = text.length;
    } else {
      start = field.selectionStart == null ? field.value.length : field.selectionStart;
      end = field.selectionEnd == null ? start : field.selectionEnd;
      field.value = field.value.slice(0, start) + text + field.value.slice(end);
      start = end = start + text.length;
    }
    field.selectionStart = start;
    field.selectionEnd = end;
    field.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function showNote(text) {
    if (!note) {
      note = document.createElement('div');
      note.className = 'voice-note';
      note.setAttribute('role', 'status');
      note.style.cssText = 'margin:6px 0 2px;padding:8px 12px;border-radius:12px;font-size:13.5px;' +
        'line-height:1.35;background:rgba(22,32,43,.08);color:#16202b;';
      if (kbd) kbd.insertBefore(note, kbd.querySelector('#kbd-rows'));
    }
    note.textContent = text;
    note.hidden = false;
    clearTimeout(showNote.timer);
    showNote.timer = setTimeout(() => { if (note) note.hidden = true; }, 6000);
  }

  function setMic(on) {
    if (!mic) return;
    mic.classList.toggle('listening', !!on);
    mic.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  function done() {
    listening = false;
    setMic(false);
    if (note) note.hidden = true;
  }

  function stop() {
    listening = false;
    setMic(false);
    try { rec && rec.stop(); } catch (e) {}
  }

  function startListening() {
    const copy = COPY[currentLang()];
    if (!REC && !BRIDGE) { showNote(copy.unsupported); return; }
    if (listening) { stop(); return; }
    if (BRIDGE) {
      lang = currentLang();
      if (mic) mic.setAttribute('aria-label', COPY[lang].label);
      listening = true; setMic(true); showNote(COPY[lang].listening);
      try { window.LibraryVoice.listen(lang === 'he' ? 'he-IL' : 'en-US'); }
      catch (e) { done(); showNote(COPY[lang].failed); }
      return;
    }
    const field = currentField();
    if (!field) { showNote(copy.failed); return; }
    target = field;
    lang = currentLang();
    if (mic) mic.setAttribute('aria-label', COPY[lang].label);
    baseText = field.id === 'query' ? '' : String(field.value || '').slice(0, field.selectionStart == null ? field.value.length : field.selectionStart);
    baseAt = baseText.length;
    try {
      rec = new REC();
      rec.lang = lang === 'he' ? 'he-IL' : 'en-US';
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      let finalText = '';
      rec.onstart = () => { listening = true; setMic(true); showNote(COPY[lang].listening); };
      rec.onresult = ev => {
        let interim = '', final = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const r = ev.results[i];
          if (r.isFinal) final += r[0].transcript; else interim += r[0].transcript;
        }
        if (final) {
          finalText = (finalText + ' ' + final).trim();
          const text = fix(finalText, lang);
          put(field, (baseText ? baseText + ' ' : '') + text);
          if (field.id === 'query') submitSearch();
        } else if (interim) {
          put(field, (baseText ? baseText + ' ' : '') + interim.trim());
        }
      };
      rec.onerror = ev => {
        listening = false; setMic(false);
        const code = ev && ev.error;
        if (code === 'not-allowed' || code === 'service-not-allowed') showNote(COPY[lang].blocked);
        else if (code === 'no-speech') showNote(COPY[lang].heard);
        else showNote(COPY[lang].failed);
      };
      rec.onend = () => {
        listening = false; setMic(false);
        if (!finalText) put(field, baseText);
        else if (note) note.hidden = true;
      };
      rec.start();
    } catch (e) {
      listening = false; setMic(false);
      showNote(COPY[lang].failed);
    }
  }

  function submitSearch() {
    const form = document.getElementById('search');
    if (form) form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  }

  function mount() {
    kbd = document.getElementById('kbd');
    if (!kbd) return false;
    bar = kbd.querySelector('.kbd-bar');
    if (!bar) return false;
    if (bar.querySelector('#kbd-mic')) return true;
    /* Nothing to offer on this surface: leave the kiosk's keyboard exactly as it was. */
    if (!REC && !BRIDGE) return true;
    mic = document.createElement('button');
    mic.type = 'button';
    mic.id = 'kbd-mic';
    mic.className = 'mic';
    mic.setAttribute('aria-label', COPY.en.label);
    mic.setAttribute('aria-pressed', 'false');
    mic.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;width:40px;height:34px;' +
      'padding:0;border-radius:12px;';
    mic.innerHTML = '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" focusable="false">' +
      '<path d="M12 3.2a3.1 3.1 0 0 1 3.1 3.1v5.1a3.1 3.1 0 0 1-6.2 0V6.3A3.1 3.1 0 0 1 12 3.2Z" fill="none" stroke="currentColor" stroke-width="1.7"/>' +
      '<path d="M6.3 11.2a5.7 5.7 0 0 0 11.4 0M12 16.9v3.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
      '</svg>';
    mic.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); startListening(); });
    bar.insertBefore(mic, bar.firstChild);
    const style = document.createElement('style');
    style.textContent =
      '#kbd .kbd-bar .mic{color:#16202b;background:rgba(255,255,255,.55);border:1px solid rgba(22,32,43,.12);' +
      'box-shadow:none;transition:background .18s linear,color .18s linear,transform .2s cubic-bezier(.16,1,.3,1)}' +
      '#kbd .kbd-bar .mic.listening{background:#2793d3;color:#fff;border-color:#2793d3;transform:scale(1.06)}' +
      '#kbd .kbd-bar .mic.listening svg{animation:voicePulse 1.1s ease-in-out infinite}' +
      '@keyframes voicePulse{0%,100%{opacity:1}50%{opacity:.55}}' +
      '#kbd .voice-note[hidden]{display:none}';
    document.head.appendChild(style);
    const label = () => { if (mic) mic.setAttribute('aria-label', COPY[currentLang()].label); };
    label();
    addEventListener('kiosk-language', label);
    const langButton = document.getElementById('kbd-lang');
    if (langButton) langButton.addEventListener('click', () => setTimeout(label, 0));
    document.addEventListener('focusin', e => {
      const f = e.target && e.target.closest && e.target.closest('input[inputmode="none"],textarea[inputmode="none"]');
      if (f) target = f;
    }, true);
    return true;
  }

  if (!mount()) {
    let tries = 0;
    const timer = setInterval(() => {
      if (mount() || ++tries > 60) clearInterval(timer);
    }, 250);
    document.addEventListener('DOMContentLoaded', () => { mount(); });
  }
})();
