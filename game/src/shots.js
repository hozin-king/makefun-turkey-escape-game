// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the real rules
// forward from a fresh world for a fixed time or distance, steered by a simple autopilot
// (jump the fences, hay, pumpkins and ovens; slide under the thrown knives; chase the corn),
// so the frame is what a short game really looks like and the same seed always gives the
// same frame.
import { KIND_KNIFE, STEP, TURKEY_X } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 600;
const KITCHEN_DISTANCE = 1050;
/** How far ahead, in px, the autopilot jumps: the play pilot times it and keeps its lives. */
const JUMP_GAP_PLAY = 150;
const JUMP_GAP_END = 60;

/** The nearest obstacle ahead of the turkey, or null. */
function nearestObstacle(state) {
  let nearest = null;
  for (let index = 0; index < state.obstacles.length; index += 1) {
    const item = state.obstacles[index];
    if (!item.active || item.x + item.width < TURKEY_X) continue;
    if (nearest === null || item.x < nearest.x) nearest = item;
  }
  return nearest;
}

/** Jump what must be jumped, slide under the knives, and run on. */
function autopilot(state, jumpGap) {
  const player = state.player;
  const obstacle = nearestObstacle(state);
  if (obstacle === null) return { jump: false, slide: false };
  const gap = obstacle.x - (TURKEY_X + 64);
  if (gap > jumpGap + 130) return { jump: false, slide: false };
  if (obstacle.kind === KIND_KNIFE) {
    return { jump: false, slide: player.onGround };
  }
  return { jump: player.onGround && gap < jumpGap, slide: false };
}

/**
 * Set `world` to the named scene (start, play, kitchen or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, { jump: false, slide: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'kitchen') {
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      world.step(STEP, autopilot(world.state, JUMP_GAP_PLAY), false);
      if (world.state.distance >= KITCHEN_DISTANCE || world.state.over !== null) break;
    }
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const jumpGap = name === 'end' ? JUMP_GAP_END : JUMP_GAP_PLAY;
  for (let index = 0; index < limit / STEP; index += 1) {
    if (world.step(STEP, autopilot(world.state, jumpGap), false) & EVENT_OVER) break;
  }
  const over = world.state.over !== null;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
}
