import jellyjog from './jellyjog.js';
import gears from './gears.js';
import bubble from './bubble.js';
import whirligig from './whirligig.js';
import starscramble from './stars.js';
import meltdown from './meltdown.js';
import crownclimb from './crownclimb.js';

export const LEVELS = { jellyjog, gears, bubble, whirligig, starscramble, meltdown, crownclimb };
export const ROUND_POOLS = {
  race: ['jellyjog', 'gears', 'bubble'],
  mid: ['whirligig', 'starscramble'],
  final: ['meltdown', 'crownclimb'],
};
