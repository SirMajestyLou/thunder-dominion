# Thunder Dominion

<img src="icon-512.png" width="160" alt="Thunder Dominion icon: an antlered storm titan over a city at sunset">

A 3D giant-monster brawler in a single HTML file. 18 original monsters, 4 destructible arenas, and three modes: Quick Battle, Survival and Campaign. It runs in desktop browsers and in iPhone Safari (landscape).

## Play

Open `index.html` in a browser. It needs an internet connection once, to load Three.js 0.160 from a CDN. Everything else (models, textures, sound, music) is generated in code.

**Keyboard and mouse:** WASD move, mouse aim, left click light attack, right click heavy attack, Q ranged, E close-range move, R special, F ultimate, Shift dodge, Space unique movement, Ctrl or C guard, Esc pause.

**Touch:** left thumb moves, right thumb aims, on-screen buttons attack.

**On an iPhone:** open the game in Safari, tap Share, then Add to Home Screen. It gets its own icon and opens full screen.

## Build

`index.html` is built from the parts in `src/`:

```
./build.sh
```

The script joins `src/00_head.html`, `src/style.css`, the `src/*.js` files in name order and `src/99_tail.html`.

## Tests

The scripts in `test/` drive the game in headless Chrome through Playwright. They were written for the machine the game was built on, so the paths at the top of `test/run.mjs` need changing before they run elsewhere. `rr.js` is an AI-versus-AI round robin and `tune.js` tunes the balance table.
