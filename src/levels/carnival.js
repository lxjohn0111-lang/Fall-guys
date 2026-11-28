// Carnival Chaos - night carnival race: carousel, whack mallets, bumper cars, duck pond, balloon stairs
import * as S from './sections.js';
import * as T from './sections2.js';

export default {
  id: 'carnival', name: 'Carnival Chaos', type: 'race', theme: 'carnival', music: 'carnival',
  desc: 'Ride the carousel, dodge the mallets and bumper cars, then climb the balloons!',
  tip: 'Balloon steps pop after you land - keep climbing!',
  build(L, ctx) {
    const c = S.course(L, { side: 'stripePY', under: 'purple', diff: 1.08, tops: ['tilePink', 'tileYellow', 'tileBlue', 'tilePurple'], ents: ctx ? ctx.entities : undefined });
    S.start(c);
    T.carouselSec(c);
    S.landing(c, 8);
    T.malletRow(c, 26);
    T.bumperArena(c);
    S.poppers(c, 18);
    T.orbitSec(c, 'duck');
    S.landing(c, 8);
    T.balloonStairs(c, 6);
    S.landing(c, 8);
    T.strongman(c);
    S.bounceUp(c, 3.5);
    S.landing(c, 8);
    S.finish(c);
    S.finalize(c);
    T.backdropWheel(L, -30, -4, c.z * 0.45);
    T.backdropWheel(L, 32, -2, c.z * 0.8);
    L.killY = -6;
    L.finalize();
  },
};
