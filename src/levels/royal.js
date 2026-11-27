// Royal Gauntlet - the long final: every obstacle in the show, then grab the crown
import * as S from './sections.js';

export default {
  id: 'royal',
  name: 'Royal Gauntlet',
  type: 'crown',
  final: true,
  theme: 'twilight',
  music: 'final',
  desc: 'The longest course in the show. First Wobbler to grab the crown wins it all!',
  tip: 'It\'s a marathon - checkpoints save your progress!',
  build(L, ctx) {
    const c = S.course(L, { side: 'stripePW', under: 'purple', diff: 1.12, ents: ctx ? ctx.entities : undefined });
    S.start(c);
    S.poppers(c, 18);
    S.sliders(c, 3);
    S.landing(c, 8);
    S.pistonAlley(c, 26);
    S.logRollers(c, 5);
    S.landing(c, 8);
    S.mushrooms(c);
    S.fanBridge(c, 18);
    S.clouds(c, 6, 4);
    S.landing(c, 8);
    S.windmills(c, 24);
    S.spinners(c);
    S.rollingPins(c, 24);
    S.landing(c, 8);
    S.geysers(c);
    S.turnstiles(c);
    S.landing(c, 8);
    S.tiltPlates(c, 4);
    S.landing(c, 8);
    S.hammerBridges(c, 21);
    S.conveyorClimb(c, 26, 5);
    S.crownSummit(c, ctx);
    S.finalize(c);
    L.killY = -6;
    L.finalize();
  },
};
