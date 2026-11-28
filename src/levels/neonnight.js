// Neon Night - disco race: laser floors, beat bridges, laser gates, neon sliders
import * as S from './sections.js';
import * as T from './sections2.js';

export default {
  id: 'neonnight', name: 'Neon Night', type: 'race', theme: 'neon', music: 'neon',
  desc: 'Jump the lasers, hop the beat bridges and find the open laser gate!',
  tip: 'Beat bridges blink to the music - one lane is always solid!',
  build(L, ctx) {
    const c = S.course(L, { side: 'neonDark', under: 'neonDark', diff: 1.08, tops: ['tileNeonPink', 'tileNeonCyan', 'tileNeonLime'], bulb: 'neonPink', ents: ctx ? ctx.entities : undefined });
    S.start(c);
    T.laserField(c);
    T.beatBridgeSec(c, 6);
    S.landing(c, 8);
    T.laserGates(c, 26);
    T.neonSliders(c, 3);
    S.landing(c, 8);
    S.turnstiles(c);
    S.landing(c, 8);
    T.beatBridgeSec(c, 5);
    S.landing(c, 8);
    S.finish(c);
    S.finalize(c);
    L.killY = -6;
    L.finalize();
  },
};
