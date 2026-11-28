// Lava Rush - volcano race: meteor showers, sinking pillars, fire bars, lava geysers, boulder climb
import * as S from './sections.js';
import * as T from './sections2.js';

export default {
  id: 'lavarush', name: 'Lava Rush', type: 'race', theme: 'lava', music: 'lava',
  desc: 'Watch the sky for meteors, hop the sinking pillars and dodge the fire bars!',
  tip: 'Red rings show where meteors will land!',
  build(L, ctx) {
    const c = S.course(L, { side: 'basaltPlain', under: 'basaltPlain', diff: 1.08, tops: ['basalt'], bulb: 'lavaGlow', ents: ctx ? ctx.entities : undefined });
    S.start(c);
    T.meteorSec(c);
    T.pillarHop(c, 5);
    S.landing(c, 8);
    T.fireBarField(c);
    S.geysers(c, 24, 20, ['#ff5a10', '#ff8a1a', '#ffb030', '#ff3a00']);
    S.rollingPins(c, 24);
    S.landing(c, 8);
    S.conveyorClimb(c, 26, 5, true, 14, ['basaltPlain']);
    T.meteorSec(c);
    S.finish(c);
    S.finalize(c);
    L.killY = -6;
    L.finalize();
  },
};
