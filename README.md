# Stray Light

A space exploration game from Tiny Mana Studios. You are a small, very fast light: fly between procedurally generated planets with no loading screens, document what lives there, find relics, and try not to be noticed.

- Website: https://tinymana.github.io/Stray-light/
- Game: https://tinymana.github.io/Stray-light/play/

## What's where

Everything the site serves is in `docs/`. There is no build step: edit a file, push, and the site updates.

| Path | What it is |
| --- | --- |
| `docs/index.html`, `site.css`, `site.js` | The website |
| `docs/img/` | Key art, logos, share image, in-game captures of each world |
| `docs/play/` | The game |
| `docs/play/js/game.js` | Movement, camera, abilities, unlocks, saving, rendering |
| `docs/play/js/planet.js` | World types, terrain, sky, sea, clouds, eras |
| `docs/play/js/world.js` | Cities, animals, militaries, landmarks |
| `docs/play/js/cave.js` | Hidden worlds under barren planets |
| `docs/play/js/models.js` | Every plant, creature, vehicle and building |
| `docs/play/js/ui.js` | HUD, menus, journal, star map, touch controls |
| `docs/play/js/lore.js` | Names and field notes |
| `docs/play/js/audio.js`, `fx.js`, `util.js` | Sound, particles, maths |

## Run it locally

```bash
python3 -m http.server 4180 -d docs
```

Then open http://localhost:4180/. Opening the HTML files directly won't work, because the game uses JavaScript modules.

The game loads [three.js](https://threejs.org) 0.170.0 and the fonts from the web, so it needs a connection.

## Turn on the website

GitHub: Settings → Pages → Source "Deploy from a branch" → branch `main`, folder `/docs` → Save.

If the site moves to its own domain, update the addresses in the `og:` tags in `docs/index.html` and `docs/play/index.html`.

## Saves

Progress is stored in the player's browser under the key `stray-light-v1`. Keep that key and its field names when changing the game, or existing players lose their progress. Planet seeds in `makeSystem` (`game.js`) must also stay the same, since discoveries are filed by planet.
