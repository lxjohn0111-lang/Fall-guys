// Toybox Tumble - bright toy race: colour tiles, hopping jellies, flip tiles, rams, swings, cannons, side belts
import * as S from './sections.js';
import * as U from './sections3.js';

export default {
  id: 'toyboxtumble', name: 'Toybox Tumble', type: 'race', theme: 'toybox', music: 'points',
  desc: 'Colour tiles, hopping jellies, flip tiles and cannons - everything in the toybox is out to get you!',
  tip: 'Flip tiles shake before they turn over - step off quickly!',
  build(L, ctx) {
    const c = S.course(L, { side: 'stripePY', under: 'purple', diff: 1.06, tops: ['tilePink', 'tileYellow', 'tileBlue', 'tileLime'], ents: ctx ? ctx.entities : undefined });
    S.start(c);
    U.paintPanic(c, 4);
    S.landing(c, 8);
    U.hopperField(c, 3);
    U.flipFloor(c, 4);
    S.landing(c, 8);
    U.ramRow(c, 2);
    U.swingBridge(c, 3);
    S.landing(c, 6);
    U.cannonAlley(c, 22);
    U.beltBridge(c, 5);
    S.landing(c, 6);
    U.tetherField(c, 3);
    U.jumpRopes(c, 2);
    S.finish(c);
    S.finalize(c);
    L.killY = -6;
    L.finalize();
  },
};
