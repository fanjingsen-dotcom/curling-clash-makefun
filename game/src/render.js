// Drawing the sheet from above: ice, house, brush trail, stones, aim guide.
import { HACK, HOUSE, SHEET, STONE_RADIUS, TEAMS } from './config.js';

export function drawSheet(ctx, state) {
  drawIce(ctx);
  drawHouse(ctx);
  drawHack(ctx);
  for (const stone of state.stones) drawTrail(ctx, stone);
  if (state.phase === 'aim' && state.turn === 'you') drawAimGuide(ctx, state);
  for (const stone of state.stones) drawStone(ctx, stone);
  if (!state.delivered && state.phase !== 'over') {
    drawStone(ctx, { x: HACK.x, y: HACK.y, team: state.turn, angle: 0 });
  }
  if (state.sweeping && state.delivered) drawBrush(ctx, state.delivered);
}

function drawIce(ctx) {
  const gradient = ctx.createLinearGradient(0, 0, SHEET.width, 0);
  gradient.addColorStop(0, '#eef7ff');
  gradient.addColorStop(1, '#cfe9fb');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, SHEET.width, SHEET.height);
  ctx.strokeStyle = '#b7d6ef';
  ctx.lineWidth = 2;
  for (let x = 60; x < SHEET.width; x += 60) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, SHEET.height); ctx.stroke();
  }
  ctx.strokeStyle = '#7fb2dd';
  ctx.beginPath(); ctx.moveTo(0, HOUSE.y); ctx.lineTo(SHEET.width, HOUSE.y); ctx.stroke();
  ctx.strokeStyle = '#e05252';
  ctx.lineWidth = 4;
  for (const x of [310, HOUSE.x + HOUSE.radius]) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, SHEET.height); ctx.stroke();
  }
  ctx.fillStyle = '#33506e';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('HOG LINE', 318, 26);
  ctx.fillText('BACK LINE', HOUSE.x + HOUSE.radius + 8, 26);
}

function drawHouse(ctx) {
  const rings = [
    [HOUSE.radius, '#2f6fb4'], [112, '#ffffff'], [74, '#d63b3b'], [38, '#ffffff'], [15, '#2f6fb4'],
  ];
  for (const [radius, color] of rings) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, radius, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BUTTON', HOUSE.x, HOUSE.y - HOUSE.radius - 10);
  ctx.textAlign = 'left';
}

function drawHack(ctx) {
  ctx.fillStyle = '#33506e';
  ctx.fillRect(HACK.x - 28, HACK.y - 4, 56, 8);
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('HACK', HACK.x - 22, HACK.y + 42);
}

function drawAimGuide(ctx, state) {
  const angle = (state.aimAngle * Math.PI) / 180;
  const length = 190 + state.aimPower * 3.6;
  ctx.strokeStyle = '#e08a00';
  ctx.lineWidth = 3;
  ctx.setLineDash([9, 7]);
  ctx.beginPath();
  ctx.moveTo(HACK.x, HACK.y);
  ctx.quadraticCurveTo(
    HACK.x + Math.cos(angle) * length * 0.6,
    HACK.y + Math.sin(angle) * length * 0.6 + state.spin * 14,
    HACK.x + Math.cos(angle) * length,
    HACK.y + Math.sin(angle) * length + state.spin * 42,
  );
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#8a5a00';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText(`weight ${Math.round(state.aimPower)} · curl ${state.spin < 0 ? '◀ in' : 'out ▶'}`, HACK.x - 30, HACK.y - 46);
}

function drawTrail(ctx, stone) {
  if (stone.trail && stone.trail.length > 1) {
    ctx.strokeStyle = TEAMS[stone.team].color + '55';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(stone.trail[0].x, stone.trail[0].y);
    for (const point of stone.trail) ctx.lineTo(point.x, point.y);
    ctx.stroke();
  }
  for (const mark of stone.brush || []) {
    ctx.strokeStyle = `rgba(70,130,180,${0.5 * mark.life})`;
    ctx.lineWidth = 3;
    for (const offset of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.moveTo(mark.x - 16, mark.y + offset);
      ctx.lineTo(mark.x + 16, mark.y + offset + 6);
      ctx.stroke();
    }
  }
}

function drawBrush(ctx, stone) {
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(stone.x + 30, stone.y - 44);
  ctx.lineTo(stone.x + 30, stone.y + 10);
  ctx.stroke();
  ctx.fillStyle = '#e8b34b';
  ctx.fillRect(stone.x + 12, stone.y + 8, 38, 12);
  ctx.fillStyle = '#33506e';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('SWEEP!', stone.x + 2, stone.y - 54);
}

export function drawStone(ctx, stone) {
  const r = STONE_RADIUS;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(stone.x + 3, stone.y + 5, r, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  const granite = ctx.createRadialGradient(stone.x - 6, stone.y - 7, 3, stone.x, stone.y, r);
  granite.addColorStop(0, '#ffffff');
  granite.addColorStop(0.55, '#c9d6e2');
  granite.addColorStop(1, '#7d93a8');
  ctx.fillStyle = granite;
  ctx.beginPath(); ctx.arc(stone.x, stone.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#54687c';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = TEAMS[stone.team].color;
  ctx.beginPath(); ctx.arc(stone.x, stone.y, 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  const a = stone.angle || 0;
  ctx.beginPath();
  ctx.moveTo(stone.x - Math.cos(a) * 7, stone.y - Math.sin(a) * 7);
  ctx.lineTo(stone.x + Math.cos(a) * 7, stone.y + Math.sin(a) * 7);
  ctx.stroke();
}
