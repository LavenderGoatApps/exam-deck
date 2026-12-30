# Exam deck — card game

A browser card game built from 334 MSc Clinical Education Semester 1 practice questions (Int111, Gov112, QA123, Cur114). Cards with an id starting with `N` are scenario questions added to the original 293.

## Files

- `index.html` — the game (HTML, CSS and JavaScript in one file)
- `jazz.js` — original background jazz, generated live in the browser (no audio files); press “Play jazz” in the header
- `progress.js` — the progress log behind “My progress” (saved in the browser, and synced when the page runs inside Claude)
- `questions.json` — the question deck: one record per card with module, topic, question, options, answer index and explanation

## Run it locally

The page loads `questions.json` with `fetch`, so serve the folder rather than double-clicking the file:

```
python3 -m http.server 8000
```

Then open http://localhost:8000 in a browser.

## Data format

Each card in `questions.json` looks like this:

```json
{"mod":"Int111","id":"1","topic":"Week 1: ...","q":"Question text","options":["...","..."],"answer":2,"why":"Explanation","emq":false}
```

`answer` is the zero-based index into `options`. The game shuffles options on every draw (years and numbered levels stay in order), so `why` must never refer to an option by letter or position. `emq` is `true` for extended-matching items.
