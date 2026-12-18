# Group Workouts · تمارين المجموعة

A follow-along home workout site. Pick a workout and a level, and each exercise plays its
demo video on loop (muted) with the rep count. Tap **Next** (or say "next" / "التالي") after
each exercise, rest between rounds with a countdown, and say "finished" / "خلصت" or tap
**Finish** to end. Arabic first, with an English button.

It is a plain static site (HTML, CSS, JavaScript and small JSON files). It needs no server,
no account and no AI to run.

## Files

| File | What it is |
|---|---|
| `index.html`, `style.css` | The page and its look. |
| `engine.js` | The workout logic: rounds, rests, next, back, finish. |
| `app.js` | The screens, the timer, the beeps and the voice commands. |
| `site.json` | Site name and default language. |
| `workouts/index.json` | The list of workouts shown on the home page, in order. |
| `workouts/day-one.json` | One workout. Every new workout is one more file like this. |
| `tests/engine.test.js` | Checks the logic and every workout file: `node tests/engine.test.js`. |
| `HOW-TO-ADD-A-WORKOUT.md` | The file format, and a prompt to give any AI to write a new workout file. |
| `PUBLISH-ON-GITHUB-PAGES.md` | Step by step: put the site online for free. |

## The whole process

1. **Once:** put the site on GitHub Pages (`PUBLISH-ON-GITHUB-PAGES.md`) and share the link.
2. **Each new workout:** give any AI the coach's message, the Darebee picture, the video links
   and `HOW-TO-ADD-A-WORKOUT.md`. It writes the workout file. Upload it to `workouts/` and add
   its id to `workouts/index.json`. The site picks it up within a minute.
