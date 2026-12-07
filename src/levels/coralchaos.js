// Coral Chaos - undersea race: anchor tetherballs, bubble lifts, seesaws, clam trapdoors and swinging rafts
import * as S from './sections.js';
import * as U from './sections3.js';

export default {
  id: 'coralchaos', name: 'Coral Chaos', type: 'race', theme: 'ocean', music: 'ocean',
  desc: 'Ride the bubbles, balance on the seesaws and dodge the clam trapdoors under the sea!',
  tip: 'Hop onto a bubble as it rises past the ledge, then ride it to the top!',
  build(L, ctx) {
    const c = S.course(L, { side: 'stripeTW', under: 'teal', diff: 1.05, tops: ['tileSea', 'tileCoral', 'tileYellow', 'tileMint'], bulb: 'bulbCyan', ents: ctx ? ctx.entities : undefined });
    c.signStyle = { bg: '#0b5aa0', border: '#7ae0ff' };
    S.start(c);
    U.tetherField(c, 3);
    U.bubbleLift(c, 6);
    U.seesawBridge(c, 3);
    S.landing(c, 8);
    U.hopperField(c, 3);
    U.beltBridge(c, 5);
    S.landing(c, 6);
    U.trapdoorHall(c, 5);
    S.landing(c, 8);
    U.swingBridge(c, 4);
    S.landing(c, 6);
    U.flipFloor(c, 3);
    S.landing(c, 6);
    U.cannonAlley(c, 28);
    S.finish(c);
    S.finalize(c);
    L.killY = -6;
    L.finalize();
  },
};
