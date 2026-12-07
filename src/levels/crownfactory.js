// Crown Factory - long final through the factory floor, ending at the crown on top of the press
import * as S from './sections.js';
import * as U from './sections3.js';

export default {
  id: 'crownfactory', name: 'Crown Factory', type: 'crown', final: true, theme: 'factory', music: 'final',
  desc: 'The whole factory is switched on! Survive every machine and grab the crown at the top.',
  tip: 'Checkpoints save your progress - keep pushing!',
  build(L, ctx) {
    const c = S.course(L, { side: 'stripeGY', under: 'navy', diff: 1.2, tops: ['tileGrey', 'tileYellow', 'tileOrange', 'tileBlue'], ents: ctx ? ctx.entities : undefined });
    S.start(c);
    U.treadmillRun(c, 3);
    S.landing(c, 6);
    U.crusherHall(c, 3);
    U.flipFloor(c, 4);
    S.landing(c, 8);
    U.pistonStairs(c, 7, 5);
    S.landing(c, 8);
    U.ramRow(c, 2);
    U.beltBridge(c, 6);
    S.landing(c, 8);
    U.paintPanic(c, 4);
    S.landing(c, 6);
    U.flipperAlley(c, 3);
    U.jumpRopes(c, 3);
    U.trapdoorHall(c, 4);
    S.landing(c, 6);
    S.conveyorClimb(c, 26, 4);
    S.crownSummit(c, ctx);
    S.finalize(c);
    L.killY = -6;
    L.finalize();
  },
};
