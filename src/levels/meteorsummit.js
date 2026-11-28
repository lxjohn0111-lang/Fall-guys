// Meteor Summit - long volcano final: race up through meteors and fire to grab the crown
import * as S from './sections.js';
import * as T from './sections2.js';

export default {
  id: 'meteorsummit', name: 'Meteor Summit', type: 'crown', final: true, theme: 'lava', music: 'final',
  desc: 'Climb the erupting volcano through meteors, fire bars and lava geysers. First to the crown wins!',
  tip: 'Pillars sink in lava - don\'t stand still!',
  build(L, ctx) {
    const c = S.course(L, { side: 'basaltPlain', under: 'basaltPlain', diff: 1.12, tops: ['basalt'], bulb: 'lavaGlow', ents: ctx ? ctx.entities : undefined });
    S.start(c);
    T.meteorSec(c);
    T.pillarHop(c, 5);
    S.landing(c, 8);
    T.fireBarField(c);
    S.conveyorClimb(c, 26, 5, true, 14, ['basaltPlain']);
    S.landing(c, 8);
    S.geysers(c, 24, 20, ['#ff5a10', '#ff8a1a', '#ffb030', '#ff3a00']);
    S.hammerBridges(c, 24);
    S.landing(c, 8);
    S.rollingPins(c, 24);
    S.landing(c, 8);
    T.meteorSec(c);
    S.elevators(c, 2.4);
    S.spinners(c);
    S.bounceUp(c, 3.5);
    S.landing(c, 8);
    T.pillarHop(c, 4);
    S.landing(c, 8);
    S.conveyorClimb(c, 26, 4, true, 14, ['basaltPlain']);
    S.crownSummit(c, ctx);
    S.finalize(c);
    L.killY = -6;
    L.finalize();
  },
};
