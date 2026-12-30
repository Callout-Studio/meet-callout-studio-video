# The code of the video

The video is built with [Remotion](https://remotion.dev). There are 19 shots, and each one is a file in [src/shots](src/shots/). This page is for people who want to run the code or change it. If you want to know how the video was made, start with the [main README](../README.md).

## Run it

You need [Node.js](https://nodejs.org) 22 or newer. First download the code and install what it needs:

```bash
git clone https://github.com/Callout-Studio/meet-callout-studio-video.git
cd meet-callout-studio-video/remotion
npm ci
```

From here on, run everything from this folder (`remotion`), not from the root of the repository.

```bash
npm run studio
```

`npm run studio` opens Remotion Studio in the browser. Pick a shot on the left and play it. `Full` is the whole video in one piece.

To save files:

```bash
node scripts/still.mjs out/stills 1 S01 S08                # single frames, as pictures
node scripts/render.mjs out/films S01 S02                  # shots, 1920 x 1080 (all of them if you don't name any)
SCALE=2 CRF=16 TABS=3 node scripts/render.mjs out/4k       # all shots in 4K
node scripts/still.mjs ../media/thumbnails 1 ThumbnailMore # the thumbnail
```

Good to know:

- The first render downloads a small browser, about 140 MB. This happens only once.
- `S07@120` is frame 120 of shot 7. `S07@b7.5` is beat 7.5. `S07@lens` is a frame that has a name in the shot's file (see `stills` below).
- `TABS` is how many frames are drawn at the same time. Use a lower number if your computer struggles.
- The files have no sound. The voice, the music and the effects were added in Final Cut Pro.
- You don't need Obsidian to run any of this.

## What's in this folder

| Folder | What's inside |
| --- | --- |
| `src/shots/` | the video, one file per shot |
| `src/timing.ts` | the length of every shot, all in one place |
| `src/film/` | shared parts: camera, mouse, window, phone, logo, the brush |
| `src/obsidian/` | the saved pages of Obsidian (`scenes`), the recorded typing (`takes`), and the code that draws them |
| `src/lib/`, `src/theme.ts` | small helpers for movement, typing, callouts and colors |
| `src/data/` | icons and the list of languages |
| `src/vendor/mascot/` | the brush with the face, copied from the plugin |
| `src/thumbnails/` | the YouTube thumbnails |
| `public/fonts/` | the fonts, Inter and JetBrains Mono (both under the SIL Open Font License). The code needs them |
| `scripts/` | rendering, checking, and capturing Obsidian |

## How a shot is written

Remotion asks the code one question again and again: what does frame number `f` look like?

```tsx
export const stills = { slider: 170, lens: beat(10.1) };   // frames worth looking at
const Shot: React.FC = () => { const f = useCurrentFrame(); return <Stage>…</Stage>; };
export const S07: React.FC = () => <Ready><Shot /></Ready>; // Ready waits for the fonts
```

The parts you will see most:

- `Stage` is the page behind everything. `Camera` moves and zooms. `At` puts something in a place.
- `Window scene={scene("create-teal")}` draws a whole Obsidian window from a saved page. `cut(…)` takes only one piece out of it, like a menu or a button.
- `patches` change something in a saved page, for example a text or a selected row.
- `rhythm(…)` decides when each key is pressed, and `stateAt(…)` picks the saved page that fits.
- `ramp`, `pop`, `press` and `lerp` in `src/lib/motion.ts` do most of the movement.

A few rules:

- Everything comes from the frame number. No CSS animations, no timers and no `Math.random`, because every frame has to come out the same each time.
- Many shots share `src/film`, `src/obsidian` and `src/lib`. If you change something there, check all the shots that use it.
- Every cut carries one thing over to the next shot, at the same place, size and speed.
- If you change the length of a shot, render all the shots after it again. The faint dots in the background keep moving across the cuts, and they will jump if you don't.

## Problems I ran into

- **Text shakes in slow zooms.** The browser rounds letters to whole pixels. A tiny rotation fixes it (`rotate(0.02deg)`), but it has to stay on during the whole move. Turning it on or off makes the text jump.
- **Something jumps at a cut.** Usually it's the same thing drawn in two different ways. Use one drawing on both sides of the cut, or switch in the middle of a fast move.
- **Scroll positions get lost.** Remotion takes the page out and puts it back. `src/obsidian/Obsidian.tsx` sets the scroll again two frames later.
- **Words inside scrolling areas hop.** The browser puts them on a layer of their own. The list called `FLAT` in `S01.tsx` fixes it.
- **A frame at 4K looks a bit different.** Letters are rounded differently there. Check cuts in frames from a real 4K render.
- **Dark glows get stripes.** Put a little noise on top of them.

`python3 scripts/jumps.py <video files>` finds frames where the picture jumps and parts where nothing moves. `python3 scripts/strips.py <folder with the videos> <out folder>` puts evenly spaced frames of a shot in one picture. Both need ffmpeg, and Python with Pillow and NumPy.

## Capturing Obsidian again

You need this only if you want a window that is not in `src/obsidian/scenes` yet. It works on macOS, with Obsidian in `/Applications` and a built copy of [the plugin](https://github.com/Callout-Studio/obsidian). Its folder also needs `icon-fonts`, which the plugin downloads the first time you open the Material icons. Set `PLUGIN_DIR` to that folder.

```bash
export PLUGIN_DIR=/path/to/the/plugin
node scripts/obsidian/launch.mjs         # start a separate Obsidian for the video
node scripts/obsidian/vault.mjs          # write the made-up notes and callouts
node scripts/obsidian/scenes.mjs create  # save windows (all groups if you don't name any)
node scripts/obsidian/record.mjs monday  # save typing, key by key (all if you don't name any)
node scripts/obsidian/css.mjs            # save the style sheets of the app
node scripts/obsidian/launch.mjs --stop  # close it
```

This Obsidian has its own settings and its own vault, in `remotion/obsidian`. It never opens your vaults.

`scripts/render-light/render-light.mjs` draws the plugin's windows as SVGs into [docs/assets/ui-light-SVG](../docs/assets/ui-light-SVG/). It needs `PLUGIN_DIR` too, with `npm install` already done in the plugin's folder, and a browser for Playwright (`npx playwright install chromium`).
