// Bake-Off Dash - bakery race over a chocolate sea: belts, dough presses, sprinkle colour tiles, whisk doors
import * as S from './sections.js';
import * as U from './sections3.js';

export default {
  id: 'bakeoff', name: 'Bake-Off Dash', type: 'race', theme: 'bakery', music: 'bakery',
  desc: 'Race through the bakery: dodge the dough presses and stand on the right sprinkle colour!',
  tip: 'Watch the glowing cube - only that colour stays up!',
  build(L, ctx) {
    const c = S.course(L, { side: 'stripeCC', under: 'choco', diff: 1.05, tops: ['tileCream', 'tilePink', 'tileChoco', 'tileYellow'], bulb: 'bulbPink', ents: ctx ? ctx.entities : undefined });
    c.signStyle = { bg: '#8a5030', border: '#ffd1e8' };
    S.start(c);
    U.treadmillRun(c, 3);
    S.landing(c, 6);
    U.crusherHall(c, 2);
    U.paintPanic(c, 4);
    S.landing(c, 8);
    U.flipperAlley(c, 2);
    U.doorHall(c);
    U.hopperField(c, 3);
    U.pistonStairs(c, 6, 4.5);
    S.landing(c, 8);
    U.beltBridge(c, 5);
    S.landing(c, 6);
    U.jumpRopes(c, 2);
    S.finish(c);
    S.finalize(c);
    L.killY = -6;
    L.finalize();
  },
};
