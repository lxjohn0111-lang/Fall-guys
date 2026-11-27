// 70+ original Wobbler skins. Patterns are drawn by the jelly shader; accessories are procedural meshes.
export const RARITY = {
  common: { name: 'Common', color: '#7fd4ff', price: 150 },
  rare: { name: 'Rare', color: '#5ef2a0', price: 350 },
  epic: { name: 'Epic', color: '#c77dff', price: 750 },
  legendary: { name: 'Legendary', color: '#ffc63a', price: 1400 },
};

// pattern ids (see model.js skinPattern)
const P = { solid: 0, hstripe: 1, vstripe: 2, dots: 3, hood: 4, gradient: 5, checker: 6, zigzag: 7, spots: 8, galaxy: 9, camo: 10, belly: 11, rainbow: 12, swirl: 13, argyle: 14, hearts: 15, tiger: 16, stars: 17, cow: 18, lava: 19, halves: 20, belt: 21, scales: 22, sprinkles: 23, plaid: 24 };

const S = (id, name, rarity, o) => ({ id, name, rarity, pat: 0, a: '#ff5fa2', b: '#ffffff', c: '#ffd23f', hand: '#ffffff', foot: '#ffffff', sprout: null, iris: '#2a1d4a', acc: [], scale: 1, rough: 0.3, metal: 0, glitter: 0, emis: 0, rim: 0.35, blush: 0.6, hideSprout: false, ...o });

export const SKINS = [
  // ---------- Common ----------
  S('strawberry', 'Strawberry Jelly', 'common', { a: '#ff5fa2', foot: '#ff2f7e', sprout: '#5ec44a' }),
  S('blueberry', 'Blueberry Jelly', 'common', { a: '#4f7bff', foot: '#ffd23f', sprout: '#6a5bff' }),
  S('lime', 'Lime Fizz', 'common', { a: '#8be04e', foot: '#ff8a3d', sprout: '#5ec44a' }),
  S('tangerine', 'Tangerine Pop', 'common', { a: '#ff8a3d', foot: '#4f7bff', sprout: '#5ec44a' }),
  S('grape', 'Grape Soda', 'common', { a: '#9b6bff', foot: '#5ef2c2' }),
  S('lemon', 'Lemon Drop', 'common', { a: '#ffd23f', foot: '#ff5fa2', sprout: '#8be04e' }),
  S('mint', 'Mint Breeze', 'common', { a: '#5ef2c2', foot: '#9b6bff' }),
  S('cotton', 'Cotton Candy', 'common', { pat: P.gradient, a: '#ffc3e1', b: '#b9e6ff', c: '#ffd6f5', foot: '#ff8fc8' }),
  S('bubblegum', 'Bubblegum Dots', 'common', { pat: P.dots, a: '#ff8fc8', b: '#ffffff', foot: '#ff5fa2' }),
  S('skystripe', 'Sky Stripes', 'common', { pat: P.hstripe, a: '#9fe6ff', b: '#ffffff', foot: '#4f7bff' }),
  S('cherry', 'Cherry Bomb', 'common', { a: '#e6193c', foot: '#2b2d5c', acc: ['cherryStem'], hideSprout: true }),
  S('peach', 'Peachy Keen', 'common', { pat: P.gradient, a: '#ffb48a', b: '#ffd6c0', c: '#ff8a7a', foot: '#ff7a5a' }),
  S('vanilla', 'Vanilla Swirl', 'common', { pat: P.swirl, a: '#fff1d6', b: '#ffd6a8', foot: '#c98a5a' }),
  S('seafoam', 'Seafoam Zigzag', 'common', { pat: P.zigzag, a: '#5ef2c2', b: '#3fd0ff', foot: '#ffffff' }),
  S('lilac', 'Lilac Dream', 'common', { pat: P.gradient, a: '#c9a8ff', b: '#ffd1f0', c: '#9b6bff', foot: '#ffffff' }),
  S('coral', 'Coral Reef', 'common', { pat: P.hood, a: '#ff7a6b', b: '#ffd6c0', foot: '#3fd0ff' }),

  // ---------- Rare ----------
  S('bumblebee', 'Bumblebee', 'rare', { pat: P.hstripe, a: '#ffd23f', b: '#2b2d5c', hand: '#2b2d5c', foot: '#2b2d5c', sprout: '#2b2d5c', acc: ['antennae'], hideSprout: true }),
  S('ladybug', 'Ladybug', 'rare', { pat: P.dots, a: '#ff3344', b: '#1a1a2e', hand: '#1a1a2e', foot: '#1a1a2e', acc: ['antennae'], hideSprout: true }),
  S('melon', 'Melon Stripes', 'rare', { pat: P.vstripe, a: '#3ba84a', b: '#8be04e', foot: '#ff5f7a', sprout: '#ff5f7a' }),
  S('candycane', 'Candy Cane', 'rare', { pat: P.swirl, a: '#ffffff', b: '#ff3344', foot: '#3ba84a', sprout: '#3ba84a' }),
  S('bunny', 'Bun Bun', 'rare', { a: '#ffffff', hand: '#ffd1e6', foot: '#ffd1e6', acc: ['bunnyEars'], blush: 1, hideSprout: true }),
  S('kitty', 'Marmalade Kitty', 'rare', { pat: P.tiger, a: '#ffb06b', b: '#fff1d6', c: '#e07a2e', iris: '#2f7a2a', acc: ['catEars'], hideSprout: true }),
  S('panda', 'Bamboo Panda', 'rare', { a: '#ffffff', hand: '#1e1e2a', foot: '#1e1e2a', acc: ['bearEars', 'leaf'], hideSprout: true }),
  S('frog', 'Lily Frog', 'rare', { pat: P.belly, a: '#6cd65a', b: '#e6ffb3', foot: '#3ba84a', hand: '#e6ffb3', acc: ['frogEyes'], hideSprout: true }),
  S('penguin', 'Chill Penguin', 'rare', { pat: P.belly, a: '#24264a', b: '#ffffff', hand: '#24264a', foot: '#ff9a2e', acc: ['beanie'], hideSprout: true }),
  S('piggy', 'Oinky', 'rare', { a: '#ffb3c8', hand: '#ffb3c8', foot: '#ff8fb0', acc: ['pigEars', 'pigSnout'], blush: 1, hideSprout: true }),
  S('party', 'Party Animal', 'rare', { pat: P.dots, a: '#9b6bff', b: '#ffd23f', foot: '#ff5fa2', acc: ['partyHat'], hideSprout: true }),
  S('chef', 'Chef Wobbles', 'rare', { a: '#fff1d6', hand: '#ffffff', foot: '#2b2d5c', acc: ['chefHat', 'mustache'], hideSprout: true }),
  S('cowpoke', 'Cowpoke', 'rare', { pat: P.belt, a: '#ff8a3d', b: '#6b3a1e', c: '#ffc63a', foot: '#6b3a1e', acc: ['cowboyHat'], hideSprout: true }),
  S('sailor', 'Sailor Stripes', 'rare', { pat: P.hstripe, a: '#ffffff', b: '#3a5bd9', foot: '#e6193c', acc: ['sailorCap'], hideSprout: true }),
  S('checkmate', 'Checkmate', 'rare', { pat: P.checker, a: '#ffffff', b: '#2b2d5c', foot: '#e6193c', acc: ['baseballCap'], hideSprout: true }),
  S('jester', 'Two-Face Jester', 'rare', { pat: P.halves, a: '#ff3d8b', b: '#3fd0ff', foot: '#ffd23f', hand: '#ffd23f' }),
  S('zebra', 'Zippy Zebra', 'rare', { pat: P.tiger, a: '#ffffff', b: '#ffffff', c: '#1a1a2e', foot: '#1a1a2e', hand: '#1a1a2e' }),
  S('moo', 'Moo Moo', 'rare', { pat: P.cow, a: '#ffffff', b: '#222233', foot: '#ffb3c8', acc: ['cowHorns'], hideSprout: true }),
  S('argyle', 'Lilac Argyle', 'rare', { pat: P.argyle, a: '#c9a8ff', b: '#ffffff', foot: '#9b6bff' }),
  S('sweetheart', 'Sweetheart', 'rare', { pat: P.hearts, a: '#ffd1e6', b: '#ff3d8b', foot: '#ff3d8b', acc: ['bow'] }),
  S('starry', 'Starry Night', 'rare', { pat: P.stars, a: '#2b2d8c', b: '#ffd23f', foot: '#ffd23f', hand: '#ffd23f' }),
  S('fox', 'Fennec Fox', 'rare', { pat: P.belly, a: '#ff7a2e', b: '#ffffff', hand: '#2b1a10', foot: '#2b1a10', acc: ['foxEars'], hideSprout: true }),
  S('mouse', 'Squeaky', 'rare', { a: '#b8b8c8', hand: '#ffb3c8', foot: '#ffb3c8', acc: ['mouseEars'], blush: 1, hideSprout: true }),
  S('clover', 'Lucky Clover', 'rare', { pat: P.dots, a: '#3ba84a', b: '#8be04e', foot: '#ffd23f', acc: ['leaf'], hideSprout: true }),
  S('donut', 'Sprinkle Donut', 'rare', { pat: P.sprinkles, a: '#e8a868', b: '#ff7ab6', foot: '#ff7ab6' }),
  S('punk', 'Punk Rocker', 'rare', { a: '#2b2d5c', foot: '#1a1a2e', hand: '#1a1a2e', acc: ['mohawk'], hideSprout: true }),
  S('sunny', 'Sunny Side', 'rare', { a: '#ffd23f', pat: P.hood, b: '#ff8a3d', foot: '#ff5fa2', acc: ['sunglasses'] }),
  S('dj', 'DJ Wub', 'rare', { pat: P.plaid, a: '#3fd0ff', b: '#2b4ab9', c: '#ffffff', foot: '#2b2d5c', acc: ['headphones'] }),
  S('camo', 'Jungle Camo', 'rare', { pat: P.camo, a: '#6b8f3a', b: '#3a5a2a', c: '#b8a86a', foot: '#3a2a1a', hand: '#3a5a2a' }),
  S('duckling', 'Duck Buddy', 'rare', { pat: P.hstripe, a: '#3fd0ff', b: '#9fe6ff', foot: '#ffd23f', acc: ['duckHat'], hideSprout: true }),

  // ---------- Epic ----------
  S('tiger', 'Tiger Stripe', 'epic', { pat: P.tiger, a: '#ff8a3d', b: '#fff1d6', c: '#1a1010', iris: '#c27a00', acc: ['catEars'], hideSprout: true }),
  S('leopard', 'Leopard Luxe', 'epic', { pat: P.spots, a: '#ffcf7a', b: '#a8642a', c: '#2b1a10', iris: '#c27a00', scale: 1.1 }),
  S('dino', 'Dino Chomp', 'epic', { pat: P.belly, a: '#6cd65a', b: '#fff3a8', foot: '#3ba84a', hand: '#6cd65a', acc: ['dinoSpikes'], hideSprout: true }),
  S('shark', 'Snack Shark', 'epic', { pat: P.belly, a: '#6f8fb8', b: '#ffffff', foot: '#4a6a90', hand: '#6f8fb8', acc: ['sharkFin'], hideSprout: true }),
  S('unicorn', 'Sparkle Unicorn', 'epic', { a: '#ffffff', glitter: 0.6, foot: '#c9a8ff', hand: '#ffd1f0', acc: ['unicornHorn'], hideSprout: true, rim: 0.5 }),
  S('devil', 'Little Devil', 'epic', { a: '#e6193c', pat: P.gradient, b: '#ff4d5e', c: '#8a0a1e', iris: '#ffd23f', foot: '#2b1a1a', hand: '#2b1a1a', acc: ['devilHorns'] }),
  S('angel', 'Cloud Angel', 'epic', { a: '#fff8fb', pat: P.gradient, b: '#ffffff', c: '#dcecff', glitter: 0.3, foot: '#ffe680', acc: ['halo'], iris: '#3a6ad9' }),
  S('wizard', 'Grand Wizard', 'epic', { pat: P.stars, a: '#3a2b8c', b: '#ffd23f', foot: '#ffd23f', acc: ['wizardHat'], hideSprout: true }),
  S('viking', 'Viking Raider', 'epic', { pat: P.belt, a: '#ffb48a', b: '#6b3a1e', c: '#ffc63a', foot: '#6b3a1e', hand: '#9a5a2e', acc: ['vikingHelmet'], hideSprout: true }),
  S('pirate', 'Captain Wobblebeard', 'epic', { pat: P.hstripe, a: '#ffffff', b: '#e6193c', foot: '#1d1d2e', acc: ['pirateHat'], hideSprout: true }),
  S('ninja', 'Shadow Ninja', 'epic', { a: '#1e1e2a', hand: '#1e1e2a', foot: '#1e1e2a', iris: '#e6193c', acc: ['ninjaBand'], hideSprout: true, rim: 0.6 }),
  S('astronaut', 'Space Cadet', 'epic', { pat: P.belt, a: '#ffffff', b: '#ff8a3d', c: '#3fd0ff', foot: '#9aa3b8', acc: ['spaceHelmet', 'antennaBall'], hideSprout: true }),
  S('robot', 'Robo-Wob', 'epic', { pat: P.belt, a: '#b8c4d8', b: '#3fd0ff', c: '#ffd23f', metal: 0.85, rough: 0.25, foot: '#7a8398', hand: '#7a8398', acc: ['robotAntenna'], hideSprout: true }),
  S('pumpkin', 'Pumpkin Patch', 'epic', { pat: P.vstripe, a: '#ff8a3d', b: '#ff7a1f', foot: '#3ba84a', hand: '#3ba84a', acc: ['pumpkinStem'], hideSprout: true, scale: 0.8 }),
  S('snowman', 'Frosty Pal', 'epic', { a: '#ffffff', hand: '#3a2b20', foot: '#3a2b20', acc: ['topHat', 'carrotNose'], hideSprout: true, glitter: 0.2 }),
  S('jolly', 'Jolly Giver', 'epic', { pat: P.belt, a: '#e6193c', b: '#1d1d2e', c: '#ffd23f', hand: '#ffffff', foot: '#1d1d2e', acc: ['santaHat'], hideSprout: true }),
  S('graduate', 'Smarty Pants', 'epic', { a: '#2b2d5c', pat: P.belly, b: '#ffffff', foot: '#1d1d2e', acc: ['gradCap', 'bowtie'], hideSprout: true }),
  S('clown', 'Honk Honk', 'epic', { pat: P.dots, a: '#ffffff', b: '#ff3d8b', foot: '#ff3344', hand: '#ffd23f', acc: ['clownNose', 'partyHat'], hideSprout: true }),
  S('gentleman', 'Gentleblob', 'epic', { pat: P.belly, a: '#2b2d5c', b: '#ffffff', foot: '#1d1d2e', acc: ['topHat', 'mustache', 'bowtie'], hideSprout: true }),
  S('sunhat', 'Beach Day', 'epic', { pat: P.hearts, a: '#ff7ab6', b: '#ffffff', foot: '#ffd23f', acc: ['strawHat', 'sunglasses'], hideSprout: true }),

  // ---------- Legendary ----------
  S('galaxy', 'Galaxy Brain', 'legendary', { pat: P.galaxy, a: '#140c38', b: '#6b3bff', c: '#3fd0ff', foot: '#3fd0ff', hand: '#c9a8ff', iris: '#3fd0ff', rim: 0.7, glitter: 0.2 }),
  S('lava', 'Molten Core', 'legendary', { pat: P.lava, a: '#2b1a1a', b: '#ff6a1a', foot: '#ff6a1a', hand: '#2b1a1a', iris: '#ff8a00', rim: 0.4 }),
  S('golden', 'Golden Champ', 'legendary', { a: '#ffc63a', metal: 1, rough: 0.18, foot: '#ffd96a', hand: '#ffffff', acc: ['crown'], hideSprout: true, glitter: 0.4, crowns: 5 }),
  S('rainbow', 'Rainbow Rocket', 'legendary', { pat: P.rainbow, foot: '#ffffff', acc: ['propeller'], hideSprout: true }),
  S('chrome', 'Chrome Dome', 'legendary', { a: '#e8ecf5', metal: 1, rough: 0.1, foot: '#2b2d5c', hand: '#2b2d5c', acc: ['sunglasses'] }),
  S('royal', 'Royal Highness', 'legendary', { pat: P.argyle, a: '#6b2bd9', b: '#ffd23f', foot: '#ffd23f', acc: ['crown'], hideSprout: true, crowns: 3 }),
  S('neon', 'Neon Rush', 'legendary', { pat: P.zigzag, a: '#14142e', b: '#39ff88', foot: '#39ff88', hand: '#ff3d8b', emis: 0.12, rim: 0.9 }),
  S('dragon', 'Tiny Dragon', 'legendary', { pat: P.scales, a: '#2bb86c', b: '#1a8a4a', c: '#ffd23f', foot: '#1a8a4a', iris: '#ffb000', acc: ['devilHorns', 'dinoSpikes'], hideSprout: true }),
  S('crystal', 'Crystal Gummy', 'legendary', { a: '#b9e6ff', glitter: 1, rough: 0.05, rim: 0.9, foot: '#ffffff', acc: ['tiara'], hideSprout: true, crowns: 2 }),
  S('aurora', 'Aurora Glow', 'legendary', { pat: P.gradient, a: '#5ef2c2', b: '#c77dff', c: '#3fd0ff', glitter: 0.5, rim: 0.8, emis: 0.05, foot: '#ffffff', acc: ['halo'] }),
];

export const SKIN_MAP = Object.fromEntries(SKINS.map((s) => [s.id, s]));

// Level reward track: skin unlocked when reaching that level
export const LEVEL_REWARDS = {
  2: 'bubblegum', 3: 'party', 4: 'bunny', 5: 'skystripe', 6: 'frog', 7: 'chef', 8: 'starry', 10: 'dino',
  12: 'ninja', 14: 'wizard', 16: 'astronaut', 18: 'shark', 20: 'galaxy', 25: 'dragon', 30: 'rainbow',
};

export function skinPrice(s) {
  if (s.crowns) return { crowns: s.crowns };
  return { coins: RARITY[s.rarity].price };
}

export function randomSkinId(exclude) {
  // bots: weighted toward commons/rares, occasional legendary
  const r = Math.random();
  const pool = SKINS.filter((s) => (r < 0.45 ? s.rarity === 'common' : r < 0.8 ? s.rarity === 'rare' : r < 0.96 ? s.rarity === 'epic' : s.rarity === 'legendary'));
  let s = pool[Math.floor(Math.random() * pool.length)];
  if (s.id === exclude) s = SKINS[Math.floor(Math.random() * SKINS.length)];
  return s.id;
}
