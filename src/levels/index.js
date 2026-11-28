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
import whirligig from './whirligig.js';
import starscramble from './stars.js';
import ballbash from './ballbash.js';
import risingtide from './risingtide.js';
import spotlight from './spotlight.js';
import meltdown from './meltdown.js';
import crownclimb from './crownclimb.js';
import royal from './royal.js';
import meteorsummit from './meteorsummit.js';

export const LEVELS = {
  jellyjog, gears, bubble, rollingpin, cascade, frosty, neonnight, lavarush, junglejam, cosmichop, carnival,
  whirligig, starscramble, ballbash, risingtide, spotlight, meltdown, crownclimb, royal, meteorsummit,
};
export const ROUND_POOLS = {
  race: ['jellyjog', 'gears', 'bubble', 'rollingpin', 'cascade', 'frosty', 'neonnight', 'lavarush', 'junglejam', 'cosmichop', 'carnival'],
  mid: ['whirligig', 'ballbash', 'starscramble', 'risingtide', 'spotlight'],
  final: ['meltdown', 'crownclimb', 'royal', 'meteorsummit'],
};
