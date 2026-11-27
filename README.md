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
- **11 rounds** (finals are the longest courses in the show):
  | Round | Type | Highlights |
  |---|---|---|
  | Jelly Jog | Race (~250 m) | pop-up bumpers, spinner field, sliding platforms, hammer bridges, conveyor + rolling candy balls, bounce pads, spinning bridges |
  | Gear Gauntlet | Race (~245 m) | rotating gear stairs, piston alley, log rollers, weight-tilting plates, rolling pins, sliding walls |
  | Bubble Bounce | Race (~240 m) | mushroom steps, wind fans, crumbling clouds, windmill rotors, geysers, spinning bridges |
  | Rolling Pin Run | Race (~230 m) | goo geysers, giant rolling pins, turnstile bridges, sliding walls, elevators, hammers, conveyor |
  | Candy Cascade | Race (~275 m) | slippery downhill chutes with bumpers, spinners, clouds, pistons, bounce pads, windmills, tilt plates, logs |
  | Whirligig | Survival | spinning turntable, accelerating sweeper arms, an outer ring that breaks apart |
  | Ball Bash | Survival | six candy cannons fire (mega) balls across the arena |
  | Star Scramble | Points | collect stars (gold = 3) on a multi-level arena; falling drops your stars |
  | Melt Down | Final | five layers of jelly cubes that melt after you touch them; last one standing wins |
  | Crown Climb | Final (~340 m) | a marathon climb through hammers, pins, elevators, geysers, sliding walls and bridges to the crown |
  | Royal Gauntlet | Final (~420 m) | the longest course: nearly every obstacle in the show, then grab the crown |
- **Course composer** (`src/levels/sections.js`): chainable obstacle sections that each build their own geometry,
  bot route and respawn checkpoints, so new long courses are quick to assemble.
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
- **Adaptive quality:** auto-downgrades (high → medium → low) when FPS drops; manual override in settings.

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

## CrazyGames SDK integration

The SDK is loaded in `index.html` (`https://sdk.crazygames.com/crazygames-sdk-v3.js`) and wrapped in
`src/core/sdk.js` (safe no-op fallbacks when running locally / off-platform):

- `SDK.init()` at boot; `game.loadingStart()` / `game.loadingStop()` around asset & shader warm-up.
- `game.gameplayStart()` when a round's GO fires; `game.gameplayStop()` at round end, pause, menus.
- `game.happytime()` when qualifying or winning.
- `ad.requestAd('midgame')` between shows (Play / Play Again; never before the first gameplay; throttled to once per 2 min).
- `ad.requestAd('rewarded')` for **x2 coins** on the results screen and **extra lucky-wheel spins**.
- Audio is muted while ads play and follows `game.settings.muteAudio` (+ settings change listener).
- Progress is saved with the SDK **data module** (`SDK.data.setItem/getItem`) with `localStorage` fallback.
- Space/arrow keys don't scroll the page; context menu disabled; game pauses when the tab is hidden.

## Development

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve dist/
```

Debug: `?level=<id>` forces round 1 (`jellyjog`, `gears`, `bubble`, `whirligig`, `starscramble`, `meltdown`, `crownclimb`).

### Uploading to CrazyGames

1. `npm run build`
2. Or run `npm run package`, which builds and writes `wobble-royale-crazygames.zip` (with `index.html` at the zip root)
3. Upload the zip in the CrazyGames Developer Portal as an HTML5 game. All asset paths are relative (`base: './'`).

## Project structure

```
src/
  main.js              app bootstrap, main loop, ads, pause, lobby/show switching
  core/                SDK wrapper, save/progression, input, procedural audio, utils
  gfx/                 renderer + post FX, environment, materials, procedural textures, particles, geometry builder
  char/                skinned Wobbler model + jelly shader, animation, skins, accessories
  game/                physics, character controller, bots, camera, show (round flow), lobby
  levels/              level kit (obstacle prefabs) + the 7 rounds
  ui/                  DOM UI (HUD, menus, wardrobe, daily, results) and skin thumbnails
```
