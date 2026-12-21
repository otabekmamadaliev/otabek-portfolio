# otabekmamadaliev.com

My portfolio. The page is one day in a public square, seen from above: it opens at night with people streaming into a clinic, a restaurant, a hotel and a shop, walks through the software behind each of them in daylight, and ends at night with the crowd spelling hello.

**Live:** [otabekmamadaliev.com](https://otabekmamadaliev.com)

## What is on it

- **Cure Medical**, my thesis: a clinic system with booking, a reception desk, doctors' lists, a waiting-room screen and a manager's view.
- **24 people, one free visit**: two real runs recorded on the Cure Medical server, replayed by the crowd. With a single database statement 1 is booked and 23 are refused; with the usual check-then-save, 12 are told they are booked.
- **Oliwka, AURELIA, MiniStore, Northgate and Delete Anything**, each with the place it was built for.
- Short answers to questions an interviewer might ask, my background, and how to reach me.

Four languages: English, Polish, Russian and Uzbek.

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build in dist/
npm run preview   # serve that build
npm run lint
```

## How it works

| Part | Where |
| --- | --- |
| The crowd: up to 210 people on one canvas, in plain JavaScript | `src/crowd/` |
| The recorded race | `src/data/race.js` |
| One animation loop for scrolling, the crowd and the reveals | `src/motion/page.js` |
| Text in four languages, loaded when needed | `src/copy/` |
| Sections and hand-written CSS | `src/sections/`, `src/styles/` |

Built with React and Vite. [Lenis](https://github.com/darkroomengineering/lenis) smooths the scrolling; there is no animation or component library. The typeface is Sofia Sans, which covers Latin and Cyrillic.

The button next to the language switch stops all movement. The page then draws only when something changes.

## Deploy

Hosted on Vercel. Every push to `main` goes live. The domain is registered at Cloudflare, with DNS-only records pointing to Vercel.
