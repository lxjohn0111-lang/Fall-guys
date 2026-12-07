import jellyjog from './jellyjog.js';
import gears from './gears.js';
import bubble from './bubble.js';
import rollingpin from './rollingpin.js';
import cascade from './cascade.js';
import frosty from './frosty.js';
import neonnight from './neonnight.js';
import lavarush from './lavarush.js';
import junglejam from './junglejam.js';
import cosmichop from './cosmichop.js';
import carnival from './carnival.js';
import toyfactory from './toyfactory.js';
import pinball from './pinball.js';
import coralchaos from './coralchaos.js';
import thunderrun from './thunderrun.js';
import bakeoff from './bakeoff.js';
import toyboxtumble from './toyboxtumble.js';
import whirligig from './whirligig.js';
import starscramble from './stars.js';
import ballbash from './ballbash.js';
import risingtide from './risingtide.js';
import spotlight from './spotlight.js';
import trapdoortumble from './trapdoortumble.js';
import colorclash from './colorclash.js';
import meltdown from './meltdown.js';
import crownclimb from './crownclimb.js';
import royal from './royal.js';
import meteorsummit from './meteorsummit.js';
import crownfactory from './crownfactory.js';
import stormspire from './stormspire.js';

export const LEVELS = {
  jellyjog, gears, bubble, rollingpin, cascade, frosty, neonnight, lavarush, junglejam, cosmichop, carnival,
  toyfactory, pinball, coralchaos, thunderrun, bakeoff, toyboxtumble,
  whirligig, starscramble, ballbash, risingtide, spotlight, trapdoortumble, colorclash,
  meltdown, crownclimb, royal, meteorsummit, crownfactory, stormspire,
};
export const ROUND_POOLS = {
  race: ['jellyjog', 'gears', 'bubble', 'rollingpin', 'cascade', 'frosty', 'neonnight', 'lavarush', 'junglejam', 'cosmichop', 'carnival',
    'toyfactory', 'pinball', 'coralchaos', 'thunderrun', 'bakeoff', 'toyboxtumble'],
  // round 2 can also be a points game
  points: ['starscramble', 'spotlight'],
  mid: ['whirligig', 'ballbash', 'starscramble', 'risingtide', 'spotlight', 'trapdoortumble', 'colorclash'],
  final: ['meltdown', 'crownclimb', 'royal', 'meteorsummit', 'crownfactory', 'stormspire'],
};
