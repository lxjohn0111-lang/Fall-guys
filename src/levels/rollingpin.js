// Rolling Pin Run - race: geysers, rolling pins, turnstiles, sliding walls, elevators, hammers, conveyor
import * as S from './sections.js';

export default {
  id: 'rollingpin',
  name: 'Rolling Pin Run',
  type: 'race',
  theme: 'day',
  music: 'race',
  desc: 'Dodge geysers, run the rolling pins and time the spinning bridges!',
  tip: 'Rolling pins push you sideways - keep to the middle!',
  build(L, ctx) {
    const c = S.course(L, { side: 'stripeOW', under: 'orange', diff: 1.08, ents: ctx ? ctx.entities : undefined });
    S.start(c);
    S.geysers(c);
    S.rollingPins(c, 26);
    S.landing(c, 8);
    S.turnstiles(c);
    S.landing(c, 8);
    S.blockSlide(c, 28);
    S.elevators(c, 2.4);
    S.landing(c, 6);
    S.hammerBridges(c, 21);
    S.conveyorClimb(c, 26, 5);
    S.finish(c);
    S.finalize(c);
    L.killY = c.y - 20 < -6 ? -6 : -6;
    L.finalize();
  },
};
