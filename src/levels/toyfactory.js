// Toy Factory - race: treadmills, crushers, flip tiles, side belts, piston stairs and jump ropes
import * as S from './sections.js';
import * as U from './sections3.js';

export default {
  id: 'toyfactory', name: 'Toy Factory', type: 'race', theme: 'factory', music: 'factory',
  desc: 'Run the treadmills, dodge the crushers and hop the piston stairs through the toy factory!',
  tip: 'Crushers rest on the floor for a moment - run under them as they lift!',
  build(L, ctx) {
    const c = S.course(L, { side: 'stripeGY', under: 'navy', diff: 1.06, tops: ['tileGrey', 'tileYellow', 'tileOrange', 'tileBlue'], ents: ctx ? ctx.entities : undefined });
    S.start(c);
    U.treadmillRun(c, 4);
    S.landing(c, 8);
    U.crusherHall(c, 3);
    S.landing(c, 6);
    U.flipFloor(c, 4);
    S.landing(c, 8);
    U.ramRow(c, 2);
    U.beltBridge(c, 6);
    S.landing(c, 6);
    U.pistonStairs(c, 7, 5);
    S.landing(c, 8);
    U.trapdoorHall(c, 4);
    S.landing(c, 6);
    U.jumpRopes(c, 3);
    S.finish(c);
    S.finalize(c);
    L.killY = -6;
    L.finalize();
  },
};
