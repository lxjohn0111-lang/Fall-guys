// Thunder Run - stormy race: battering rams, revolving doors, seesaws, jump ropes, trapdoors and crushers
import * as S from './sections.js';
import * as U from './sections3.js';

export default {
  id: 'thunderrun', name: 'Thunder Run', type: 'race', theme: 'storm', music: 'storm',
  desc: 'A storm is rolling in! Dash past the battering rams and revolving doors before the lightning strikes.',
  tip: 'Revolving doors only carry you forward on one side - watch which way they turn!',
  build(L, ctx) {
    const c = S.course(L, { side: 'stripeGY', under: 'purple', diff: 1.07, tops: ['tileGrey', 'tilePurple', 'tileBlue', 'tileYellow'], ents: ctx ? ctx.entities : undefined });
    c.signStyle = { bg: '#2a2a50', border: '#ffd23f' };
    S.start(c);
    U.ramRow(c, 2);
    U.doorHall(c);
    S.landing(c, 6);
    U.seesawBridge(c, 3);
    S.landing(c, 8);
    U.jumpRopes(c, 3);
    U.flipFloor(c, 4);
    S.landing(c, 6);
    U.cannonAlley(c, 24);
    U.trapdoorHall(c, 4);
    S.landing(c, 8);
    U.crusherHall(c, 2);
    S.finish(c);
    S.finalize(c);
    L.killY = -6;
    L.finalize();
  },
};
