// Pinball Palace - race through a giant arcade table: flippers, hoppers, tetherballs, cannons and swings
import * as S from './sections.js';
import * as U from './sections3.js';

export default {
  id: 'pinball', name: 'Pinball Palace', type: 'race', theme: 'arcade', music: 'arcade',
  desc: 'Squeeze past the flippers, dodge the hopping jellies and cannonballs on a giant pinball table!',
  tip: 'Flippers flash red right before they swat - stay in the middle!',
  build(L, ctx) {
    const c = S.course(L, { side: 'neonDark', under: 'neonDark', diff: 1.06, tops: ['tileNeonPink', 'tileNeonCyan', 'tileNeonLime'], bulb: 'neonCyan', ents: ctx ? ctx.entities : undefined });
    c.signStyle = { bg: '#1a1238', border: '#ff3df0' };
    S.start(c);
    U.flipperAlley(c, 3);
    S.landing(c, 6);
    U.hopperField(c, 3);
    S.bounceUp(c, 3.5);
    S.landing(c, 8);
    U.tetherField(c, 3);
    U.cannonAlley(c, 28);
    U.swingBridge(c, 4);
    S.landing(c, 8);
    U.ramRow(c, 2);
    U.flipFloor(c, 3);
    S.landing(c, 6);
    U.flipperAlley(c, 2);
    S.finish(c);
    S.finalize(c);
    L.killY = -6;
    L.finalize();
  },
};
