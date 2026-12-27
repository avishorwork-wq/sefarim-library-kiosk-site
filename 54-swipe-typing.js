/* Swipe (glide) typing for the kiosk keyboard. No libraries, no network. */
(() => {
  const kbd = document.getElementById('kbd'), rows = document.getElementById('kbd-rows');
  if (!kbd || !rows) return;
  const LETTER = /^[a-z\u05d0-\u05ea]$/;
  const N = 26, ACCEPT = 0.92, MIN_LEN = 1.15, END_W = 0.30;
  const COMMON = {
    en: ('the and for with from this that book books commentary commentaries talmud gemara torah chumash mishnah rambam rashi shabbat shabbos '
      + 'holiday holidays prayer prayers law laws ethics history stories story holocaust courage rabbi rabbis jewish judaism chasidut hasidut '
      + 'mussar kabbalah halacha halakha responsa sermon sermons bible tanakh prophets writings women marriage divorce family purity kosher '
      + 'kashrut faith god israel jerusalem temple priests sacrifice siddur psalms proverbs ethics avot pirkei education children youth '
      + 'leadership business money damages courts witnesses testimony vows oaths nazir tithes terumot maasrot shemittah eruv shabbat '
      + 'chanukah purim pesach passover sukkot shavuot rosh hashanah yom kippur fasts mourning comfort redemption messiah prayerbook').split(/\s+/),
    he: 'שלום תורה גמרא חומש משנה הלכה מוסר חסידות קבלה תפילה שבת חג מועד פסח סוכות פורים חנוכה שבועות אבלות נישואין גירושין כשרות עם ישראל ירושלים בית המקדש קרבנות ספר ספרים פירוש ביאור חידושים דרשות שו תשובות הרב רבי ילדים חינוך סיפור סיפורים היסטוריה מוסר השכל אמונה ביטחון תשובה צדקה חסד משפט דינים עדים שבועות נדרים מעשרות שמיטה עירוב'.split(/\s+/)
  };
  const isHe = () => kbd.dataset.keyboardLanguage === 'he';
  let centers = new Map(), pitch = 40, lex = { en: null, he: null }, building = { en: false, he: false };

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function measure() {
    const cs = new Map(), ws = [];
    for (const b of rows.querySelectorAll('button.key')) {
      const t = (b.textContent || '').trim(), r = b.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      ws.push(r.width);
      if (t.length === 1 && LETTER.test(t)) cs.set(t, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
    }
    if (!cs.size) return false;
    ws.sort((a, b) => a - b);
    centers = cs; pitch = ws[Math.floor(ws.length / 2)] || 40;
    lex = { en: null, he: null };
    return true;
  }
  function resample(pts, n) {
    const out = [], segs = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) { const d = dist(pts[i - 1], pts[i]); segs.push(d); total += d; }
    if (total <= 0) return null;
    const step = total / (n - 1);
    out.push({ x: pts[0].x, y: pts[0].y });
    let seg = 0, acc = 0;
    for (let k = 1; k < n - 1; k++) {
      const target = step * k;
      while (seg < segs.length && acc + segs[seg] < target) { acc += segs[seg]; seg++; }
      if (seg >= segs.length) { out.push({ ...pts[pts.length - 1] }); continue; }
      const t = segs[seg] ? (target - acc) / segs[seg] : 0;
      out.push({ x: pts[seg].x + (pts[seg + 1].x - pts[seg].x) * t, y: pts[seg].y + (pts[seg + 1].y - pts[seg].y) * t });
    }
    out.push({ ...pts[pts.length - 1] });
    return { pts: out, len: total };
  }
  function wordShape(word) {
    const pts = [];
    for (const ch of word) {
      const c = centers.get(ch);
      if (!c) return null;
      const last = pts[pts.length - 1];
      if (last && Math.abs(last.x - c.x) < 0.5 && Math.abs(last.y - c.y) < 0.5) continue;
      pts.push(c);
    }
    if (pts.length < 2) return null;
    const r = resample(pts, N);
    return r ? { word, pts: r.pts, len: r.len } : null;
  }
  function addWords(set, text, lang) {
    if (!text) return;
    for (const raw of String(text).split(/[^a-z\u05d0-\u05ea]+/i)) {
      const w = raw.toLowerCase();
      if (w.length < 2 || w.length > 18) continue;
      if (lang === 'he' && !/^[\u05d0-\u05ea]+$/.test(w)) continue;
      if (lang === 'en' && !/^[a-z]+$/.test(w)) continue;
      set.add(w);
    }
  }
  async function harvest(lang) {
    const set = new Set();
    for (const w of COMMON[lang]) set.add(w);
    if (lang === 'he' && window.KioskHebrewSubjectData) {
      for (const v of Object.values(window.KioskHebrewSubjectData)) { addWords(set, v[0][0], 'he'); addWords(set, v[0][1], 'he'); }
    }
    try {
      const fn = window.__kiosk?.autocomplete;
      if (fn) {
        const prefixes = lang === 'he' ? [...'אבגדהוזחטיכלמנסעפצקרשת'] : [...'abcdefghijklmnopqrstuvwxyz'];
        const library = lang === 'he' ? 'עברית (303)' : 'ENGLISH (301)';
        for (const p of prefixes) {
          let r; try { r = await fn(p, library); } catch { continue; }
          const list = Array.isArray(r) ? r : (r?.suggestions || []);
          for (const s of list) addWords(set, typeof s === 'string' ? s : s?.title, lang);
        }
      }
    } catch { /* lexicon stays on the built-in list */ }
    const shapes = [];
    for (const w of set) { const s = wordShape(w); if (s) shapes.push(s); }
    return shapes;
  }
  async function ensureLexicon() {
    const lang = isHe() ? 'he' : 'en';
    if (lex[lang] || building[lang]) return lex[lang];
    building[lang] = true;
    try { lex[lang] = await harvest(lang); } finally { building[lang] = false; }
    return lex[lang];
  }
  function decode(path) {
    const lang = isHe() ? 'he' : 'en';
    const words = lex[lang];
    if (!words || !words.length) return null;
    const u = resample(path, N);
    if (!u) return null;
    const uLen = u.len / pitch;
    let best = null;
    for (const w of words) {
      const lenP = w.len / pitch, ratio = Math.abs(lenP - uLen) / Math.max(lenP, uLen, 0.001);
      if (ratio > 0.55) continue;
      let sum = 0;
      for (let i = 0; i < N; i++) sum += Math.hypot(u.pts[i].x - w.pts[i].x, u.pts[i].y - w.pts[i].y);
      let score = sum / (N * pitch) + 0.45 * ratio;
      score += END_W * (Math.hypot(u.pts[0].x - w.pts[0].x, u.pts[0].y - w.pts[0].y) + Math.hypot(u.pts[N - 1].x - w.pts[N - 1].x, u.pts[N - 1].y - w.pts[N - 1].y)) / (2 * pitch);
      if (!best || score < best.score) best = { word: w.word, score };
    }
    return best && best.score <= ACCEPT ? best : null;
  }
  function field() {
    const a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && a.getAttribute('inputmode') === 'none') return a;
    const q = document.getElementById('query');
    return q && document.activeElement === q ? q : null;
  }
  let drag = null;
  const path = [];
  kbd.addEventListener('pointerdown', e => {
    const b = e.target.closest?.('button.key');
    const t = (b?.textContent || '').trim();
    if (!b || t.length !== 1 || !LETTER.test(t)) { drag = null; return; }
    const f = field();
    if (!f) { drag = null; return; }
    measure();
    ensureLexicon();
    drag = { field: f, value: f.value, start: f.selectionStart, end: f.selectionEnd, keys: new Set([t]) };
    path.length = 0; path.push({ x: e.clientX, y: e.clientY });
  }, true);
  kbd.addEventListener('pointermove', e => {
    if (!drag) return;
    const p = { x: e.clientX, y: e.clientY }, last = path[path.length - 1];
    if (last && dist(last, p) < 2) return;
    path.push(p);
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('button.key');
    const t = (el?.textContent || '').trim();
    if (t.length === 1 && LETTER.test(t)) drag.keys.add(t);
  }, true);
  const finish = () => {
    if (!drag) return;
    const d = drag; drag = null;
    if (path.length < 3 || d.keys.size < 3) return;
    let len = 0;
    for (let i = 1; i < path.length; i++) len += dist(path[i - 1], path[i]);
    if (len < MIN_LEN * pitch) return;
    const hit = decode(path);
    if (!hit) return;
    const f = d.field, s = Math.min(d.start ?? f.value.length, f.value.length), en = Math.min(d.end ?? f.value.length, f.value.length);
    f.value = d.value.slice(0, s) + hit.word + ' ' + d.value.slice(en);
    const caret = s + hit.word.length + 1;
    f.selectionStart = f.selectionEnd = caret;
    f.dispatchEvent(new Event('input', { bubbles: true }));
  };
  kbd.addEventListener('pointerup', finish, true);
  kbd.addEventListener('pointercancel', () => { drag = null; }, true);
  new MutationObserver(measure).observe(rows, { childList: true });
  addEventListener('resize', measure);
  measure();
  window.KioskSwipe = { decode: p => decode(p), lexicon: () => lex[isHe() ? 'he' : 'en'], measure, centers: () => centers };
})();
