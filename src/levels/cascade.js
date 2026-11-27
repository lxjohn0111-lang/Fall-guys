// Candy Cascade - race: slide down slippery chutes, then fight back up to the finish
import * as S from './sections.js';

export default {
  id: 'cascade',
  name: 'Candy Cascade',
  type: 'race',
  theme: 'pastel',
  music: 'race',
  desc: 'Slide down the slippery chutes, survive the spinners and climb back up!',
  tip: 'Chutes are slippery - steer early to miss the bumpers!',
  build(L, ctx) {
    const c = S.course(L, { y: 12, side: 'stripeCW', under: 'cyan', diff: 1.08, ents: ctx ? ctx.entities : undefined });
    S.start(c);
    S.chute(c, 30, 6);
    S.spinners(c);
    S.clouds(c, 6, 4);
    S.landing(c, 8);
    S.chute(c, 26, 6);
    S.pistonAlley(c, 26);
    S.bounceUp(c, 3.5);
    S.landing(c, 6);
    S.windmills(c, 24);
    S.tiltPlates(c, 4);
    S.landing(c, 6);
    S.logRollers(c, 4);
    S.finish(c);
    S.finalize(c);
    L.killY = -6;
    L.finalize();
  },
};
