// Run with:  node tests/engine.test.js
// Checks the workout logic and every workout file in workouts/.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const E = require('../engine.js');

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok  ' + name); }

const dir = path.join(__dirname, '..', 'workouts');
const index = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
const day = JSON.parse(fs.readFileSync(path.join(dir, 'day-one.json'), 'utf8'));

test('every workout in index.json exists and is valid', () => {
  for (const id of index.workouts) {
    const w = JSON.parse(fs.readFileSync(path.join(dir, id + '.json'), 'utf8'));
    assert.deepStrictEqual(E.validate(w), [], id);
    assert.strictEqual(w.id, id, 'id inside ' + id + '.json must match the file name');
  }
});

test('YouTube links of all shapes', () => {
  assert.strictEqual(E.youtubeId('https://www.youtube.com/watch?v=b_2qgdXT_QQ'), 'b_2qgdXT_QQ');
  assert.strictEqual(E.youtubeId('https://youtu.be/L_xrDAtykMI?si=abc'), 'L_xrDAtykMI');
  assert.strictEqual(E.youtubeId('https://www.youtube.com/shorts/j9NPpdmG89s'), 'j9NPpdmG89s');
  assert.strictEqual(E.youtubeId('https://m.youtube.com/watch?feature=x&v=70upB86Ht2Q&t=5'), '70upB86Ht2Q');
  assert.strictEqual(E.youtubeId('not a link'), '');
  assert.strictEqual(E.youtubeStart('https://youtu.be/x?t=1m5s'), 65);
  const u = E.embedUrl('https://www.youtube.com/watch?v=b_2qgdXT_QQ&t=12');
  assert.match(u, /embed\/b_2qgdXT_QQ\?/);
  for (const p of ['mute=1', 'loop=1', 'playlist=b_2qgdXT_QQ', 'autoplay=1', 'playsinline=1', 'start=12']) assert.ok(u.includes(p), p);
  assert.ok(!E.embedUrl('https://youtu.be/L_xrDAtykMI', { loop: false }).includes('mute=1'));
});

test('Level I = 3 sets of 6, rest only between sets', () => {
  const steps = E.buildSteps(day, 0);
  assert.strictEqual(steps.filter(s => s.type === 'exercise').length, 18);
  const rests = steps.filter(s => s.type === 'rest');
  assert.strictEqual(rests.length, 2);
  assert.ok(rests.every(r => r.seconds === 120 && r.kind === 'sets'));
  assert.strictEqual(steps.at(-1).type, 'done');
  assert.strictEqual(steps[6].type, 'rest');
});

test('Level II = 5 sets, Level III = 7 sets', () => {
  assert.strictEqual(E.buildSteps(day, 1).filter(s => s.type === 'exercise').length, 30);
  assert.strictEqual(E.buildSteps(day, 2).filter(s => s.type === 'exercise').length, 42);
  assert.strictEqual(E.buildSteps(day, 2).filter(s => s.type === 'rest').length, 6);
});

test('warm-up comes first only when a workout has one and it is asked', () => {
  const withWarm = Object.assign({}, day, { warmup: { title: 'Warm-up', video: 'https://youtu.be/g-my5q30ZNI' } });
  assert.strictEqual(E.buildSteps(withWarm, 0, { warmup: true })[0].type, 'warmup');
  assert.strictEqual(E.buildSteps(day, 0, { warmup: true })[0].type, 'exercise');
  assert.strictEqual(E.buildSteps(day, 0)[0].type, 'exercise');
});

test('rest between exercises when a workout has it', () => {
  const w = Object.assign({}, day, { restBetweenExercises: 20 });
  const steps = E.buildSteps(w, 0);
  assert.strictEqual(steps.filter(s => s.kind === 'exercises').length, 15);
});

test('next, back, finish and resume', () => {
  const s = new E.Session(day, 0);
  assert.deepStrictEqual([s.step.type, s.step.set, s.step.ex], ['exercise', 1, 0]);
  for (let k = 0; k < 6; k++) s.next();
  assert.strictEqual(s.step.type, 'rest');
  assert.strictEqual(s.setsDone(), 1);
  s.prev();
  assert.deepStrictEqual([s.step.set, s.step.ex], [1, 5]);
  s.next(); s.next();
  assert.deepStrictEqual([s.step.set, s.step.ex], [2, 0]);
  assert.strictEqual(s.upNext().ex, 1);
  s.finish();
  assert.ok(s.isDone && s.endedEarly);
  assert.strictEqual(s.setsDone(), 1);
  s.resume();
  assert.deepStrictEqual([s.step.set, s.step.ex], [2, 0]);
  while (!s.isDone) s.next();
  assert.strictEqual(s.endedEarly, false);
  assert.strictEqual(s.setsDone(), 3);
  assert.strictEqual(s.progress(), 1);
});

test('voice words in Arabic and English', () => {
  assert.strictEqual(E.matchCommand('Next'), 'next');
  assert.strictEqual(E.matchCommand('okay next one'), 'next');
  assert.strictEqual(E.matchCommand('التالي'), 'next');
  assert.strictEqual(E.matchCommand('اللي بعده'), 'next');
  assert.strictEqual(E.matchCommand('نكست'), 'next');
  for (const t of ['الثاني', 'التاني', 'اللي بعده', 'اللى بعده', 'one after it', 'the one after', 'Next.']) assert.strictEqual(E.matchCommand(t), 'next', t);
  assert.strictEqual(E.matchCommand('ثانية واحدة'), '', 'a second is not next');
  for (const t of ['والتالي', 'التالى', 'تالي', 'اللى بعدو', 'إللي بعده']) assert.strictEqual(E.matchCommand(t), 'next', t);
  for (const t of ['واحد اتنين تلاتة', 'بعد', 'ممكن']) assert.strictEqual(E.matchCommand(t), '', t);
  assert.strictEqual(E.matchCommand('finished'), 'finish');
  assert.strictEqual(E.matchCommand('خلصت'), 'finish');
  assert.strictEqual(E.matchCommand('انتهيت'), 'finish');
  assert.strictEqual(E.matchCommand('hello there'), '');
  assert.strictEqual(E.matchCommand('nextdoor'), '');
});

test('start words for timed holds', () => {
  for (const t of ['start', 'Start.', "let's go", 'lets go', 'ابدأ', 'ابدا', 'يلا', 'يلّا', 'يلا بينا', 'يلابينا', 'ويلا', 'يالا']) assert.strictEqual(E.matchCommand(t), 'start', t);
  assert.deepStrictEqual(E.countCommands('يلا بينا'), { next: 0, finish: 0, start: 1 }, 'يلا بينا is one start');
  assert.deepStrictEqual(E.countCommands('يلا التالي'), { next: 1, finish: 0, start: 1 });
  assert.strictEqual(E.matchCommand('التالي'), 'next', 'next still works');
  assert.strictEqual(E.matchCommand('stop'), 'finish', 'finish still wins');
  for (const t of ['starter', 'بداية', 'يلي']) assert.strictEqual(E.matchCommand(t), '', t);
});

test('validate explains mistakes', () => {
  const errs = E.validate({ id: 'x', title: 'X', levels: [{ sets: 0 }], exercises: [{ name: 'a', video: 'https://vimeo.com/1' }] });
  assert.ok(errs.some(e => e.includes('sets')));
  assert.ok(errs.some(e => e.includes('"reps" or "seconds"')));
  assert.ok(errs.some(e => e.includes('YouTube')));
});

test('time format', () => {
  assert.strictEqual(E.fmtTime(120), '2:00');
  assert.strictEqual(E.fmtTime(59.2), '1:00');
  assert.strictEqual(E.fmtTime(-3), '0:00');
});

console.log(`\nAll ${passed} checks passed.`);
