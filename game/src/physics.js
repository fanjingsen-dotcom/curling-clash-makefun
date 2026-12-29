// Stone motion: friction, curl from spin, sweeping, and equal-mass collisions.
import { HACK, HOUSE, SHEET, STONE_RADIUS } from './config.js';

export function makeStone(team, angleDeg, power, spin) {
  const angle = (angleDeg * Math.PI) / 180;
  const speed = 2.7 + power * 0.082;
  return {
    x: HACK.x, y: HACK.y,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    team, spin, angle: 0, trail: [], brush: [],
  };
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - HOUSE.x, stone.y - HOUSE.y);
}

/**
 * Advance every stone one frame. `sweeping` is true while the player brushes
 * the delivered stone: sweeping warms the ice, so friction drops and the
 * curl straightens — the classic reason a swept stone runs farther and truer.
 * Returns true while anything is still moving.
 */
export function stepStones(stones, delivered, sweeping, curlInput) {
  let moving = false;
  for (const stone of stones) {
    const speed = stoneSpeed(stone);
    if (speed <= 0.02) continue;
    moving = true;
    const isDelivered = stone === delivered;
    if (isDelivered && speed > 0.35) {
      const curlAccel = stone.spin * 0.0045 * (sweeping ? 0.35 : 1);
      stone.vy += curlAccel + curlInput * 0.01;
      stone.trail.push({ x: stone.x, y: stone.y });
      if (stone.trail.length > 90) stone.trail.shift();
      if (sweeping) {
        stone.brush.push({ x: stone.x + 26, y: stone.y, life: 1 });
        if (stone.brush.length > 60) stone.brush.shift();
      }
    }
    stone.x += stone.vx;
    stone.y += stone.vy;
    stone.angle += speed * 0.012 * (stone.spin || 0.4);
    const friction = isDelivered && sweeping ? 0.9882 : 0.986;
    stone.vx *= friction;
    stone.vy *= friction;
    if (stoneSpeed(stone) < 0.05) { stone.vx = 0; stone.vy = 0; }
    bounceOffBoards(stone);
  }
  collide(stones);
  for (const stone of stones) {
    for (const mark of stone.brush) mark.life -= 0.02;
    stone.brush = stone.brush.filter((mark) => mark.life > 0);
  }
  return moving;
}

function bounceOffBoards(stone) {
  const r = STONE_RADIUS;
  if (stone.y < r + 6) { stone.y = r + 6; stone.vy = Math.abs(stone.vy) * 0.5; }
  if (stone.y > SHEET.height - r - 6) { stone.y = SHEET.height - r - 6; stone.vy = -Math.abs(stone.vy) * 0.5; }
  if (stone.x > SHEET.width - r - 4) { stone.x = SHEET.width - r - 4; stone.vx = -Math.abs(stone.vx) * 0.35; }
  if (stone.x < r + 4) { stone.x = r + 4; stone.vx = Math.abs(stone.vx) * 0.35; }
}

function collide(stones) {
  const diameter = STONE_RADIUS * 2;
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i];
      const b = stones[j];
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist === 0 || dist >= diameter) continue;
      dx /= dist; dy /= dist;
      const overlap = (diameter - dist) / 2;
      a.x -= dx * overlap; a.y -= dy * overlap;
      b.x += dx * overlap; b.y += dy * overlap;
      const impulse = (a.vx - b.vx) * dx + (a.vy - b.vy) * dy;
      if (impulse > 0) {
        a.vx -= impulse * dx; a.vy -= impulse * dy;
        b.vx += impulse * dx; b.vy += impulse * dy;
      }
    }
  }
}

/** Real curling scoring: only the closest stone's team scores, one per stone inside the rival's best. */
export function scoreEnd(stones) {
  const inHouse = stones
    .filter((stone) => distanceToButton(stone) < HOUSE.radius + STONE_RADIUS)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  if (inHouse.length === 0) return { winner: null, points: 0 };
  const winner = inHouse[0].team;
  let points = 0;
  for (const stone of inHouse) {
    if (stone.team !== winner) break;
    points++;
  }
  return { winner, points };
}
