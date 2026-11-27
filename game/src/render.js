// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Autumn farm art, all flat canvas shapes: the turkey with its fan tail, the farmer
// in his straw hat chasing from behind, fences, hay bales, pumpkins, the glowing oven and
// spinning carving knives, over a farmyard that turns into a barn and then a kitchen as the
// turkey runs for the forest gate. Text that holds a number is rebuilt only when the number
// changes, so a frame allocates nothing.
import {
  ESCAPE_DISTANCE, FARMER, FIELD, FONT, KIND_CORN, KIND_FENCE, KIND_FEATHER,
  KIND_HAY, KIND_KNIFE, KIND_OVEN, KIND_PUMPKIN, LIVES, METRES_PER_PX, PALETTE,
  STAGES, TURKEY_X,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The panel's width; its height grows with its lines: room for the title, the lines and the prompt. */
const PANEL = { width: 640, top: 132, line: 32, bottom: 66 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const distanceLabel = cachedLabel('');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');
  const stageLabel = cachedLabel('');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function circle(x, y, r) {
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  /** The turkey: fan tail, brown body, head, beak and wattle; legs run with the distance. */
  function drawTurkey(player, scrollPx, sliding) {
    const cx = TURKEY_X + 32;
    const base = FIELD.groundY;
    const bodyY = player.y + 34;
    const runPhase = Math.floor(scrollPx / 18) % 2;
    const legSwing = player.onGround ? (runPhase === 0 ? 7 : -7) : 0;
    context.save();
    if (player.sliding) {
      // Low and long: a sliding turkey ducks under the knives.
      context.translate(cx, base - 18);
      context.fillStyle = PALETTE.tail[1];
      context.beginPath();
      context.ellipse(-28, -6, 26, 12, -0.4, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.turkey;
      context.beginPath();
      context.ellipse(0, 0, 40, 16, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.head;
      circle(38, -8, 9);
      context.fillStyle = PALETTE.beak;
      context.beginPath();
      context.moveTo(46, -10);
      context.lineTo(56, -6);
      context.lineTo(46, -3);
      context.closePath();
      context.fill();
      context.restore();
      return;
    }
    // Tail fan, four autumn feathers.
    for (let index = 0; index < 4; index += 1) {
      const angle = -Math.PI / 2 + (index - 1.5) * 0.42;
      const tx = cx - 26 + Math.cos(angle) * 30;
      const ty = bodyY - 6 + Math.sin(angle) * 34;
      context.fillStyle = PALETTE.tail[index];
      context.beginPath();
      context.ellipse(tx, ty, 10, 26, angle + Math.PI / 2, 0, Math.PI * 2);
      context.fill();
    }
    // Legs: short and running on the ground, tucked up while jumping.
    const legEnd = player.onGround ? base : bodyY + 24;
    context.strokeStyle = PALETTE.beak;
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(cx - 8, bodyY + 16);
    context.lineTo(cx - 8 + legSwing, legEnd);
    context.moveTo(cx + 8, bodyY + 16);
    context.lineTo(cx + 8 - legSwing, legEnd);
    context.stroke();
    // Body.
    context.fillStyle = PALETTE.turkey;
    context.beginPath();
    context.ellipse(cx, bodyY, 30, 24, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(cx - 6, bodyY + 6, 18, 14, 0, 0, Math.PI * 2);
    context.fill();
    // Head, beak, wattle, eye.
    const hx = cx + 24;
    const hy = player.y + 8;
    context.fillStyle = PALETTE.head;
    circle(hx, hy, 11);
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(hx + 8, hy - 2);
    context.lineTo(hx + 20, hy + 2);
    context.lineTo(hx + 8, hy + 6);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.wattle;
    context.beginPath();
    context.ellipse(hx + 2, hy + 12, 4, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#1c1c22';
    circle(hx + 4, hy - 3, 2);
    context.restore();
  }

  /** The farmer: straw hat, blue overalls, red shirt, running hard with a carving knife. */
  function drawFarmer(state, scrollPx) {
    const gap = state.farmerGap;
    const fx = TURKEY_X - gap - 30;
    if (fx < -90) return;
    const base = FIELD.groundY;
    const runPhase = Math.floor(scrollPx / 16) % 2;
    const legSwing = runPhase === 0 ? 9 : -9;
    const bob = runPhase === 0 ? 0 : -3;
    context.save();
    context.translate(fx, bob);
    // Legs.
    context.strokeStyle = PALETTE.farmerOveralls;
    context.lineWidth = 9;
    context.beginPath();
    context.moveTo(0, base - 52);
    context.lineTo(-8 + legSwing, base);
    context.moveTo(0, base - 52);
    context.lineTo(8 - legSwing, base);
    context.stroke();
    // Body: overalls over a red shirt.
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(-16, base - 96, 32, 46);
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(-14, base - 62, 28, 14);
    // Arm raised with the carving knife.
    context.strokeStyle = PALETTE.farmerSkin;
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(12, base - 88);
    context.lineTo(30, base - 112);
    context.stroke();
    context.save();
    context.translate(34, base - 118);
    context.rotate(-0.7);
    context.fillStyle = PALETTE.knifeHandle;
    context.fillRect(-4, 0, 8, 12);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(-6, 12);
    context.lineTo(6, 12);
    context.lineTo(0, 34);
    context.closePath();
    context.fill();
    context.restore();
    // Head and straw hat.
    context.fillStyle = PALETTE.farmerSkin;
    circle(0, base - 108, 13);
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath();
    context.ellipse(0, base - 116, 22, 6, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(-11, base - 130, 22, 12);
    // Shout when he is close.
    if (gap < 130) {
      context.fillStyle = PALETTE.danger;
      text('!', 0, base - 148, 34, PALETTE.danger, 'center');
    }
    context.restore();
  }

  function drawFence(item) {
    context.fillStyle = PALETTE.fence;
    context.fillRect(item.x, item.y, 6, item.height);
    context.fillRect(item.x + item.width - 6, item.y, 6, item.height);
    context.fillRect(item.x - 4, item.y + 10, item.width + 8, 7);
    context.fillRect(item.x - 4, item.y + 34, item.width + 8, 7);
  }

  function drawHay(item) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    context.fillStyle = PALETTE.hay;
    circle(cx, cy, item.width / 2);
    // Straw strokes across the bale.
    context.strokeStyle = '#c98f2e';
    context.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      const y = cy + i * 11;
      const half = Math.sqrt(Math.max(0, (item.width / 2 - 6) ** 2 - (i * 11) ** 2));
      context.beginPath();
      context.moveTo(cx - half, y);
      context.lineTo(cx + half, y);
      context.stroke();
    }
  }

  function drawPumpkin(item) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    context.fillStyle = PALETTE.pumpkin;
    context.beginPath();
    context.ellipse(cx, cy, item.width / 2, item.height / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#b45f16';
    context.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      context.beginPath();
      context.ellipse(cx + i * 10, cy, 8, item.height / 2 - 4, 0, 0, Math.PI * 2);
      context.stroke();
    }
    context.fillStyle = '#5a7a2e';
    context.fillRect(cx - 3, cy - item.height / 2 - 6, 6, 10);
  }

  function drawOven(item, elapsed) {
    const flicker = 0.75 + Math.sin(elapsed * 9) * 0.25;
    context.fillStyle = PALETTE.fire;
    context.globalAlpha = 0.35 * flicker;
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height, 70, 22, 0, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    context.fillStyle = PALETTE.oven;
    context.fillRect(item.x, item.y, item.width, item.height);
    context.fillStyle = PALETTE.ovenDoor;
    context.fillRect(item.x + 14, item.y + 34, item.width - 28, 46);
    context.fillStyle = PALETTE.fire;
    context.globalAlpha = flicker;
    context.fillRect(item.x + 20, item.y + 42, item.width - 40, 6);
    context.globalAlpha = 1;
    context.fillStyle = '#9a9aa5';
    context.fillRect(item.x + item.width - 18, item.y - 26, 10, 26);
    context.fillStyle = PALETTE.text;
    text('HOT', item.x + item.width / 2, item.y + 24, 18, PALETTE.text, 'center');
  }

  function drawKnife(item, elapsed) {
    context.save();
    context.translate(item.x + item.width / 2, item.y + item.height / 2);
    context.rotate(elapsed * 9);
    context.fillStyle = PALETTE.knifeHandle;
    context.fillRect(-item.width / 2, -4, 14, 8);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(-item.width / 2 + 14, -6);
    context.lineTo(item.width / 2, 0);
    context.lineTo(-item.width / 2 + 14, 6);
    context.closePath();
    context.fill();
    context.restore();
  }

  function drawCorn(item) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    context.fillStyle = '#7a9a3a';
    context.beginPath();
    context.moveTo(cx - 12, cy + 12);
    context.lineTo(cx - 18, cy + 20);
    context.lineTo(cx - 4, cy + 14);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.corn;
    context.beginPath();
    context.ellipse(cx, cy, 9, 13, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#d9a92e';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(cx - 5, cy - 10);
    context.lineTo(cx - 5, cy + 10);
    context.moveTo(cx + 5, cy - 10);
    context.lineTo(cx + 5, cy + 10);
    context.stroke();
  }

  function drawFeather(item, elapsed) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2 + Math.sin(elapsed * 4) * 4;
    context.fillStyle = PALETTE.feather;
    context.beginPath();
    context.ellipse(cx, cy, 8, 14, 0.3, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#c9a227';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(cx, cy - 12);
    context.lineTo(cx, cy + 14);
    context.stroke();
  }

  function drawBackdrop(state) {
    const stage = state.stage;
    const scrollPx = state.distance / METRES_PER_PX;
    const sky = stage === 1 ? PALETTE.skyTop : stage === 2 ? '#e08a3c' : '#c96f4a';
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, sky);
    gradient.addColorStop(1, PALETTE.skyBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Sun and drifting clouds.
    context.fillStyle = PALETTE.sun;
    circle(1120, 96, 44);
    context.fillStyle = PALETTE.cloud;
    for (let i = 0; i < 3; i += 1) {
      const cx = ((i * 430 + 200 - scrollPx * 0.08) % 1500 + 1500) % 1500 - 110;
      const cy = 70 + i * 52;
      context.beginPath();
      context.ellipse(cx, cy, 62, 18, 0, 0, Math.PI * 2);
      context.ellipse(cx + 34, cy + 6, 44, 14, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Rolling hills.
    context.fillStyle = PALETTE.hillFar;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 40) {
      const wx = x + scrollPx * 0.2;
      context.lineTo(x, FIELD.groundY - 90 - Math.sin(wx * 0.004) * 46);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();
    if (stage === 1) {
      // The farmhouse barn, far off, and a fence line.
      const bx = 900 - ((scrollPx * 0.35) % 1600);
      context.fillStyle = PALETTE.barn;
      context.fillRect(bx, FIELD.groundY - 150, 150, 90);
      context.fillStyle = PALETTE.barnRoof;
      context.beginPath();
      context.moveTo(bx - 10, FIELD.groundY - 150);
      context.lineTo(bx + 75, FIELD.groundY - 200);
      context.lineTo(bx + 160, FIELD.groundY - 150);
      context.closePath();
      context.fill();
      context.fillStyle = '#5a2318';
      context.fillRect(bx + 58, FIELD.groundY - 96, 34, 36);
    } else if (stage === 2) {
      // Inside the barn yard: a big barn wall and stacked hay.
      context.fillStyle = PALETTE.barn;
      context.fillRect(0, FIELD.groundY - 220, FIELD.width, 220);
      context.fillStyle = PALETTE.barnRoof;
      context.fillRect(0, FIELD.groundY - 232, FIELD.width, 14);
      context.fillStyle = '#5a2318';
      for (let x = 60; x < FIELD.width; x += 220) {
        context.fillRect(x, FIELD.groundY - 180, 60, 60);
      }
      context.fillStyle = PALETTE.hay;
      circle(1120, FIELD.groundY - 40, 46);
      circle(150, FIELD.groundY - 30, 34);
    } else {
      // The kitchen: tiled wall, a window on the farm, hanging pots, a table.
      context.fillStyle = '#e8d5b5';
      context.fillRect(0, 0, FIELD.width, FIELD.groundY);
      context.strokeStyle = '#c9b18a';
      context.lineWidth = 2;
      for (let y = 40; y < FIELD.groundY; y += 56) {
        context.beginPath();
        context.moveTo(0, y);
        context.lineTo(FIELD.width, y);
        context.stroke();
      }
      context.fillStyle = '#7a9cc6';
      context.fillRect(90, 90, 220, 160);
      context.fillStyle = '#f7d08a';
      context.fillRect(106, 106, 188, 128);
      context.fillStyle = '#c98a4b';
      circle(200, 170, 34);
      // Hanging pots with handles, and a shelf of jars and a cookbook.
      context.fillStyle = '#3d3d46';
      for (let i = 0; i < 3; i += 1) {
        circle(980 + i * 90, 120, 26);
        context.fillStyle = '#3d3d46';
        context.fillRect(972 + i * 90, 88, 16, 8);
      }
      context.fillStyle = '#8a5a30';
      context.fillRect(420, 330, 420, 14);
      const jarColors = ['#c96f4a', '#7ba05b', '#d9b23c', '#a05b7a'];
      for (let i = 0; i < 4; i += 1) {
        context.fillStyle = jarColors[i];
        context.fillRect(450 + i * 95, 282, 52, 48);
        context.fillStyle = '#5a3a28';
        context.fillRect(462 + i * 95, 272, 28, 10);
      }
      context.fillStyle = '#a03d2d';
      context.fillRect(700, 300, 60, 30);
      // A rug on the floor.
      context.fillStyle = '#a03d2d';
      context.fillRect(480, FIELD.groundY - 46, 320, 46);
      context.fillStyle = '#d9b23c';
      context.fillRect(500, FIELD.groundY - 36, 280, 26);
      context.fillStyle = '#8a5a30';
      context.fillRect(0, FIELD.groundY - 90, FIELD.width, 16);
    }
    // Ground.
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = PALETTE.groundTop;
    context.fillRect(0, FIELD.groundY, FIELD.width, 10);
    // Grass tufts scrolling past, and the forest gate when the escape is near.
    context.fillStyle = PALETTE.grass;
    for (let x = 0; x < FIELD.width; x += 90) {
      const wx = ((x - scrollPx) % 1260 + 1260) % 1260;
      context.fillRect(wx, FIELD.groundY + 26, 4, 12);
      context.fillRect(wx + 8, FIELD.groundY + 30, 4, 9);
    }
    const gateX = (ESCAPE_DISTANCE / METRES_PER_PX - scrollPx) + TURKEY_X;
    if (gateX > -100 && gateX < FIELD.width + 100) {
      context.fillStyle = '#4a6b2e';
      context.fillRect(gateX - 70, FIELD.groundY - 150, 16, 150);
      context.fillRect(gateX + 54, FIELD.groundY - 150, 16, 150);
      context.fillStyle = '#6b8f3e';
      context.fillRect(gateX - 70, FIELD.groundY - 158, 156, 16);
      text('FOREST', gateX, FIELD.groundY - 168, 22, PALETTE.good, 'center');
    }
  }

  function drawField(state) {
    drawBackdrop(state);
    const scrollPx = state.distance / METRES_PER_PX;
    const items = state.obstacles;
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      if (item.kind === KIND_FENCE) drawFence(item);
      else if (item.kind === KIND_HAY) drawHay(item);
      else if (item.kind === KIND_PUMPKIN) drawPumpkin(item);
      else if (item.kind === KIND_OVEN) drawOven(item, state.elapsed);
      else drawKnife(item, state.elapsed);
    }
    for (let index = 0; index < state.pickups.length; index += 1) {
      const item = state.pickups[index];
      if (!item.active) continue;
      if (item.kind === KIND_CORN) drawCorn(item);
      else drawFeather(item, state.elapsed);
    }
    drawFarmer(state, scrollPx);
    const player = state.player;
    if (player.invulnerable === 0 || Math.floor(player.invulnerable * 10) % 2 === 1) {
      drawTurkey(player, scrollPx, player.sliding);
    }
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(scoreLabel(Math.floor(state.score)), 24, 18, 28, PALETTE.text, 'left');
    text(distanceLabel(`${Math.floor(state.distance)} m / 1500 m`), FIELD.width / 2, 18, 28, PALETTE.text, 'center');
    text(stageLabel(STAGES[state.stage - 1].name), FIELD.width - 24, 88, 20, PALETTE.muted, 'right');
    // Lives as little turkeys.
    for (let life = 0; life < LIVES; life += 1) {
      const x = FIELD.width - 24 - (LIVES - life) * 34;
      context.fillStyle = life < state.lives ? PALETTE.wattle : '#5a3a28';
      circle(x, 30, 11);
      context.fillStyle = life < state.lives ? PALETTE.turkey : '#5a3a28';
      circle(x, 36, 8);
    }
    // Farmer gap bar: how close the farmer is, with its label above it.
    const barW = 220;
    const barX = 24;
    const barY = 56;
    const closeness = 1 - (state.farmerGap - FARMER.catchGap) / (FARMER.maxGap - FARMER.catchGap);
    text('FARMER', barX, barY - 8, 15, closeness > 0.7 ? PALETTE.danger : PALETTE.muted, 'left');
    context.fillStyle = 'rgba(43,26,18,0.65)';
    context.fillRect(barX, barY, barW, 14);
    context.fillStyle = closeness > 0.7 ? PALETTE.danger : PALETTE.fire;
    context.fillRect(barX, barY, barW * Math.max(0, Math.min(1, closeness)), 14);
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 74, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 36, 23, PALETTE.corn, 'center');
  }

  const TITLE_LINES = [
    'Thanksgiving is coming. The farmer is coming faster.',
    'Jump the fences, hay and the oven. Slide under the knives.',
    'Grab corn and golden feathers. Reach the forest gate at 1500 m.',
    'Space / click to jump · ↓ to slide · P pause · M sound',
    '',
  ];
  const PAUSED_LINES = ['The farmer is catching his breath too.'];
  const CAUGHT_LINES = ['', '', 'The farmer caught up. Dinner is served.'];
  const ESCAPED_LINES = ['', '', 'You made it to the forest. Happy Thanksgiving!'];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('GOBBLE DASH', TITLE_LINES, 'Press Space or click to run for it');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to keep running');
    else if (screen === SCREEN_OVER) {
      if (state.over === 'escaped') {
        ESCAPED_LINES[0] = finalLabel(Math.floor(state.score));
        ESCAPED_LINES[1] = bestLabel(best);
        drawPanel('ESCAPED!', ESCAPED_LINES, 'Press Space or click to run again');
      } else {
        CAUGHT_LINES[0] = finalLabel(Math.floor(state.score));
        CAUGHT_LINES[1] = `Distance ${Math.floor(state.distance)} m of 1500 m · ${bestLabel(best)}`;
        drawPanel('CAUGHT FOR DINNER', CAUGHT_LINES, 'Press Space or click to try again');
      }
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
