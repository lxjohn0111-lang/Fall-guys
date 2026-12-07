# Wobble Royale 🍬👑

A colorful 3D **party-royale obstacle game** for the browser, built for **CrazyGames** with the
CrazyGames HTML5 SDK v3 integrated. 40 squishy jelly "Wobblers" race, bounce, dive and grab their
way through elimination rounds until one of them takes the crown.

> Wobble Royale is an original game. The characters, levels, art, music and name are its own
> creations. It's inspired by the party-royale *genre* (elimination rounds, obstacle races,
> survival and final rounds); it does not copy any existing game's characters or maps.

## Highlights

- **Gameplay first:** the page loads straight into Round 1 (fly-over intro, then 3-2-1 GO). Menus
  only appear after you leave a show.
- **Full shows:** 4 rounds per show (race → race/points → survival/points → final). 40 players
  (32 on mobile), shrinking every round until a single winner takes the crown.
- **30 rounds** across 18 visual vibes (each with its own sky, lighting, sea, island scenery, ambient particles and music):
  | Round | Type | Vibe | Highlights |
  |---|---|---|---|
  | Jelly Jog | Race | Candy day | poppers, spinner field, sliders, hammer bridges, conveyor + balls, bounce pads, spinning bridges |
  | Gear Gauntlet | Race | Toy factory | gear stairs, piston alley, log rollers, tilt plates, rolling pins, sliding walls |
  | Bubble Bounce | Race | Pastel sky | mushroom steps, wind fans, crumbling clouds, windmills, geysers, spinning bridges |
  | Rolling Pin Run | Race | Candy day | goo geysers, rolling pins, turnstile bridges, sliding walls, elevators, hammers |
  | Candy Cascade | Race | Pastel sky | slippery chutes with bumpers, spinners, clouds, pistons, windmills, tilt plates |
  | Frosty Peaks | Race | Snowy winter | avalanche of growing snowballs, ice spikes, icicle hammers, slippery ice rink, ski jump |
  | Neon Night | Race | Neon disco | laser sweepers, beat bridges that blink to the music, laser gates, neon sliders |
  | Lava Rush | Race | Volcano | meteor showers with warning targets, sinking basalt pillars, fire bars, lava geysers |
  | Jungle Jam | Race | Tropical jungle | coconut climb, vine swings, chomper plants, river rafts, log rollers |
  | Cosmic Hop | Race | Outer space | orbiting asteroids, low-gravity leaps, UFO tractor beam, space lasers, meteors |
  | Carnival Chaos | Race | Night carnival | carousel, whack mallets, bumper cars, duck pond, popping balloon stairs |
  | Toy Factory | Race | Factory | checkerboard treadmills, crushers, flip tiles, battering rams, side belts, piston stairs, trapdoors, jump ropes |
  | Pinball Palace | Race | Arcade | pinball flippers, hopping jellies, tetherballs, cannon alley, swinging bridges, flip tiles |
  | Coral Chaos | Race | Under the sea (bubbles) | tetherballs, bubble lift, seesaws, jellies, current belts, clam trapdoors, flip tiles, cannons |
  | Thunder Run | Race | Thunderstorm (rain, lightning) | battering rams, revolving doors, seesaws, jump ropes, flip tiles, cannons, trapdoors, crushers |
  | Bake-Off Dash | Race | Bakery | treadmills, dough presses, sprinkle-colour tiles, spatula flippers, whisk doors, jellies, piston stairs |
  | Toybox Tumble | Race | Toybox | colour tiles, hoppers, flip tiles, rams, swinging bridges, cannons, side belts, tetherballs, jump ropes |
  | Whirligig | Survival | Twilight | spinning turntable, accelerating sweepers, breaking outer ring |
  | Ball Bash | Survival | Sunset | six candy cannons fire (mega) balls across the arena |
  | Rising Tide | Survival | Lagoon | climb the spiral tower while the goo rises; sweeper arms circle the tower |
  | Star Scramble | Points | Twilight | collect stars (gold = 3); falling drops your stars |
  | Spotlight Scramble | Points | Neon stage | score by standing in the roaming spotlight; lasers and bumper cars in the way |
  | Trapdoor Tumble | Survival | Toybox | the whole floor is trapdoors opening in patterns (checker, stripes, rings, quadrants); hopping jellies |
  | Color Clash | Survival | Arcade | the cube calls a colour, every other tile drops; side cannons; 3 → 5 colours as it speeds up |
  | Melt Down | Final | Sunset | five layers of melting jelly cubes; last one standing wins |
  | Crown Climb | Final | Golden | ~340 m marathon to the crown |
  | Royal Gauntlet | Final | Twilight | ~420 m: nearly every obstacle in the show |
  | Meteor Summit | Final | Volcano | ~380 m climb through meteors, fire and lava to the crown |
  | Crown Factory | Final | Factory | every factory machine switched on, then a conveyor climb to the crown |
  | Storm Spire | Final | Thunderstorm | doors, trapdoors, crushers, colour tiles, bubbles, cannons and piston stairs up the spire |
- **Course composer** (`src/levels/sections.js`, `sections2.js`, `sections3.js`): chainable obstacle sections that each
  build their own geometry, bot route and respawn checkpoints, so new long courses are quick to assemble.
  `kit3.js` adds 17 newer obstacle prefabs: flip tiles, trapdoors, jump ropes, tetherballs, battering rams,
  pinball flippers, revolving doors, crushers, cannons, hoppers, piston columns, seesaws, swinging platforms,
  bubble lifts, conveyor belts and colour tiles with a signal cube. Warning shakes are visual only, so a
  shaking floor never flings you.
- **Fresh maps every show:** the play history is saved, and each round is drawn from the least recently played
  30% of its pool (maps you've never played come first). In a 2000-show simulation the same map never came
  up twice in a row, and a map usually returns only after ~25 rounds.
- **Wobblers:** tall jelly-bean shaped, procedurally modeled **skinned** characters. Body, arms, mitten hands, legs, shoes
  and sprout are one welded mesh driven by a 17-bone skeleton, so limbs always stay attached. Shader-drawn
  eyes with eyelids, blinking, happy, angry and dizzy expressions, plus an animated mouth. Jelly
  squash-and-stretch and wobble springs, and procedural run, jump, dive, slide, tumble, get-up, grab,
  held and emote animations.
- **76 skins** (common → legendary) built from 25 shader patterns, materials (metal, glitter, glow)
  and 40+ procedural accessories (crowns, hats, ears, horns, helmets, halos, headphones…).
- **Bots** with skill levels: path following, gap and landing checks, hazard reactions, waiting for
  moving platforms, finish dives, grabbing, plus custom brains for arena rounds.
- **Progression that keeps you coming back:** XP & levels, coins, crowns, a level-reward skin track, a
  wardrobe shop, 3 daily challenges, a login streak, a daily lucky wheel, win streaks.
- **Juice:** confetti, dust puffs, goo splashes, sparkles, camera shake, FOV kick, bloom, color grading,
  soft shadows, PBR candy-plastic materials, animated slime sea, floating candy islands, balloons,
  hot-air balloons and a blimp.
- **Original procedural audio:** a synthesized music sequencer (lobby, race, survival, points and final
  tracks) and sound effects. No audio files.
- **Controls:** keyboard + mouse (pointer lock), gamepad and touch (virtual stick + buttons).
- **Built to keep players in the game:** playtime gifts every few minutes (a legendary **Aurora Glow** skin at
  10 minutes), a **second chance** after a knockout (free on a new player's first shows, otherwise a rewarded
  ad), the next show **auto-starts** from the results screen (only for players who are at the keys), a daily
  challenge nudge on the results screen, and **adaptive difficulty** (bots get gentler after early
  knockouts and tougher after wins, so new players reach finals).
- **Performance (fast load, no stutter):** see below.

## Controls

| Action | Keyboard / Mouse | Gamepad | Touch |
|---|---|---|---|
| Move | WASD / Arrows | Left stick | Left-side joystick |
| Camera | Mouse (click to lock) | Right stick | Drag on right side |
| Jump | Space | A | JUMP |
| Dive | Shift / C / Right-click | X / B | DIVE |
| Grab | E / F / Hold left-click (when locked) | RT / RB | GRAB |
| Emote | R | Y | – |
| Pause | Esc / P | – | ❚❚ |

## Performance

- **Instant loading screen:** the loading screen is plain HTML in `index.html`, so it shows before the
  script has even downloaded. The first round is built behind it.
- **No shader stutter:** every shader is compiled (`compileAsync`, for the right render target) and every
  texture is uploaded behind the loading screen, and for later rounds behind the round-reel overlay. The
  next level is built and warmed up while the reel spins, so rounds start without a hitch.
- **Device tiers, picked once at boot** (`src/gfx/tier.js`, from the GPU name, CPU cores and memory):
  - **high:** bloom + colour grade post-processing, soft shadows, clear-coat materials
  - **medium:** direct rendering, with the colour grade folded into tone mapping and a CSS vignette;
    standard materials
  - **low:** standard materials, fewer segments on all curved geometry, no static-scenery shadows

  The pipeline never changes mid-game, so shaders are never recompiled (a big source of the old lag).
- **Auto quality without recompiles:** when the frame rate drops, auto quality lowers the resolution, then
  turns off bloom, then shrinks the shadow map, then shortens LOD distances, then redraws shadows every
  other frame. It raises them again when there is headroom. The manual setting overrides it.
- **Geometry budget:**
  - Characters have 3 LODs (16k / 4k / 1.4k triangles) and are frustum culled.
  - Shadows use a 1.4k-triangle stand-in on a shadow-only layer.
  - Static scenery is merged per material and split into 40 m tiles, so off-screen parts are culled.
  - All merged geometry is indexed.
  - Particles only draw live instances.
  - Typical frame: about 0.5M triangles on medium, down from about 2M before.
- **Faster boot:** integer-hash noise for procedural textures, CPU-side texture canvases, cached primitive
  shapes, all 3 character LODs prebuilt.

## CrazyGames SDK integration

The SDK is loaded in `index.html` (`https://sdk.crazygames.com/crazygames-sdk-v3.js`) and wrapped in
`src/core/sdk.js` (safe no-op fallbacks when running locally / off-platform):

- `SDK.init()` at boot; `game.loadingStart()` / `game.loadingStop()` around asset & shader warm-up.
- `game.gameplayStart()` when a round's GO fires; `game.gameplayStop()` at round end, pause, menus.
- `game.happytime()` when qualifying or winning.
- `ad.requestAd('midgame')` between shows (Play / Play Again; never before the first gameplay; throttled to once per 2 min).
- `ad.requestAd('rewarded')` for **x2 coins** on the results screen, **extra lucky-wheel spins** and the
  **second chance** after a knockout.
- Audio is muted while ads play and follows `game.settings.muteAudio` (+ settings change listener).
- On CrazyGames, progress is saved **only** through the SDK **data module** (`SDK.data.setItem/getItem`), flushed every 5 s and on tab hide/close. Off-platform it falls back to `localStorage`.
- Space/arrow keys don't scroll the page; context menu disabled; game pauses when the tab is hidden.

## Development

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build: one self-contained dist/index.html
npm run preview    # serve dist/
```

Debug (dev server only): `?level=<id>` forces round 1 (ids are the keys in `src/levels/index.js`), `?autoplay=1&speed=4` lets a bot play the whole show.

### Uploading to CrazyGames

Everything for the Developer Portal is in **`crazygames-upload/`**:

| File | What it is |
|---|---|
| `wobble-royale-crazygames.zip` | The game as **one self-contained `index.html`** (JS, CSS and fonts inlined; no `assets` folder). Upload this as an HTML5 game. |
| `index.html` | The same single file, unzipped |
| `videos/wobble-royale-landscape-1920x1080.mp4` | Landscape gameplay video: 1920x1080, ~18 s, 30 fps, H.264, no audio |
| `videos/wobble-royale-portrait-1080x1620.mp4` | Portrait gameplay video: 1080x1620 (2:3), ~18 s, 30 fps, H.264, no audio |
| `covers/` | Covers at 1920x1080, 800x1200 and 800x800 |
| `GAME_INFO.md` | Description, short description, controls text, tags and technical notes, ready to paste |

To rebuild after code changes, run `npm run package`, then copy `wobble-royale-crazygames.zip` and `dist/index.html` into `crazygames-upload/`. `npm run build` runs `vite build` and then `tools/inline-build.mjs`, which inlines everything into `dist/index.html` and deletes `dist/assets/`. If the game ever fails to start, the reason is shown on screen instead of a blank page.

The videos and covers are rendered from real gameplay with the deterministic capture tools in `tools/trailer/` (see its README).

## Project structure

```
src/
  main.js              app bootstrap, main loop, ads, pause, lobby/show switching
  core/                SDK wrapper, save/progression, input, procedural audio, utils
  gfx/                 renderer + post FX, environment, materials, procedural textures, particles, geometry builder
  char/                skinned Wobbler model + jelly shader, animation, skins, accessories
  game/                physics, character controller, bots, camera, show (round flow), lobby,
                       retention (playtime gifts, adaptive difficulty)
  levels/              level kits (obstacle prefabs), course sections + the 30 rounds
  ui/                  DOM UI (HUD, menus, wardrobe, daily, results) and skin thumbnails
```
