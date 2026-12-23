/*
  engine.js — the workout logic, with no screen code in it.
  It turns a workout file + a chosen level into a list of steps
  (warm-up, exercise, rest, ..., done) and walks through them.
  Works in the browser (window.WorkoutEngine) and in Node (for tests).
*/
(function (root) {
  'use strict';

  // Get the YouTube video id from any common link shape.
  function youtubeId(url) {
    if (!url) return '';
    url = String(url).trim();
    if (/^[\w-]{11}$/.test(url)) return url;
    const patterns = [
      /[?&]v=([\w-]{11})/,
      /youtu\.be\/([\w-]{11})/,
      /youtube(?:-nocookie)?\.com\/(?:embed|shorts|live|v)\/([\w-]{11})/
    ];
    for (const p of patterns) {
      const m = url.match(p);
      if (m) return m[1];
    }
    return '';
  }

  // Read the start time from a link like ...&t=35 or ?t=1m5s, in seconds.
  function youtubeStart(url) {
    const m = String(url || '').match(/[?&](?:t|start)=(\d+h)?(\d+m)?(\d+)?s?/);
    if (!m) return 0;
    return (parseInt(m[1]) || 0) * 3600 + (parseInt(m[2]) || 0) * 60 + (parseInt(m[3]) || 0);
  }

  // Build the embed address. loop=true plays the clip again and again, muted.
  function embedUrl(video, opts) {
    opts = opts || {};
    const v = typeof video === 'string' ? { url: video } : (video || {});
    const id = youtubeId(v.url);
    if (!id) return '';
    const start = v.start != null ? v.start : youtubeStart(v.url);
    const p = new URLSearchParams({ autoplay: '1', playsinline: '1', rel: '0', modestbranding: '1' });
    if (opts.loop !== false) {
      // Silent, looping, and no YouTube buttons or captions: it just plays.
      p.set('mute', '1'); p.set('loop', '1'); p.set('playlist', id); p.set('controls', '0');
      p.set('disablekb', '1'); p.set('fs', '0'); p.set('iv_load_policy', '3'); p.set('cc_load_policy', '0'); p.set('enablejsapi', '1'); p.set('vq', 'hd720');
      if (typeof location !== 'undefined' && /^https?:/.test(location.origin || '')) p.set('origin', location.origin);
    }
    if (start) p.set('start', String(start));
    if (v.end) p.set('end', String(v.end));
    return 'https://www.youtube-nocookie.com/embed/' + id + '?' + p.toString();
  }

  // Pick the text for a language from {ar, en} or a plain string.
  function tr(value, lang) {
    if (value == null) return '';
    if (typeof value === 'string' || typeof value === 'number') return String(value);
    return value[lang] || value.ar || value.en || Object.values(value)[0] || '';
  }

  // Check a workout file and list what is wrong, in plain words.
  function validate(w) {
    const errs = [];
    if (!w || typeof w !== 'object') return ['The file is not a JSON object.'];
    if (!w.id) errs.push('Missing "id".');
    if (!w.title) errs.push('Missing "title".');
    if (!Array.isArray(w.levels) || !w.levels.length) errs.push('"levels" must be a list with at least one level.');
    else w.levels.forEach((l, i) => { if (!(l.sets >= 1)) errs.push('Level ' + (i + 1) + ' needs "sets" of 1 or more.'); });
    if (!Array.isArray(w.exercises) || !w.exercises.length) errs.push('"exercises" must be a list with at least one exercise.');
    else w.exercises.forEach((e, i) => {
      const n = 'Exercise ' + (i + 1);
      if (!e.name) errs.push(n + ' needs a "name".');
      if (!(e.reps >= 1) && !(e.seconds >= 1)) errs.push(n + ' needs "reps" or "seconds".');
      if (e.video && !youtubeId(typeof e.video === 'string' ? e.video : e.video.url)) errs.push(n + ': the video link is not a YouTube link.');
    });
    return errs;
  }

  // Turn a workout + level into the ordered list of steps.
  function buildSteps(w, levelIndex, opts) {
    opts = opts || {};
    const level = w.levels[Math.min(Math.max(levelIndex | 0, 0), w.levels.length - 1)];
    const sets = level.sets;
    const restSets = w.restBetweenSets != null ? w.restBetweenSets : 120;
    const restEx = w.restBetweenExercises || 0;
    const last = w.exercises.length - 1;
    const steps = [];
    if (opts.warmup && w.warmup) steps.push({ type: 'warmup' });
    for (let s = 1; s <= sets; s++) {
      w.exercises.forEach((ex, i) => {
        steps.push({ type: 'exercise', set: s, sets, ex: i });
        if (i < last && restEx > 0) steps.push({ type: 'rest', set: s, sets, seconds: restEx, kind: 'exercises' });
      });
      if (s < sets && restSets > 0) steps.push({ type: 'rest', set: s, sets, seconds: restSets, kind: 'sets' });
    }
    steps.push({ type: 'done' });
    return steps;
  }

  function Session(workout, levelIndex, opts) {
    this.workout = workout;
    this.level = levelIndex | 0;
    this.steps = buildSteps(workout, this.level, opts);
    this.sets = workout.levels[this.level].sets;
    this.i = 0;
    this.endedEarly = false;
    this.resumeAt = null;
  }
  Session.prototype = {
    get step() { return this.steps[this.i]; },
    get isDone() { return this.step.type === 'done'; },
    next() {
      if (this.i < this.steps.length - 1) this.i++;
      if (this.isDone && this.resumeAt == null) this.endedEarly = false;
      return this.step;
    },
    // Go back to the exercise before this one (rests are skipped).
    prev() {
      let j = this.i - 1;
      while (j >= 0 && this.steps[j].type !== 'exercise') j--;
      if (j >= 0) this.i = j;
      return this.step;
    },
    // End now. resume() can undo it.
    finish() {
      if (this.isDone) return this.step;
      this.resumeAt = this.i;
      this.endedEarly = true;
      this.i = this.steps.length - 1;
      return this.step;
    },
    resume() {
      if (this.resumeAt != null) { this.i = this.resumeAt; this.resumeAt = null; this.endedEarly = false; }
      return this.step;
    },
    // The next exercise after the current step, or null.
    upNext() {
      for (let j = this.i + 1; j < this.steps.length; j++) if (this.steps[j].type === 'exercise') return this.steps[j];
      return null;
    },
    // How many sets were fully finished.
    setsDone() {
      if (this.isDone && !this.endedEarly) return this.sets;
      const at = this.endedEarly ? this.steps[this.resumeAt] : this.step;
      if (!at || at.type === 'warmup') return 0;
      if (at.type === 'rest' && at.kind === 'sets') return at.set;
      return at.set - 1;
    },
    // 0..1, counted over exercises only.
    progress() {
      const all = this.steps.filter(s => s.type === 'exercise').length;
      let done = 0;
      for (let j = 0; j < this.i; j++) if (this.steps[j].type === 'exercise') done++;
      return all ? done / all : 0;
    }
  };

  // Match a spoken phrase to a command. Returns 'next', 'finish', 'start' or ''.
  // Words that count as a command. Phones hear the same word in many spellings,
  // so Arabic is cleaned up first (see normalizeArabic) and a leading و or ف is ignored.
  // iPhones and Android often hear "التالي" as "الثاني" or "التاني", so those count as next too.
  const WORDS = {
    next: ['next', 'nexed', 'necks', 'neck', 'nex', 'next one', 'skip', 'one after', 'the one after', 'one after it', 'after it',
      'التالي', 'تالي', 'التاليه', 'اتالي', 'الثاني', 'الثانيه', 'التاني', 'التانيه', 'تاني', 'ثاني',
      'بعده', 'بعدو', 'بعدها', 'اللي بعده', 'اللي بعدو', 'اللي بعدها', 'الي بعده', 'الي بعدو', 'بعديه',
      'كمل', 'كملي', 'تخطي', 'نكست', 'نيكست', 'نيكس', 'نكس'],
    finish: ['finished', 'finish', 'finnish', 'stop', 'انتهيت', 'خلصت', 'خلصنا', 'انهاء', 'انتهى', 'فينش', 'فينيش', 'فينيشد', 'ستوب'],
    // Starts the count of a timed move (a plank hold). It does nothing anywhere else.
    start: ['start', 'starts', 'started', 'start now', "let's go", 'lets go', 'let us go', 'let go', 'ستارت',
      'ابدا', 'ابدأ', 'ابدء', 'ابدي', 'ابتدي', 'نبدا', 'يلا نبدا', 'يلا', 'يلا بينا', 'يلابينا', 'يلا بنا', 'يلابنا',
      'يالا', 'يللا', 'يا لا', 'يالا بينا', 'يللا بينا']
  };
  function normalizeArabic(s) {
    return String(s || '').toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')            // short vowels, tatweel
      .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .replace(/[إأآاٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/[ىئ]/g, 'ي').replace(/ؤ/g, 'و')
      .replace(/ث/g, 'ت')                                          // Egyptian: ثاني = تاني
      .replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  }
  // Each word also without a leading و/ف ("والتالي" -> "التالي").
  function variants(text) {
    const words = normalizeArabic(text).split(' ').filter(Boolean);
    const alt = words.map(w => (/^[وف]/.test(w) && w.length > 3) ? w.slice(1) : w);
    return [' ' + words.join(' ') + ' ', ' ' + alt.join(' ') + ' '];
  }
  const PHRASES = [];
  for (const k in WORDS) for (const w of WORDS[k]) PHRASES.push({ k, t: normalizeArabic(w).split(' ') });
  PHRASES.sort((x, y) => y.t.length - x.t.length);
  // Count how many times each command is said in a piece of text, e.g. "التالي التالي" = 2 x next.
  const sum = c => c.next + c.finish + c.start;
  function countCommands(text) {
    const out = { next: 0, finish: 0, start: 0 };
    for (const v of variants(text)) {
      const toks = v.trim().split(' ').filter(Boolean), c = { next: 0, finish: 0, start: 0 };
      for (let i = 0; i < toks.length;) {
        const hit = PHRASES.find(p => p.t.every((x, j) => toks[i + j] === x));
        if (hit) { c[hit.k]++; i += hit.t.length; } else i++;
      }
      if (sum(c) > sum(out)) Object.assign(out, c);
    }
    return out;
  }
  function matchCommand(text) {
    const c = countCommands(text);
    return c.finish ? 'finish' : c.start ? 'start' : c.next ? 'next' : '';
  }

  function fmtTime(sec) {
    sec = Math.max(0, Math.ceil(sec));
    return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  }

  const api = { youtubeId, youtubeStart, embedUrl, tr, validate, buildSteps, Session, matchCommand, countCommands, normalizeArabic, fmtTime, WORDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WorkoutEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
