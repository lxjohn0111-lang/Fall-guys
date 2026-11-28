// Frosty Peaks - snowy race: avalanche climb, ice spikes, icicle hammers, slippery rink and a ski jump
import * as S from './sections.js';
import * as T from './sections2.js';

export default {
  id: 'frosty', name: 'Frosty Peaks', type: 'race', theme: 'ice', music: 'snow',
  desc: 'Climb through the avalanche, dodge ice spikes and keep your balance on the rink!',
  tip: 'The ice rink is slippery - start turning early!',
  build(L, ctx) {
    const c = S.course(L, { side: 'stripeCW', under: 'cyan', diff: 1.08, tops: ['snow', 'tileBlue', 'tileWhite', 'tileIce'], bulb: 'bulbCyan', ents: ctx ? ctx.entities : undefined });
    S.start(c);
    T.avalancheClimb(c, 28, 5);
    S.landing(c, 8);
    T.iceSpikeField(c);
    T.icicleBridges(c, 21);
    S.landing(c, 8);
    T.iceRink(c);
    S.chute(c, 26, 5);
    S.bounceUp(c, 3.5);
    S.landing(c, 8);
    S.tiltPlates(c, 4);
    S.landing(c, 6);
    S.finish(c);
    S.finalize(c);
    L.killY = c.y - 30 > -6 ? -6 : -6;
    L.finalize();
  },
};
