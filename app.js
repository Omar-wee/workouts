/*
  app.js — the screens. Reads site.json and workouts/*.json,
  then uses engine.js to walk through a workout.
  You never need to edit this file to add a workout.
*/
{
  const E = window.WorkoutEngine;
  const $ = (sel) => document.querySelector(sel);
  const app = $('#app');

  // ---------- words on screen ----------
  const S = {
    ar: {
      switchTo: 'English', workouts: 'التمارين', exercises: 'تمارين', sets: 'مجموعات',
      chooseLevel: 'اختار المستوى', start: 'ابدأ التمرين', warmupToggle: 'ابدأ بالإحماء',
      warmup: 'الإحماء', warmupDone: 'خلصت الإحماء، يلا نبدأ', rest: 'راحة',
      restSets: 'راحة بين المجموعات', restEx: 'راحة بين التمارين', noRestEx: 'من غير راحة بين التمارين',
      next: 'التالي', prev: 'السابق', finish: 'إنهاء', skipRest: 'تخطي الراحة', add30: '+٣٠ ثانية',
      set: 'المجموعة', of: 'من', exercise: 'تمرين', upNext: 'بعده', lastOne: 'ده آخر تمرين',
      setDone: (a, b) => `خلصت المجموعة ${a} من ${b}`,
      perSide: 'لكل جانب', seconds: 'ثانية', reps: 'مرات',
      openYT: 'افتح الفيديو على يوتيوب', done: 'أحسنت، خلصت التمرين!', stopped: 'وقفت التمرين',
      time: 'الوقت', setsDone: 'المجموعات اللي خلصت', level: 'المستوى',
      resume: 'رجوع للتمرين', again: 'ابدأ من جديد', home: 'كل التمارين', cooldown: 'الإطالة',
      mic: 'الأوامر الصوتية', micOn: 'الميكروفون شغال: قول «التالي» أو «اللي بعده»', micOff: 'شغّل الصوت',
      go: 'ابدأ العدّ', micHold: 'الميكروفون شغال: قول «ابدأ» أو «يلا» عشان العدّ يبدأ', holdWait: 'العدّ بيبدأ لما تقول «ابدأ» أو «يلا» أو تدوس ابدأ العدّ',
      micNo: 'المتصفح ده مش بيدعم الأوامر الصوتية. استخدم الأزرار.', micDenied: 'الميكروفون مقفول. اسمح بيه من إعدادات المتصفح، أو استخدم الأزرار.',
      iphone: 'على الآيفون الأوامر الصوتية ممكن ما تشتغلش كويس، الأزرار دايمًا شغالة.',
      heard: 'سمعت', min: 'دقيقة', restLabel: (s) => s >= 60 && s % 60 === 0 ? `${s / 60} ${s === 60 ? 'دقيقة' : 'دقائق'}` : `${s} ثانية`,
      source: 'التمرين من', coach: 'رسالة الكوتش', preview: 'دي معاينة: الفيديو والميكروفون بيشتغلوا لما الموقع يتنشر على GitHub Pages. هنا تقدر تجرب الخطوات والمؤقت.',
      videoHere: 'الفيديو بيظهر هنا على الموقع', loadErr: 'فيه مشكلة في ملف التمرين', empty: 'مفيش تمارين لسه.'
    },
    en: {
      switchTo: 'العربية', workouts: 'Workouts', exercises: 'exercises', sets: 'sets',
      chooseLevel: 'Choose your level', start: 'Start workout', warmupToggle: 'Start with the warm-up',
      warmup: 'Warm-up', warmupDone: 'Warm-up done, let’s go', rest: 'Rest',
      restSets: 'Rest between sets', restEx: 'Rest between exercises', noRestEx: 'No rest between exercises',
      next: 'Next', prev: 'Back', finish: 'Finish', skipRest: 'Skip rest', add30: '+30 sec',
      set: 'Set', of: 'of', exercise: 'Exercise', upNext: 'Up next', lastOne: 'This is the last exercise',
      setDone: (a, b) => `Set ${a} of ${b} done`,
      perSide: 'each side', seconds: 'sec', reps: 'reps',
      openYT: 'Open the video on YouTube', done: 'Well done, workout finished!', stopped: 'Workout stopped',
      time: 'Time', setsDone: 'Sets done', level: 'Level',
      resume: 'Back to the workout', again: 'Start again', home: 'All workouts', cooldown: 'Stretch',
      mic: 'Voice commands', micOn: 'Listening: say “next” or “one after it”', micOff: 'Turn on voice',
      go: 'Start count', micHold: 'Listening: say “start” or “let’s go” to start the count', holdWait: 'The count starts when you say “start” or “let’s go”, or tap Start count',
      micNo: 'This browser doesn’t support voice commands. Use the buttons.', micDenied: 'The microphone is blocked. Allow it in your browser settings, or use the buttons.',
      iphone: 'On iPhone, voice commands may not work well. The buttons always work.',
      heard: 'Heard', min: 'min', restLabel: (s) => s >= 60 && s % 60 === 0 ? `${s / 60} min` : `${s} sec`,
      source: 'Workout by', coach: 'Coach’s note', preview: 'This is a preview: videos and the microphone work once the site is on GitHub Pages. Here you can try the steps and the timer.',
      videoHere: 'The video plays here on the site', loadErr: 'There is a problem in a workout file', empty: 'No workouts yet.'
    }
  };

  const store = {
    get(k, d) { try { const v = localStorage.getItem('wk.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('wk.' + k, JSON.stringify(v)); } catch { /* private mode */ } }
  };

  const state = {
    lang: 'ar', site: null, workouts: [], errors: [],
    session: null, startedAt: 0, endAt: 0, lastBeep: -1, timer: null, waiting: false
  };
  const T = () => S[state.lang];
  const tr = (v) => E.tr(v, state.lang);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- data ----------
  async function loadJSON(path) {
    if (window.EMBEDDED) {
      if (!(path in window.EMBEDDED)) throw new Error(path + ': not found');
      return JSON.parse(JSON.stringify(window.EMBEDDED[path]));
    }
    const r = await fetch(path, { cache: 'no-cache' });
    if (!r.ok) throw new Error(path + ': ' + r.status);
    const text = await r.text();
    try { return JSON.parse(text); } catch (e) { throw new Error(path + ': ' + e.message); }
  }

  async function load() {
    try { state.site = await loadJSON('site.json'); } catch { state.site = {}; }
    state.lang = store.get('lang', state.site.defaultLanguage || 'ar');
    let ids = [];
    try { ids = (await loadJSON('workouts/index.json')).workouts || []; }
    catch (e) { state.errors.push(String(e.message)); }
    const results = await Promise.all(ids.map(id => loadJSON('workouts/' + id + '.json').then(w => {
      const errs = E.validate(w);
      if (errs.length) throw new Error('workouts/' + id + '.json: ' + errs.join(' '));
      return w;
    }).catch(e => { state.errors.push(String(e.message)); return null; })));
    state.workouts = results.filter(Boolean);
    applyLang();
    route();
    countOpened();
  }

  // ---------- language ----------
  function applyLang() {
    const html = document.documentElement;
    html.lang = state.lang;
    html.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    $('#lang').textContent = T().switchTo;
    const name = tr(state.site && state.site.name) || T().workouts;
    $('#brand').textContent = name;
    document.title = name;
  }
  function toggleLang() {
    state.lang = state.lang === 'ar' ? 'en' : 'ar';
    store.set('lang', state.lang);
    applyLang();
    if (mic.on) { micStop(true); micStart(); }
    if (state.session) renderStep(); else route();
  }
  $('#lang').addEventListener('click', toggleLang);

  // ---------- routing (#day-one opens a workout) ----------
  function current() { return decodeURIComponent(location.hash.replace(/^#/, '')); }
  function route() {
    const id = current();
    const w = state.workouts.find(x => x.id === id);
    if (state.session && (!w || w !== state.session.workout)) endSession();
    if (state.session) return renderStep();
    document.body.classList.remove('playing');
    if (w) renderIntro(w); else renderHome();
    window.scrollTo(0, 0);
  }
  addEventListener('hashchange', route);

  // ---------- visit numbers (Google Analytics) ----------
  // Google's tag at the top of index.html counts each visit to the site by itself.
  // This adds the workouts: opened, started, each set done, finished or left early, and the minutes.
  // A new workout is counted by itself, with nothing to add here.
  // Never send anything about who the viewer is, or anything they say to the microphone.
  // If Google is blocked, nothing is sent and the site works the same.
  function track(name, data) {
    try { if (window.gtag) window.gtag('event', name, Object.assign({}, data, { site_language: state.lang })); } catch { /* must never stop the site */ }
  }
  const en = (v) => E.tr(v, 'en');
  const opened = { last: '' };
  function countOpened() {
    const w = state.workouts.find(x => x.id === current());
    const id = w ? w.id : '';
    if (id === opened.last) return;
    opened.last = id;
    // From here on, Google files the viewer's time under this workout (or under the first page again).
    const page = w
      ? { page_title: `${en(w.title)} (${id})`, page_location: location.origin + location.pathname + encodeURIComponent(id) }
      : { page_title: document.title, page_location: location.origin + location.pathname };
    try { if (window.gtag) window.gtag('set', page); } catch { /* same */ }
    if (w) track('page_view', Object.assign({ workout: page.page_title }, page));
  }
  addEventListener('hashchange', countOpened);

  // One workout from start to end. Time with the page hidden is left out.
  const run = { on: false };
  function runMinutes() {
    const ms = run.ms + (run.since ? Date.now() - run.since : 0);
    return Math.round(ms / 6000) / 10;
  }
  function runData(extra) {
    const s = state.session, w = s.workout, l = w.levels[s.level];
    return Object.assign({ workout: `${en(w.title)} (${w.id})`, workout_level: `${en(l.name)} (${l.sets} sets)`, sets_done: s.setsDone(), minutes: runMinutes() }, extra);
  }
  function runStart() {
    Object.assign(run, { on: true, ms: 0, since: document.hidden ? 0 : Date.now(), sets: 0, left: false });
    track('workout_start', runData());
  }
  // Called on every step: a set done, or the whole workout done.
  function runStep() {
    if (!run.on) return;
    const s = state.session, n = s.setsDone();
    if (n > run.sets) { run.sets = n; track('set_done', runData({ reached: `Set ${n} done` })); }
    if (s.isDone && !s.endedEarly) { track('workout_finish', runData({ reached: 'Finished' })); run.on = false; }
  }
  // Left before the end: another page, the page closed, or "finish" pressed early and not resumed.
  function runLeave() {
    if (!run.on || run.left || !state.session) return;
    const s = state.session, at = s.endedEarly ? s.steps[s.resumeAt] : s.step, w = s.workout;
    const where = at.type === 'warmup' ? 'Warm-up'
      : at.type === 'rest' ? `Set ${at.set}, rest`
      : `Set ${at.set}, exercise ${at.ex + 1}: ${en(w.exercises[at.ex].name)}`;
    run.left = true;
    track('workout_leave', runData({ reached: where }));
  }
  document.addEventListener('visibilitychange', () => {
    if (!run.on) return;
    if (document.hidden) {
      if (state.session && state.session.endedEarly) runLeave();
      if (run.since) { run.ms += Date.now() - run.since; run.since = 0; }
    } else run.since = Date.now();
  });
  addEventListener('pagehide', runLeave);

  // ---------- small pieces ----------
  // The video: silent, looping, nothing on top, and nothing to press.
  // A clear layer over it catches every tap, so YouTube never shows its buttons.
  function videoBox(video, opts) {
    opts = opts || {};
    if (!video) return '';
    const v = typeof video === 'string' ? { url: video } : video;
    const id = E.youtubeId(v.url);
    const inner = (window.PREVIEW || !id)
      ? `<div class="ph"><span>${esc(T().videoHere)}</span></div>`
      : `<iframe src="${esc(E.embedUrl(v))}" title="${esc(opts.title || '')}" tabindex="-1" allow="autoplay; encrypted-media" loading="eager"></iframe>`;
    return `<div class="video ${opts.small ? 'small' : 'big'}">${inner}<div class="shield" aria-hidden="true"></div></div>`;
  }

  // Size the video as big as its box allows while keeping YouTube's 16:9 shape,
  // so nothing in the video is ever cut off, wherever the person stands.
  function fitVideo(box) {
    const f = box.querySelector('iframe,.ph'); if (!f) return;
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    const W = Math.min(w, h * 16 / 9), H = W * 9 / 16;
    f.style.cssText = `right:auto;bottom:auto;left:${((w - W) / 2).toFixed(1)}px;top:${((h - H) / 2).toFixed(1)}px;width:${W.toFixed(1)}px;height:${H.toFixed(1)}px`;
  }
  const ro = window.ResizeObserver ? new ResizeObserver(es => es.forEach(e => fitVideo(e.target))) : null;
  function fitAll() {
    if (ro) ro.disconnect();
    app.querySelectorAll('.video').forEach(b => { fitVideo(b); if (ro) ro.observe(b); });
  }
  addEventListener('resize', () => app.querySelectorAll('.video').forEach(fitVideo));

  // Ask each looping video for captions off and 720p. YouTube only takes these
  // once the clip is playing, so ask a few times. It may still pick another quality.
  function ytSend(f, func, args) {
    try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args: args || [] }), '*'); } catch (e) {}
  }
  function ytTune(f) {
    ytSend(f, 'unloadModule', ['captions']);
    ytSend(f, 'unloadModule', ['cc']);
    ytSend(f, 'setPlaybackQuality', ['hd720']);
  }
  document.addEventListener('load', e => {
    const f = e.target;
    if (!f || f.tagName !== 'IFRAME' || !/youtube(-nocookie)?\.com\/embed\//.test(f.src)) return;
    try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'w' }), '*'); } catch (err) {}
    [500, 1500, 3000, 6000].forEach(ms => setTimeout(() => ytTune(f), ms));
  }, true);

  function amount(ex) {
    if (ex.seconds) return `<b class="num">${ex.seconds}</b><small>${esc(T().seconds)}${ex.perSide ? ' · ' + esc(T().perSide) : ''}</small>`;
    return `<b class="num">×${ex.reps}</b><small>${esc(T().reps)}${ex.perSide ? ' · ' + esc(T().perSide) : ''}</small>`;
  }
  function restText(w) {
    const t = T(), parts = [];
    if (w.restBetweenSets !== 0) parts.push(`${t.restSets}: ${t.restLabel(w.restBetweenSets != null ? w.restBetweenSets : 120)}`);
    parts.push(w.restBetweenExercises ? `${t.restEx}: ${t.restLabel(w.restBetweenExercises)}` : t.noRestEx);
    return parts;
  }
  const previewNote = () => window.PREVIEW ? `<p class="note">${esc(T().preview)}</p>` : '';

  // ---------- home ----------
  function renderHome() {
    const t = T();
    const cards = state.workouts.map(w => `
      <a class="card" href="#${encodeURIComponent(w.id)}">
        <h2>${esc(tr(w.title))}</h2>
        <p>${w.exercises.length} ${esc(t.exercises)} · ${w.levels.map(l => l.sets).join(' / ')} ${esc(t.sets)}</p>
        <p class="muted">${esc(w.exercises.map(e => tr(e.name)).join(state.lang === 'ar' ? '، ' : ', '))}</p>
      </a>`).join('');
    app.innerHTML = `
      <section class="home">
      ${previewNote()}
      <section class="hero"><h1>${esc(tr(state.site.name) || t.workouts)}</h1><p>${esc(tr(state.site.tagline))}</p></section>
      ${state.errors.map(e => `<p class="err">${esc(t.loadErr)}: ${esc(e)}</p>`).join('')}
      <div class="cards">${cards || `<p>${esc(t.empty)}</p>`}</div>
      </section>`;
  }

  // ---------- workout intro ----------
  function renderIntro(w) {
    const t = T();
    let lvl = Math.min(store.get('level.' + w.id, 0), w.levels.length - 1);
    const warm = store.get('warmup', true);
    app.innerHTML = `
      ${previewNote()}
      <section class="intro">
        <a class="back" href="#">${esc(t.home)}</a>
        <h1>${esc(tr(w.title))}</h1>
        <p class="coach">${w.coachNote ? `<b>${esc(t.coach)}:</b> ${esc(tr(w.coachNote))}` : esc(restText(w).join(' · '))}</p>
        <h3>${esc(t.chooseLevel)}</h3>
        <div class="levels" role="radiogroup">
          ${w.levels.map((l, i) => `<button type="button" role="radio" class="lvl" data-i="${i}" aria-checked="${i === lvl}"><b>${esc(tr(l.name))}</b><span>${l.sets} ${esc(t.sets)}</span></button>`).join('')}
        </div>
        ${w.warmup ? `<label class="check"><input type="checkbox" id="warm" ${warm ? 'checked' : ''}> ${esc(t.warmupToggle)}</label>` : ''}
        ${micSupported ? `<label class="check"><input type="checkbox" id="usemic" ${store.get('mic', false) ? 'checked' : ''}> ${esc(t.mic)}${isIOS ? ` <small class="muted">(${esc(t.iphone)})</small>` : ''}</label>` : ''}
        ${w.source ? `<p class="muted small src">${esc(t.source)} <a href="${esc(w.source.url || '#')}" target="_blank" rel="noopener">${esc(tr(w.source.name || w.source))}</a></p>` : ''}
        <div class="side">
          <ol class="list">${w.exercises.map(e => `<li><span>${esc(tr(e.name))}</span><b>${e.seconds ? e.seconds + ' ' + esc(t.seconds) : '×' + e.reps}</b></li>`).join('')}</ol>
          <button class="primary big" id="go" type="button">${esc(t.start)}</button>
        </div>
      </section>`;
    app.querySelectorAll('.lvl').forEach(b => b.addEventListener('click', () => {
      lvl = +b.dataset.i; store.set('level.' + w.id, lvl);
      app.querySelectorAll('.lvl').forEach(x => x.setAttribute('aria-checked', x === b));
    }));
    $('#go').addEventListener('click', () => {
      const useWarm = !!(w.warmup && $('#warm') && $('#warm').checked);
      if ($('#warm')) store.set('warmup', $('#warm').checked);
      const useMic = !!($('#usemic') && $('#usemic').checked);
      store.set('mic', useMic);
      startSession(w, lvl, useWarm, useMic);
    });
  }

  // ---------- running a workout ----------
  function startSession(w, lvl, warmup, useMic) {
    unlockAudio();
    keepAwake();
    state.session = new E.Session(w, lvl, { warmup });
    state.startedAt = Date.now();
    if (useMic) micStart();
    runStart();
    enterStep();
  }
  function endSession() {
    runLeave();
    run.on = false;
    state.session = null;
    clearInterval(state.timer); state.timer = null;
    micStop(true);
    releaseWake();
  }
  function go(fn) {
    if (!state.session) return;
    state.session[fn]();
    enterStep();
  }
  function enterStep() {
    const st = state.session.step;
    const w = state.session.workout;
    clearInterval(state.timer); state.timer = null;
    state.lastBeep = -1;
    let secs = 0;
    // A timed move (like a plank hold) waits: the count starts on "start" / "يلا" or the Start count button.
    state.waiting = st.type === 'exercise' && !!w.exercises[st.ex].seconds;
    if (st.type === 'rest') secs = st.seconds;
    if (secs) { state.endAt = Date.now() + secs * 1000; state.timer = setInterval(tick, 200); }
    if (st.type === 'done') { state.doneAt = Date.now(); releaseWake(); if (!state.session.endedEarly) beep(880, 0.5); }
    renderStep();
    window.scrollTo(0, 0);
    runStep();
  }

  function startHold() {
    const s = state.session;
    if (!s || !state.waiting) return false;
    const st = s.step, secs = s.workout.exercises[st.ex].seconds;
    state.waiting = false;
    state.lastBeep = -1;
    state.endAt = Date.now() + secs * 1000;
    clearInterval(state.timer); state.timer = setInterval(tick, 200);
    beep(880, 0.15);
    // Change only the buttons and lines, so the video keeps playing.
    const g = $('#hold'); if (g) g.hidden = true;
    const n = $('#next'); if (n) { n.classList.remove('secondary'); n.classList.add('primary', 'big'); }
    const h = $('#holdwait'); if (h) h.hidden = true;
    refreshMic();
    return true;
  }

  function tick() {
    const left = (state.endAt - Date.now()) / 1000;
    const el = $('#clock');
    if (el) el.textContent = E.fmtTime(left);
    const ring = $('#ring');
    if (ring) ring.style.strokeDashoffset = String(ringLen * (1 - Math.max(0, left) / ringTotal()));
    const whole = Math.ceil(left);
    if (whole <= 3 && whole >= 1 && whole !== state.lastBeep) { state.lastBeep = whole; beep(660, 0.12); }
    if (left <= 0) { beep(990, 0.35); vibrate(); go('next'); }
  }
  const ringLen = 2 * Math.PI * 54;
  function ringTotal() {
    const st = state.session.step;
    return Math.max(1, st._total || st.seconds || state.session.workout.exercises[st.ex].seconds || 1);
  }

  function header(st) {
    const s = state.session, t = T(), w = s.workout;
    const exNo = st.type === 'exercise' ? `${t.exercise} ${st.ex + 1} ${t.of} ${w.exercises.length}` : '';
    const setNo = st.set ? `${t.set} ${st.set} ${t.of} ${st.sets}` : '';
    const exShort = st.type === 'exercise' ? `${t.exercise} ${st.ex + 1}/${w.exercises.length}` : '';
    const setShort = st.set ? `${t.set} ${st.set}/${st.sets}` : '';
    return `
      <div class="top">
        <button class="ghost" id="quit" type="button">${esc(t.finish)}</button>
        <span class="where"><span class="long">${esc([setNo, exNo].filter(Boolean).join(' · '))}</span><span class="short" dir="auto">${esc([setShort, exShort].filter(Boolean).join(' · '))}</span></span>
        <span class="tools">${micButton()}<button class="ghost" id="lang2" type="button">${esc(t.switchTo)}</button></span>
      </div>
      <div class="progress"><i style="width:${(s.progress() * 100).toFixed(1)}%"></i></div>
      ${previewNote()}`;
  }
  function micButton() {
    if (!micSupported) return '';
    return `<button class="ghost mic ${mic.on ? 'on' : ''}" id="mic" type="button" aria-pressed="${mic.on}" title="${esc(T().mic)}">
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V22h2v-3.1A7 7 0 0 0 19 12h-2Z"/></svg>
      <span>${esc(T().mic)}</span></button>`;
  }
  function micText() {
    return (mic.msg || (state.waiting ? T().micHold : T().micOn)) + (mic.heard ? ` · ${T().heard}: «${mic.heard}»` : '');
  }
  function micLine() {
    return `<p class="micline" id="micline" ${mic.on || mic.msg ? '' : 'hidden'}>${esc(micText())}</p>`;
  }
  // Update only the mic button and its line, so the video keeps playing.
  function refreshMic() {
    const b = $('#mic');
    if (b) { b.classList.toggle('on', mic.on); b.setAttribute('aria-pressed', mic.on); }
    const ml = $('#micline');
    if (ml) { ml.hidden = !(mic.on || mic.msg); ml.textContent = micText(); }
  }

  function renderStep() {
    const s = state.session; if (!s) return;
    const st = s.step, w = s.workout, t = T();
    let body = '';

    if (st.type === 'warmup') {
      body = `
        <section class="play">
          ${header(st)}
          <h2 class="steptitle">${esc(t.warmup)}: ${esc(tr(w.warmup.title))}</h2>
          ${videoBox(w.warmup.video, { title: tr(w.warmup.title) })}
          <div class="controls"><button class="primary big" id="next" type="button">${esc(t.warmupDone)}</button></div>
          ${micLine()}
        </section>`;
    }

    if (st.type === 'exercise') {
      const ex = w.exercises[st.ex];
      const nx = s.upNext();
      const timed = !!ex.seconds;
      body = `
        <section class="play wide">
          ${header(st)}
          <div class="stage">
          ${videoBox(ex.video, { title: tr(ex.name), ex })}
          <div class="panel">
          <div class="count">
            <div class="amount">${timed ? `<b class="num" id="clock">${E.fmtTime(ex.seconds)}</b><small>${esc(t.seconds)}</small>` : amount(ex)}</div>
            <div><h2>${esc(tr(ex.name))}</h2>${ex.tip ? `<p class="tip">${esc(tr(ex.tip))}</p>` : ''}</div>
          </div>
          ${timed ? `<p class="tip holdwait" id="holdwait" ${state.waiting ? '' : 'hidden'}>${esc(t.holdWait)}</p>` : ''}
          <p class="upnext">${nx ? `${esc(t.upNext)}: <b>${esc(tr(w.exercises[nx.ex].name))}</b>` : esc(t.lastOne)}</p>
          <div class="controls">
            <button class="secondary" id="prev" type="button" ${s.i === 0 || !s.steps.slice(0, s.i).some(x => x.type === 'exercise') ? 'disabled' : ''}>${esc(t.prev)}</button>
            ${timed ? `<button class="primary big" id="hold" type="button" ${state.waiting ? '' : 'hidden'}>${esc(t.go)}</button>` : ''}
            <button class="${timed && state.waiting ? 'secondary' : 'primary big'}" id="next" type="button">${esc(t.next)}</button>
          </div>
          ${micLine()}
          </div>
          </div>
        </section>`;
    }

    if (st.type === 'rest') {
      const nx = s.upNext();
      const left = Math.max(0, (state.endAt - Date.now()) / 1000);
      const total = st._total || st.seconds;
      body = `
        <section class="play rest">
          ${header(st)}
          <div class="stage">
          <div class="restpanel">
          <p class="restlabel">${esc(st.kind === 'sets' ? t.setDone(st.set, st.sets) : t.restEx)}</p>
          <div class="timer">
            <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" class="track"/><circle id="ring" cx="60" cy="60" r="54" class="ring" style="stroke-dasharray:${ringLen};stroke-dashoffset:${ringLen * (1 - left / total)}"/></svg>
            <div><span class="restword">${esc(t.rest)}</span><b id="clock">${E.fmtTime(left)}</b></div>
          </div>
          <div class="controls">
            <button class="secondary" id="add" type="button">${esc(t.add30)}</button>
            <button class="primary big" id="next" type="button">${esc(t.skipRest)}</button>
          </div>
          ${micLine()}
          </div>
          ${nx ? `<div class="nextbox"><p class="upnext">${esc(t.upNext)}: <b>${esc(tr(w.exercises[nx.ex].name))}</b> · ${esc(t.set)} ${nx.set}</p>${videoBox(w.exercises[nx.ex].video, { small: true, title: tr(w.exercises[nx.ex].name), ex: w.exercises[nx.ex] })}</div>` : ''}
          </div>
        </section>`;
    }

    if (st.type === 'done') {
      const mins = E.fmtTime(((state.doneAt || Date.now()) - state.startedAt) / 1000);
      body = `
        <section class="play done">
          ${previewNote()}
          <h1>${esc(s.endedEarly ? t.stopped : t.done)}</h1>
          <div class="stats">
            <div><span>${esc(t.time)}</span><b>${mins}</b></div>
            <div><span>${esc(t.setsDone)}</span><b>${s.setsDone()} / ${s.sets}</b></div>
            <div><span>${esc(t.level)}</span><b>${esc(tr(w.levels[s.level].name))}</b></div>
          </div>
          <div class="controls">
            ${s.endedEarly ? `<button class="primary big" id="resume" type="button">${esc(t.resume)}</button>` : ''}
            <a class="secondary btn" href="#">${esc(t.home)}</a>
            <button class="secondary" id="again" type="button">${esc(t.again)}</button>
          </div>
          ${w.cooldown ? `<h2 class="steptitle">${esc(t.cooldown)}: ${esc(tr(w.cooldown.title))}</h2>${videoBox(w.cooldown.video, { title: tr(w.cooldown.title) })}` : ''}
        </section>`;
    }

    document.body.classList.toggle('playing', st.type !== 'done');
    app.innerHTML = body;
    bind('#lang2', toggleLang);
    bind('#next', () => go('next'));
    bind('#hold', startHold);
    bind('#prev', () => go('prev'));
    bind('#quit', () => go('finish'));
    bind('#resume', () => { go('resume'); keepAwake(); });
    bind('#again', () => { const w2 = s.workout, l = s.level, warm = s.steps[0].type === 'warmup'; const m = mic.on; endSession(); startSession(w2, l, warm, m); });
    bind('#add', () => { state.endAt += 30000; const cur = state.session.step; cur._total = (cur._total || cur.seconds) + 30; state.lastBeep = -1; tick(); });
    bind('#mic', () => { if (mic.on) { micStop(true); store.set('mic', false); } else { store.set('mic', true); micStart(); } refreshMic(); });
    fitAll();
  }
  function bind(sel, fn) { const el = $(sel); if (el) el.addEventListener('click', fn); }

  // Keyboard: right/left/space for laptop use.
  addEventListener('keydown', (e) => {
    if (!state.session || e.target.closest('input,textarea')) return;
    if (e.key === ' ' || e.key === 'Enter') { if (e.target.tagName !== 'BUTTON') { e.preventDefault(); if (!startHold()) go('next'); } }
    else if (e.key === 'ArrowLeft') go(state.lang === 'ar' ? 'next' : 'prev');
    else if (e.key === 'ArrowRight') go(state.lang === 'ar' ? 'prev' : 'next');
  });

  // ---------- sound, vibration, screen awake ----------
  let actx = null;
  function unlockAudio() {
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch { actx = null; }
  }
  function beep(freq, dur) {
    if (!actx) return;
    try {
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = freq; o.type = 'sine';
      g.gain.setValueAtTime(0.0001, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.4, actx.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
      o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + dur + 0.05);
    } catch { /* no sound */ }
  }
  function vibrate() { try { navigator.vibrate && navigator.vibrate([150, 80, 150]); } catch { /* none */ } }
  let wake = null;
  async function keepAwake() { try { if ('wakeLock' in navigator) wake = await navigator.wakeLock.request('screen'); } catch { wake = null; } }
  function releaseWake() { try { wake && wake.release(); } catch { /* none */ } wake = null; }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && state.session && !state.session.isDone) keepAwake(); });

  // ---------- voice commands ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const micSupported = !!SR && !window.PREVIEW;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(navigator.userAgent);
  const mic = { on: false, rec: null, running: false, tried: 0, last: 0, round: 0, used: new Map(), msg: '', heard: '', restart: null, watch: null, langTry: 0 };
  const AR_LANGS = ['ar-EG', 'ar-SA', 'ar'];

  // Listen for "next" (and "finished", which also works but is not shown on screen).
  // - iPhone: listens one phrase at a time and starts again after each one (works well there).
  // - Android and computers: listen all the time. Android stops by itself now and then, so we
  //   start again at once, and a watchdog restarts it if the browser ever leaves it stopped.
  // - Android sometimes repeats earlier words inside newer results, so there we only look at
  //   the new words. Every start is a new round, so a command is acted on once and only once.
  function micStart() {
    if (!SR) { mic.msg = T().micNo; return; }
    micStop(false);
    mic.on = true; mic.msg = ''; mic.heard = '';
    const rec = new SR();
    rec.lang = state.lang === 'ar' ? AR_LANGS[mic.langTry % AR_LANGS.length] : 'en-US';
    rec.continuous = !isIOS;
    rec.interimResults = true;
    rec.maxAlternatives = 5;
    let round = 0, prev = [];
    rec.onstart = () => { round = ++mic.round; prev = []; mic.running = true; };
    rec.onresult = (e) => {
      if (mic.rec !== rec) return;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        // How many times a command was said in this result (best of the phone's guesses).
        let best = { next: 0, finish: 0, start: 0 };
        for (let a = 0; a < res.length; a++) {
          let text = E.normalizeArabic(res[a].transcript);
          // Android sometimes starts a new result with all the earlier words again:
          // keep only the words that are new.
          if (isAndroid && i > 0 && prev[i - 1] && text.startsWith(prev[i - 1] + ' ')) text = text.slice(prev[i - 1].length);
          const c = E.countCommands(text);
          if (c.next + c.finish + c.start > best.next + best.finish + best.start) best = c;
        }
        if (res.isFinal) prev[i] = E.normalizeArabic(res[0].transcript);
        if (res.isFinal || best.next || best.finish || best.start) {
          const heard = res[0].transcript.trim().slice(-40);
          if (heard && heard !== mic.heard) { mic.heard = heard; const ml = $('#micline'); if (ml) ml.textContent = micText(); }
        }
        // Act once for each new time a word is said, even the same word again,
        // and act on the word that was just said (finish first, then start, then next).
        const key = round + ':' + i, done = mic.used.get(key) || { next: 0, finish: 0, start: 0 };
        const grew = k => best[k] > done[k];
        if (grew('finish') || grew('start') || grew('next')) {
          const cmd = grew('finish') ? 'finish' : grew('start') ? 'start' : 'next';
          mic.used.set(key, { next: Math.max(best.next, done.next), finish: Math.max(best.finish, done.finish), start: Math.max(best.start, done.start) });
          if (Date.now() - mic.last > 1000) { mic.last = Date.now(); onVoice(cmd); }
        }
      }
    };
    rec.onerror = (e) => {
      if (mic.rec !== rec) return;
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { micStop(true); mic.msg = T().micDenied; store.set('mic', false); refreshMic(); }
      else if (e.error === 'language-not-supported' && state.lang === 'ar' && mic.langTry < AR_LANGS.length - 1) { mic.langTry++; micStart(); }
    };
    rec.onend = () => {
      mic.running = false;
      if (!mic.on || mic.rec !== rec) return;
      clearTimeout(mic.restart);
      mic.restart = setTimeout(() => tryStart(rec), isIOS ? 150 : 0);
    };
    mic.rec = rec;
    tryStart(rec);
    clearInterval(mic.watch);
    mic.watch = setInterval(() => { if (mic.on && mic.rec && !mic.running && Date.now() - mic.tried > 1500) tryStart(mic.rec); }, 1000);
  }
  function tryStart(rec) {
    if (!mic.on || mic.rec !== rec) return;
    mic.tried = Date.now();
    try { rec.start(); } catch { /* still running, or the browser needs a moment: the watchdog tries again */ }
  }
  function micStop(silent) {
    mic.on = false; mic.running = false;
    clearTimeout(mic.restart); clearInterval(mic.watch);
    mic.used.clear();
    const r = mic.rec; mic.rec = null;
    try { r && r.abort(); } catch { /* ignore */ }
    if (silent) { mic.msg = ''; mic.heard = ''; }
  }
  function onVoice(cmd) {
    const s = state.session; if (!s) return;
    if (cmd === 'start') { startHold(); return; }   // "start" / "يلا" only counts on a timed move that waits
    if (cmd === 'finish') { if (!s.isDone) go('finish'); }
    else if (cmd === 'next') { if (!s.isDone) go('next'); }
    beep(520, 0.08);
  }

  load();
}
