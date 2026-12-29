// The AI skip: draws to the button, guards a lead, or calls the takeout.
import { HACK, HOUSE } from './config.js';
import { distanceToButton } from './physics.js';

export function planAiShot(stones, random = Math.random) {
  const mine = stones.filter((s) => s.team === 'ai');
  const yours = stones.filter((s) => s.team === 'you');
  const best = (list) => [...list].sort((a, b) => distanceToButton(a) - distanceToButton(b))[0];
  const yourBest = best(yours);
  const myBest = best(mine);
  let targetX = HOUSE.x + (random() * 50 - 25);
  let targetY = HOUSE.y + (random() * 60 - 30);
  let power = 68 + random() * 8;
  let call = 'draw';
  if (yourBest && distanceToButton(yourBest) < 95 && random() < 0.55) {
    targetX = yourBest.x; targetY = yourBest.y;
    power = 88 + random() * 10;
    call = 'takeout';
  } else if (myBest && yourBest && distanceToButton(myBest) < distanceToButton(yourBest)) {
    power = 60 + random() * 7;
    targetY = HOUSE.y + (random() < 0.5 ? -70 : 70);
    call = 'guard';
  }
  const angle = (Math.atan2(targetY - HACK.y, targetX - HACK.x) * 180) / Math.PI + (random() * 1.6 - 0.8);
  const spin = random() < 0.5 ? -1 : 1;
  return { angle, power, spin, call };
}
