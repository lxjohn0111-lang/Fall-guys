import jellyjog from './jellyjog.js';
import gears from './gears.js';
import bubble from './bubble.js';
import rollingpin from './rollingpin.js';
import cascade from './cascade.js';
import whirligig from './whirligig.js';
import starscramble from './stars.js';
import ballbash from './ballbash.js';
import meltdown from './meltdown.js';
import crownclimb from './crownclimb.js';
import royal from './royal.js';

export const LEVELS = { jellyjog, gears, bubble, rollingpin, cascade, whirligig, starscramble, ballbash, meltdown, crownclimb, royal };
export const ROUND_POOLS = {
  race: ['jellyjog', 'gears', 'bubble', 'rollingpin', 'cascade'],
  mid: ['whirligig', 'ballbash', 'starscramble'],
  final: ['meltdown', 'crownclimb', 'royal'],
};
