// The game's rules and state, with no drawing and no browser in it: the turkey, the
// farmer chasing from behind, the obstacles (fences, hay bales, rolling pumpkins, the oven,
// thrown carving knives), the corn and golden feathers, the three stages (farmyard, barn,
// kitchen), distance, score, lives and the escape at 1500 m. step() advances one fixed step
// and returns what happened as bit flags, so the caller can react without the world knowing
// about screens or sound. Nothing here allocates after createWorld returns.
import {
  ESCAPE_DISTANCE, FARMER, FIELD, KIND_CORN, KIND_FENCE, KIND_FEATHER, KIND_HAY,
  KIND_KNIFE, KIND_OVEN, KIND_PUMPKIN, LIVES, METRES_PER_PX, OBSTACLE, PICKUP,
  POOL_SIZE, RUN, STAGES, TURKEY, TURKEY_X,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_FEATHER = 4;
export const EVENT_OVER = 8;
export const EVENT_SPOTTED = 16;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

/** The turkey's hit box: full height standing, low and long while sliding, and tucked
 *  (narrower) while jumping, the way a bird pulls its legs up. */
function turkeyBox(player) {
  if (player.sliding) {
    return { x: TURKEY_X, y: FIELD.groundY - TURKEY.slideHeight, width: TURKEY.width + 14, height: TURKEY.slideHeight };
  }
  if (!player.onGround) {
    return { x: TURKEY_X + 8, y: player.y, width: TURKEY.width - 16, height: TURKEY.height };
  }
  return { x: TURKEY_X, y: player.y, width: TURKEY.width, height: TURKEY.height };
}

export function createWorld(random) {
  const player = {
    y: FIELD.groundY - TURKEY.height,
    vy: 0,
    onGround: true,
    sliding: false,
    slideTimer: 0,
    invulnerable: 0,
    stumble: 0,
  };
  const obstacles = [];
  const pickups = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    obstacles.push({ active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, speed: 0, passed: false });
    pickups.push({ active: false, kind: KIND_CORN, x: 0, y: 0, width: 0, height: 0 });
  }
  const state = {
    player, obstacles, pickups,
    score: 0, lives: LIVES, stage: 1, distance: 0, speed: RUN.baseSpeed,
    farmerGap: FARMER.startGap, elapsed: 0, over: null,
    obstacleTimer: 1.2, cornTimer: 1.0, featherAt: PICKUP.featherEveryMetres,
    spotted: false, distanceAtStart: 0,
  };

  function reset() {
    player.y = FIELD.groundY - TURKEY.height;
    player.vy = 0;
    player.onGround = true;
    player.sliding = false;
    player.slideTimer = 0;
    player.invulnerable = 0;
    player.stumble = 0;
    for (const item of obstacles) item.active = false;
    for (const item of pickups) item.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.stage = 1;
    state.distance = 0;
    state.speed = RUN.baseSpeed;
    state.farmerGap = FARMER.startGap;
    state.elapsed = 0;
    state.over = null;
    state.obstacleTimer = 1.2;
    state.cornTimer = 1.0;
    state.featherAt = PICKUP.featherEveryMetres;
    state.spotted = false;
  }

  function freeObstacle() {
    for (let index = 0; index < obstacles.length; index += 1) if (!obstacles[index].active) return obstacles[index];
    return null;
  }

  function freePickup() {
    for (let index = 0; index < pickups.length; index += 1) if (!pickups[index].active) return pickups[index];
    return null;
  }

  function obstacleInterval() {
    return Math.max(
      OBSTACLE.minInterval,
      OBSTACLE.interval - OBSTACLE.intervalPerStage * (state.stage - 1),
    );
  }

  function spawnObstacle() {
    const item = freeObstacle();
    if (item === null) return;
    const roll = random();
    let kind = KIND_FENCE;
    if (state.stage === 1) kind = roll < 0.4 ? KIND_FENCE : roll < 0.75 ? KIND_HAY : KIND_PUMPKIN;
    else if (state.stage === 2) kind = roll < 0.3 ? KIND_FENCE : roll < 0.55 ? KIND_HAY : roll < 0.75 ? KIND_PUMPKIN : KIND_KNIFE;
    else kind = roll < 0.22 ? KIND_FENCE : roll < 0.4 ? KIND_HAY : roll < 0.55 ? KIND_PUMPKIN : roll < 0.8 ? KIND_KNIFE : KIND_OVEN;
    item.active = true;
    item.kind = kind;
    item.passed = false;
    item.x = FIELD.width + 40;
    if (kind === KIND_FENCE) {
      item.width = 26; item.height = 64; item.y = FIELD.groundY - 64; item.speed = 0;
    } else if (kind === KIND_HAY) {
      item.width = 72; item.height = 56; item.y = FIELD.groundY - 56; item.speed = 0;
    } else if (kind === KIND_PUMPKIN) {
      item.width = 52; item.height = 52; item.y = FIELD.groundY - 52; item.speed = OBSTACLE.pumpkinSpeed;
    } else if (kind === KIND_OVEN) {
      item.width = 92; item.height = 112; item.y = FIELD.groundY - 112; item.speed = 0;
    } else {
      // A thrown carving knife, spinning at head height: slide under it, never jump into it.
      item.width = 64; item.height = OBSTACLE.knifeHeight; item.y = FIELD.groundY - 78; item.speed = OBSTACLE.knifeSpeed;
    }
  }

  function spawnCorn() {
    const item = freePickup();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_CORN;
    item.width = PICKUP.size;
    item.height = PICKUP.size;
    item.x = FIELD.width + 40;
    // Corn sits on the ground or floats at jump height, so both running and jumping pay.
    item.y = random() < 0.5 ? FIELD.groundY - PICKUP.size - 6 : FIELD.groundY - 130;
  }

  function spawnFeather() {
    const item = freePickup();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_FEATHER;
    item.width = PICKUP.size;
    item.height = PICKUP.size;
    item.x = FIELD.width + 40;
    item.y = FIELD.groundY - 150;
  }

  /**
   * One fixed step. `action` is { jump: bool, slide: bool }. With `harmless` set (the title
   * screen's backdrop) things scroll and spawn but nothing touches the player and nothing scores.
   */
  function step(dt, action, harmless) {
    let events = 0;
    if (state.over !== null) return events;
    state.elapsed += dt;

    const stage = state.distance < STAGES[0].to ? 1 : state.distance < STAGES[1].to ? 2 : 3;
    state.stage = stage;
    const targetSpeed = Math.min(RUN.maxSpeed, RUN.baseSpeed + RUN.speedPerStage * (stage - 1));
    if (player.stumble > 0) player.stumble = Math.max(0, player.stumble - dt);
    const speed = targetSpeed * (player.stumble > 0 ? 0.55 : 1);
    state.speed = speed;

    // The turkey: jump, gravity, slide. A jump starts only from the ground.
    if (action.jump && player.onGround && !player.sliding) {
      player.vy = -TURKEY.jumpVelocity;
      player.onGround = false;
    }
    if (action.slide && player.onGround) {
      player.sliding = true;
      player.slideTimer = TURKEY.slideTime;
    }
    if (player.slideTimer > 0) {
      player.slideTimer -= dt;
      if (player.slideTimer <= 0) player.sliding = false;
    }
    if (!player.onGround) {
      player.vy += TURKEY.gravity * dt;
      player.y += player.vy * dt;
      if (player.y >= FIELD.groundY - TURKEY.height) {
        player.y = FIELD.groundY - TURKEY.height;
        player.vy = 0;
        player.onGround = true;
      }
    }
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);

    // The world scrolls; distance and score grow with it.
    const metres = speed * dt * METRES_PER_PX;
    state.distance += metres;
    if (!harmless) state.score += metres;

    // The farmer: every hit closes the gap; clean running lets him tire and fall back.
    if (!harmless) {
      state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.recoverPerSecond * dt);
      if (state.farmerGap < 130 && !state.spotted) {
        state.spotted = true;
        events |= EVENT_SPOTTED;
      } else if (state.farmerGap > 200) {
        state.spotted = false;
      }
      if (state.farmerGap <= FARMER.catchGap) {
        state.over = 'caught';
        return events | EVENT_OVER;
      }
    }

    // Spawning.
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      spawnObstacle();
      state.obstacleTimer += obstacleInterval() + random() * OBSTACLE.intervalJitter;
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCorn();
      state.cornTimer += PICKUP.cornInterval + random() * PICKUP.cornJitter;
    }
    if (state.distance >= state.featherAt) {
      spawnFeather();
      state.featherAt += PICKUP.featherEveryMetres;
    }

    const box = turkeyBox(player);

    for (let index = 0; index < obstacles.length; index += 1) {
      const item = obstacles[index];
      if (!item.active) continue;
      item.x -= (speed + item.speed) * dt;
      if (item.x + item.width < -20) {
        item.active = false;
        continue;
      }
      if (harmless) continue;
      // A thrown knife flies over a sliding turkey: only a standing turkey is hit.
      if (item.kind === KIND_KNIFE && player.sliding) continue;
      if (!overlaps(item, box)) continue;
      if (player.invulnerable > 0) continue;
      item.active = false;
      state.lives -= 1;
      state.farmerGap = Math.max(0, state.farmerGap - FARMER.gapPerHit);
      player.invulnerable = TURKEY.invulnerable;
      player.stumble = TURKEY.stumbleTime;
      events |= EVENT_HIT;
      if (state.lives <= 0 || state.farmerGap <= FARMER.catchGap) {
        state.over = 'caught';
        return events | EVENT_OVER;
      }
    }

    for (let index = 0; index < pickups.length; index += 1) {
      const item = pickups[index];
      if (!item.active) continue;
      item.x -= speed * dt;
      if (item.x + item.width < -20) {
        item.active = false;
        continue;
      }
      if (harmless || !overlaps(item, box)) continue;
      item.active = false;
      if (item.kind === KIND_CORN) {
        state.score += PICKUP.cornPoints;
        events |= EVENT_CORN;
      } else {
        state.score += PICKUP.featherPoints;
        events |= EVENT_FEATHER;
      }
    }

    if (!harmless && state.distance >= ESCAPE_DISTANCE) {
      state.over = 'escaped';
      state.score += 500;
      return events | EVENT_OVER;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
