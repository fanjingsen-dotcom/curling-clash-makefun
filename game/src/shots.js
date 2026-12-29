// Deterministic screenshot scenes (?shot=aim|play|end): each stages real stones
// through the same physics the game uses, so the frame is a true render.
import { makeStone, stepStones } from './physics.js';

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function settle(state, team, angle, power, spin) {
  const stone = makeStone(team, angle, power, spin);
  state.stones.push(stone);
  let guard = 0;
  while (stepStones(state.stones, stone, false, 0) && guard++ < 2000) { /* run to rest */ }
  return stone;
}

export function stageShot(name, state) {
  const random = seededRandom(7);
  state.stones = [];
  state.end = name === 'end' ? 3 : 2;
  state.scores = { you: 3, ai: 2 };
  state.hammer = 'you';
  state.left = { you: 2, ai: 2 };
  if (name === 'aim') {
    settle(state, 'ai', 1.5, 72, 1);
    settle(state, 'you', -2.5, 74, -1);
    settle(state, 'ai', 4, 64, 1);
    state.turn = 'you';
    state.phase = 'aim';
    state.aimAngle = -1.5;
    state.aimPower = 74;
    state.spin = -1;
    state.message = 'End 2 — your draw. Drag back, release to throw. Hammer is yours 🔨';
  } else if (name === 'play') {
    settle(state, 'you', 2, 73, 1);
    settle(state, 'ai', -3, 71, -1);
    settle(state, 'ai', 5, 65, 1);
    const stone = makeStone('you', -1, 76, -1);
    state.stones.push(stone);
    for (let i = 0; i < 55; i++) stepStones(state.stones, stone, true, 0);
    state.delivered = stone;
    state.sweeping = true;
    state.turn = 'you';
    state.phase = 'sliding';
    state.message = 'Sweeping! Hold mouse / Space to brush it farther and straighter.';
  } else {
    settle(state, 'you', 1, 73, 1);
    settle(state, 'ai', -2, 72, -1);
    settle(state, 'you', 3.5, 75, -1);
    settle(state, 'ai', 6, 68, 1);
    settle(state, 'you', -4.5, 76, 1);
    settle(state, 'ai', 0.5, 92, -1);
    state.left = { you: 0, ai: 0 };
    state.turn = 'you';
    state.phase = 'over';
    state.message = 'Final — You 5 : 2 AI. 🏆 You win the match!';
    state.scores = { you: 5, ai: 2 };
  }
  void random;
  return state;
}
