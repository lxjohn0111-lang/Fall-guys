// Jungle Jam - tropical race: coconut climb, vine swings, chomper plants, river rafts, log rollers
import * as S from './sections.js';
import * as T from './sections2.js';

export default {
  id: 'junglejam', name: 'Jungle Jam', type: 'race', theme: 'jungle', music: 'jungle',
  desc: 'Swing across vines, sneak past chompers and ride the river rafts!',
  tip: 'Jump onto the vine platform when it swings close!',
  build(L, ctx) {
    const c = S.course(L, { side: 'bark', under: 'leafDark', diff: 1.08, tops: ['planks', 'grass', 'planks', 'sand'], ents: ctx ? ctx.entities : undefined });
    S.start(c);
    S.conveyorClimb(c, 26, 5, true, 14, ['coconut']);
    S.landing(c, 8);
    T.vineSwings(c, 2);
    S.landing(c, 8);
    T.chomperPath(c);
    S.bounceUp(c, 3.5);
    S.landing(c, 8);
    T.raftRiverSec(c, 22);
    S.landing(c, 8);
    S.logRollers(c, 4);
    S.landing(c, 6);
    S.finish(c);
    S.finalize(c);
    L.killY = -6;
    L.finalize();
  },
};
