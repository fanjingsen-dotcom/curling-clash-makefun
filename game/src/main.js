// Curling Clash match flow: aim, throw, sweep, score the end, hammer passes.
import { ENDS_IN_MATCH, HACK, SHEET, STONES_PER_END } from './config.js';
import { makeStone, scoreEnd, stepStones } from './physics.js';
import { planAiShot } from './opponent.js';
import { drawSheet } from './render.js';
import { stageShot } from './shots.js';
import { playClack, playScore, playThrow } from './sound.js';

const canvas = document.getElementById('cv');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);

const state = {
  stones: [], turn: 'you', phase: 'aim', delivered: null,
  scores: { you: 0, ai: 0 }, end: 1, hammer: 'you',
  left: { you: STONES_PER_END, ai: STONES_PER_END },
  aimAngle: 0, aimPower: 72, spin: 1, sweeping: false, curlInput: 0,
  message: '',
};

function say(text) {
  state.message = text;
  $('msg').textContent = text;
}

function refreshHud() {
  $('ys').textContent = state.scores.you;
  $('as').textContent = state.scores.ai;
  $('end').textContent = state.end;
  $('yl').textContent = state.left.you;
  $('al').textContent = state.left.ai;
  $('hammer').textContent = state.hammer === 'you' ? '🔨 Hammer: You' : '🔨 Hammer: AI';
  $('throwBtn').disabled = state.phase !== 'aim' || state.turn !== 'you';
  $('av').textContent = `${state.aimAngle.toFixed(1)}°`;
  $('pv').textContent = Math.round(state.aimPower);
  $('spinBtn').textContent = state.spin < 0 ? 'Curl: ◀ in-turn (Q)' : 'Curl: out-turn ▶ (Q)';
}

function resetEnd(firstThrower) {
  state.stones = [];
  state.left = { you: STONES_PER_END, ai: STONES_PER_END };
  state.delivered = null;
  state.turn = firstThrower;
  state.phase = 'aim';
  refreshHud();
  if (state.turn === 'ai') aiTurn();
}

function restartMatch() {
  state.scores = { you: 0, ai: 0 };
  state.end = 1;
  state.hammer = 'you';
  say('End 1 — you have hammer (last stone). Drag back on the ice, release to throw.');
  resetEnd('ai');
}

function deliver(team, angle, power, spin) {
  const stone = makeStone(team, angle, power, spin);
  state.stones.push(stone);
  state.delivered = stone;
  state.phase = 'sliding';
  state.left[team]--;
  playThrow();
  refreshHud();
}

function aiTurn() {
  if (state.phase === 'over') return;
  const shot = planAiShot(state.stones);
  say(`AI calls the ${shot.call}…`);
  setTimeout(() => {
    if (state.phase !== 'over') deliver('ai', shot.angle, shot.power, shot.spin);
  }, 550);
}

function nextTurn() {
  state.delivered = null;
  state.sweeping = false;
  if (state.left.you === 0 && state.left.ai === 0) {
    finishEnd();
    return;
  }
  state.turn = state.turn === 'you' ? 'ai' : 'you';
  state.phase = 'aim';
  refreshHud();
  if (state.turn === 'ai') aiTurn();
  else say(`Your throw — ${state.left.you} stone(s) left. Q flips curl, hold mouse while sliding to sweep.`);
}

function finishEnd() {
  const { winner, points } = scoreEnd(state.stones);
  if (winner) state.scores[winner] += points;
  const label = winner
    ? `End ${state.end}: ${winner === 'you' ? 'You score' : 'AI scores'} ${points}!`
    : `End ${state.end}: blank end, no score.`;
  // Hammer goes to the team that did not score; a blank end keeps it.
  if (winner) state.hammer = winner === 'you' ? 'ai' : 'you';
  if (state.end >= ENDS_IN_MATCH) {
    state.phase = 'over';
    const { you, ai } = state.scores;
    say(`${label} Final — You ${you} : ${ai} AI. ${you > ai ? '🏆 You win the match!' : you < ai ? 'AI wins — rematch?' : 'A draw!'}`);
    playScore();
    refreshHud();
    return;
  }
  state.end++;
  say(`${label} End ${state.end} — hammer: ${state.hammer === 'you' ? 'You' : 'AI'}.`);
  playScore();
  refreshHud();
  setTimeout(() => resetEnd(state.hammer === 'you' ? 'ai' : 'you'), 1800);
}

function frame() {
  if (state.phase === 'sliding') {
    const before = state.stones.map((s) => Math.hypot(s.vx, s.vy));
    const moving = stepStones(state.stones, state.delivered, state.sweeping, state.curlInput);
    const clacked = state.stones.some((s, i) => s !== state.delivered && before[i] < 0.1 && Math.hypot(s.vx, s.vy) > 0.6);
    if (clacked) playClack();
    if (!moving) nextTurn();
  }
  drawSheet(ctx, state);
  requestAnimationFrame(frame);
}

// --- Input: drag back to aim, release to throw; hold to sweep while sliding.
let dragStart = null;
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * SHEET.width,
    y: ((event.clientY - rect.top) / rect.height) * SHEET.height,
  };
}

canvas.addEventListener('pointerdown', (event) => {
  if (state.phase === 'sliding' && state.turn === 'you') {
    state.sweeping = true;
    return;
  }
  if (state.phase === 'aim' && state.turn === 'you') dragStart = canvasPoint(event);
});
canvas.addEventListener('pointermove', (event) => {
  if (!dragStart || state.phase !== 'aim') return;
  const point = canvasPoint(event);
  const pullX = dragStart.x - point.x;
  const pullY = dragStart.y - point.y;
  state.aimPower = Math.max(30, Math.min(100, 34 + Math.hypot(pullX, pullY) / 3.2));
  state.aimAngle = Math.max(-14, Math.min(14, (-pullY / 9) + state.aimAngle * 0));
  $('angle').value = state.aimAngle;
  $('power').value = state.aimPower;
  refreshHud();
});
canvas.addEventListener('pointerup', () => {
  if (state.sweeping) state.sweeping = false;
  if (dragStart && state.phase === 'aim' && state.turn === 'you' && state.aimPower > 36) {
    say('Sliding… hold mouse or Space to sweep, A/D to bend it!');
    deliver('you', state.aimAngle, state.aimPower, state.spin);
  }
  dragStart = null;
});

$('angle').addEventListener('input', (e) => { state.aimAngle = parseFloat(e.target.value); refreshHud(); });
$('power').addEventListener('input', (e) => { state.aimPower = parseFloat(e.target.value); refreshHud(); });
$('spinBtn').addEventListener('click', () => { state.spin *= -1; refreshHud(); });
$('throwBtn').addEventListener('click', () => {
  if (state.phase === 'aim' && state.turn === 'you') {
    say('Sliding… hold mouse or Space to sweep, A/D to bend it!');
    deliver('you', state.aimAngle, state.aimPower, state.spin);
  }
});
$('restart').addEventListener('click', restartMatch);

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'arrowleft') state.aimAngle = Math.max(-14, state.aimAngle - 0.4);
  else if (key === 'arrowright') state.aimAngle = Math.min(14, state.aimAngle + 0.4);
  else if (key === 'arrowup') { state.aimPower = Math.min(100, state.aimPower + 2); event.preventDefault(); }
  else if (key === 'arrowdown') { state.aimPower = Math.max(30, state.aimPower - 2); event.preventDefault(); }
  else if (key === 'q') state.spin *= -1;
  else if (key === 'a') state.curlInput = -1;
  else if (key === 'd') state.curlInput = 1;
  else if (key === ' ') {
    event.preventDefault();
    if (state.phase === 'sliding' && state.turn === 'you') state.sweeping = true;
    else $('throwBtn').click();
    return;
  } else return;
  $('angle').value = state.aimAngle;
  $('power').value = state.aimPower;
  refreshHud();
});
document.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'a' || key === 'd') state.curlInput = 0;
  if (key === ' ') state.sweeping = false;
});

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  stageShot(shot, state);
  say(state.message);
  refreshHud();
  drawSheet(ctx, state);
} else {
  restartMatch();
  frame();
}
