// Crown Climb - long final race up to the floating crown
import * as S from './sections.js';

export default {
  id: 'crownclimb',
  name: 'Crown Climb',
  type: 'crown',
  final: true,
  theme: 'golden',
  music: 'final',
  desc: 'A marathon climb to the summit. First Wobbler to grab the crown wins the show!',
  tip: 'Climb the pedestal and jump into the crown!',
  build(L, ctx) {
    const c = S.course(L, { side: 'stripeOW', under: 'orange', diff: 1.12, ents: ctx ? ctx.entities : undefined });
    S.start(c);
    S.conveyorClimb(c, 26, 5);
    S.landing(c, 8);
    S.hammerBridges(c, 24);
    S.landing(c, 8);
    S.rollingPins(c, 24);
    S.landing(c, 8);
    S.elevators(c, 2.4);
    S.spinners(c);
    S.geysers(c);
    S.blockSlide(c, 28);
    S.turnstiles(c);
    S.landing(c, 8);
    S.bounceUp(c, 3.5);
    S.landing(c, 8);
    S.poppers(c, 18);
    S.conveyorClimb(c, 26, 4);
    S.crownSummit(c, ctx);
    S.finalize(c);
    L.killY = -6;
    L.finalize();
  },
};
