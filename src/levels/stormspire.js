// Storm Spire - stormy final climb: doors, seesaws, trapdoors, bubbles, swings, cannons and pistons up to the crown
import * as S from './sections.js';
import * as U from './sections3.js';

export default {
  id: 'stormspire', name: 'Storm Spire', type: 'crown', final: true, theme: 'storm', music: 'final',
  desc: 'Climb the spire through the thunderstorm. First Wobbler to grab the crown wins the show!',
  tip: 'Bubbles pop at the top - step off before they burst!',
  build(L, ctx) {
    const c = S.course(L, { side: 'stripeGY', under: 'purple', diff: 1.2, tops: ['tileGrey', 'tilePurple', 'tileBlue', 'tileYellow'], ents: ctx ? ctx.entities : undefined });
    c.signStyle = { bg: '#2a2a50', border: '#ffd23f' };
    S.start(c);
    U.doorHall(c);
    U.seesawBridge(c, 3);
    S.landing(c, 8);
    U.trapdoorHall(c, 5);
    S.landing(c, 8);
    U.crusherHall(c, 2);
    U.paintPanic(c, 4);
    S.landing(c, 8);
    U.bubbleLift(c, 6);
    U.tetherField(c, 3);
    U.swingBridge(c, 4);
    S.landing(c, 8);
    U.cannonAlley(c, 28);
    U.flipFloor(c, 4);
    S.landing(c, 6);
    U.pistonStairs(c, 7, 5);
    S.landing(c, 8);
    U.jumpRopes(c, 3);
    S.crownSummit(c, ctx);
    S.finalize(c);
    L.killY = -6;
    L.finalize();
  },
};
