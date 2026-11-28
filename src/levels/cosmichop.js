// Cosmic Hop - space race: orbiting asteroids, low gravity leaps, UFO tractor beam, space lasers
import * as S from './sections.js';
import * as T from './sections2.js';

export default {
  id: 'cosmichop', name: 'Cosmic Hop', type: 'race', theme: 'space', music: 'space',
  desc: 'Hop orbiting asteroids, float through low gravity and ride the UFO beam!',
  tip: 'Low gravity lets you jump super far!',
  build(L, ctx) {
    const c = S.course(L, { side: 'metalPanel', under: 'metalPanel', diff: 1.08, tops: ['metalPanel', 'tileNeonCyan'], bulb: 'neonCyan', ents: ctx ? ctx.entities : undefined });
    S.start(c);
    T.orbitSec(c);
    S.landing(c, 8);
    T.lowGravHop(c, 4);
    S.landing(c, 8);
    T.tractorLift(c, 7);
    T.laserField(c);
    T.meteorSec(c);
    S.elevators(c, 2.4);
    S.landing(c, 8);
    S.turnstiles(c);
    S.landing(c, 8);
    S.finish(c);
    S.finalize(c);
    L.killY = -6;
    L.finalize();
  },
};
