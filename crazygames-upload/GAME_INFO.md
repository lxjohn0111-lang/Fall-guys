# Wobble Royale: CrazyGames submission info

Everything below can be copied straight into the CrazyGames Developer Portal fields.

---

## Game title

**Wobble Royale**

## Short description (one line)

Race, bounce and wobble through wild obstacle courses against a crowd of jelly rivals. Only one Wobbler takes the crown!

## Description

Wobble Royale is a chaotic party royale starring the Wobblers: squishy, jiggly jelly-bean heroes. Every show starts with up to 40 players and only one is left at the end. Sprint, jump, dive and grab your way through four rounds of colorful mayhem. Each round knocks out more players until a frantic final decides who wins the crown.

Dodge spinning hammers, dive through laser floors and hop across bouncy cups in zero gravity. Outrun meteor showers on a lava course, ride a carnival carousel and climb towers while the goo rises underneath you. There are 30 hand-built rounds in 18 themed worlds, from candy islands and neon nightclubs to icy peaks, jungles, outer space, a toy factory, a pinball arcade, a coral reef, a thunderstorm and a bakery. Maps rotate so you almost never play the same one twice in a row.

Win crowns, earn coins and XP, level up and unlock more than 70 skins: fruits, animals, wizards, robots, legendary costumes and more. Keep playing to open a gift every few minutes, with a legendary skin at 10 minutes. Knocked out? Grab a second chance and jump straight back in. Come back every day to claim daily rewards, complete challenges and spin the lucky wheel. Your progress is saved automatically.

**Features**
- Jump straight into the action: the first round starts as soon as the game loads.
- 30 rounds in 18 themed worlds: 17 races, 7 survival and points mid rounds, and 6 epic crown finals.
- Dozens of obstacle types: flippers, trapdoors, crushers, battering rams, revolving doors, jump ropes, treadmills, colour tiles and more.
- Smart map rotation: you almost never get the same map twice in a row.
- Up to 40 Wobblers per show, each with fun, bouncy jelly physics.
- 76 collectible skins across Common, Rare, Epic and Legendary.
- Playtime gifts every few minutes, with a legendary skin at 10 minutes.
- A second chance after a knockout, and the next show starts automatically.
- Daily login rewards, daily challenges, a lucky wheel and player levels.
- Loads fast and runs smoothly on low-end laptops, Chromebooks and phones (automatic graphics settings).
- Plays on desktop and mobile (touch controls), with gamepad support.
- Progress is saved automatically.

## Controls

**Keyboard and mouse**
- Move: **W A S D** or **arrow keys**
- Jump: **Space**
- Dive: **Shift** (or **C** / right mouse button)
- Grab: **E** (or **F** / left mouse button)
- Camera: **mouse** (click the game to lock the cursor)
- Emote: **R**
- Pause: **Esc** or **P**

**Gamepad**
- Move: left stick. Camera: right stick.
- Jump: **A**. Dive: **X** or **B**. Grab: **RB** or **RT**. Emote: **Y**.

**Mobile / touch**
- Drag on the **left side** of the screen to move (virtual joystick).
- Drag on the **right side** to turn the camera.
- Tap **JUMP**, **DIVE** and **GRAB** to act.

### Controls (short version for the portal's controls field)

```
WASD / Arrow keys = Move
Space = Jump
Shift = Dive
E / Left click = Grab
Mouse = Camera
R = Emote
Esc / P = Pause
Mobile: left side joystick, right side camera, on-screen Jump / Dive / Grab buttons
```

## Suggested category and tags

- **Category:** Casual (or .io / Battle Royale)
- **Tags:** party, battle royale, obstacle course, racing, multiplayer-style, jumping, platformer, funny, 3D, cute, mobile, parkour, knockout, physics

## Platform and technical notes

| Item | Value |
|---|---|
| Engine | three.js (WebGL 2), built with Vite |
| Upload file | `wobble-royale-crazygames.zip`, which contains **only `index.html`**: one self-contained file with all code, styles and fonts inlined and no `assets` folder. The same file is also in this folder as `index.html`. |
| Orientation | Landscape and portrait (responsive UI) |
| Mobile | Yes: touch controls, safe-area aware UI, lighter graphics preset |
| Performance | Instant HTML loading screen; all shaders compiled and textures uploaded during loading (no first-frame stutter); graphics tier picked from the device at boot (high / medium / low), then auto quality adjusts resolution and effects without ever recompiling shaders |
| Audio | Procedural music and SFX; respects the CrazyGames mute setting |
| Save system | CrazyGames SDK **Data module** (`SDK.data.getItem/setItem`); localStorage is used only off-platform |
| SDK v3 events | `init`, `loadingStart/Stop`, `gameplayStart/Stop`, `happytime`, `midgame` ads between rounds, `rewarded` ads (x2 coins, extra wheel spin, second chance after a knockout), settings change listener |

## Media in this folder

| File | Size | Use |
|---|---|---|
| `videos/wobble-royale-landscape-1920x1080.mp4` | 1920x1080, ~18 s, 30 fps, H.264, no audio | Landscape gameplay video |
| `videos/wobble-royale-portrait-1080x1620.mp4` | 1080x1620 (2:3), ~18 s, 30 fps, H.264, no audio | Portrait gameplay video |
| `covers/cover-landscape-1920x1080.png` | 1920x1080 (16:9) | Landscape cover |
| `covers/cover-portrait-800x1200.png` | 800x1200 (2:3) | Portrait cover |
| `covers/cover-square-800x800.png` | 800x800 (1:1) | Square cover |

The videos are recorded from real gameplay frame by frame at real-time speed (no fast-forward). They contain no mouse cursor, no black bars and no call-to-action text. Their first frame is the same scene as the covers.
