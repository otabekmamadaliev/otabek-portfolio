# otabek-portfolio

Otabek Mamadaliev's portfolio, for recruiters and technical interviewers.
Live at **https://otabekmamadaliev.com** (Vercel project `otabekmamadaliev`; pushes to `main` deploy).

## Rules

- **Branch + PR into `main`. Never commit directly to main.**
- **`C:\Users\ASUS` is itself a git repo with an unborn `main`.** Always
  `cd /c/Users/ASUS/Desktop/otabek-portfolio` before running git.
- **Four languages: `en`, `pl`, `ru`, `uz`.** The files in `src/copy/` have the same shape, key
  for key. A text change lands in all four.
- Every number and claim on the page is checked against the project it describes. Do not add one
  that is not.
- Oliwka has no public link on purpose: orders placed there land in a working system. The
  repositories of Cure Medical and Oliwka are private, so they get no code link.

## Stack

React 19, Vite 8, plain JavaScript, hand-written CSS. Dependencies: `lenis`, two
`@fontsource-variable` typefaces, `@vercel/analytics`. No Tailwind, no component library, no
animation library.

## The idea

The page is one day in a public square, seen from above: night (hero), dawn, day (the work), dusk,
night (contact). A crowd on one canvas walks over lettering painted on the ground and fills each
project's place: clinic, restaurant, hotel, shop, help desk, exit.

The first screen has to explain itself to someone who knows nothing yet: four lit places anyone
recognises (`src/crowd/rooms.js`), each a link to its project. Nothing there may need context.

The race for one appointment sits in the Cure Medical section, under the schedule, and says who,
where and why before it runs. It is recorded data (`src/data/race.js`), slowed down 26 times. Do not
invent runs and do not randomise the result.

## Layers

The canvas is `position: absolute; z-index: 1` and follows the viewport by transform.

- Under it: lettering on the ground (`.mega`, the hero `h1`) and the floors (`[data-place]`).
- Above it, `z-index: 2`: everything meant for reading (`[data-rise]`, `[data-keep-clear]`).
- The pinned tour is 3, the header 20.

A section must not create a stacking context, or its lettering rises above the people.

## Markup the crowd reads

`[data-square]` open ground (the hero, the race), `[data-slot]` the appointment, `[data-keep-clear]` blocks people walk
around, `[data-place="lobby|bistro|inn|store"]` the lit rooms of the hero,
`[data-place="street|clinic|restaurant|hotel|shop|support|exit|hello"]` floors,
`[data-light="dawn|dusk"]` where the light changes.

## Motion

- One `requestAnimationFrame` loop, in `src/motion/page.js`. Add work with `onFrame`, not a new loop.
- Scroll motion is a function of the scroll position, so scrolling up undoes it.
- Movement is on by default, whatever the system setting says: Otabek's Windows reports reduced
  motion. The header button turns it off, and the page then draws only on request (`paintOnce`).

## Checking a change

`npm run build` and `npx oxlint src` (four fast-refresh warnings in `copy.jsx` are expected). Look
at the page in Chrome at 1568x700 (his laptop), 1920x1080 and 390x844, in all four languages, and
once with the movement off. `window.crowd.status()` in development tells how many people are placed.
