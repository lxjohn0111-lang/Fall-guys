# Trailer and cover capture

Renders the CrazyGames gameplay videos and covers frame by frame from real gameplay.
Rendering is deterministic, so every frame is exact even on a slow (software-GL) machine.

How it works:
- The dev server supports `?capture=1&seed=N` (see `src/core/capture.js` and `src/core/capseed.js`). These are dev-only and are excluded from production builds.
- `Math.random` is seeded, so a seed always replays the same match.
- The real-time loop is replaced by `window.__step(dt, n, render)`, which runs `setTimeout` and CSS animations on simulated time.
- Shots are listed in `shots.cjs`: level, seed, start time relative to "GO!", duration, and an optional scripted camera move.

Requirements: Node with Playwright (Chromium) and ffmpeg. Run the commands from this folder while `npm run dev` is running.

```bash
# find a seed where the player's bot wins a final (prints the win time)
node seedsearch.cjs royal 1,2,3,4,5
# quick contact sheet of a level at given times (seconds after GO)
node preview.cjs neonnight 1 480 270 1,4,7,10
# low-res check of the whole shot list (3 stills per shot)
node render.cjs 480 270 pv_land preview
# final frames (resumable), then encode with crossfades
node render.cjs 1920 1080 final_land
node render.cjs 1080 1620 final_port
python3 encode.py final_land wobble-royale-landscape-1920x1080.mp4 18
python3 encode.py final_port wobble-royale-portrait-1080x1620.mp4 18
# covers: render supersampled, then downscale with ffmpeg (lanczos)
node cover.cjs 2880 1620 cover_land.png 52 line 7.4 6
node cover.cjs 1200 1800 cover_port.png 64 stack 17 5
node cover.cjs 1200 1200 cover_sq.png 58 stack 14 5
```

Set `PORT=5174` (for example) to render from another dev server. This lets you keep editing the game while a long render runs from a frozen copy.
