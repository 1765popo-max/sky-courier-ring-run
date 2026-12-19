// Cockpit HUD: tapes, compass, attitude ball, gauges, mission banner, minimap.
const F = '"Segoe UI",system-ui,sans-serif';
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,18,30,0.62)';
  ctx.strokeStyle = 'rgba(140,220,255,0.45)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
}
export function drawHud(ctx, W, H, p, game) {
  const knots = Math.round(p.speed * 1.944);
  const altFt = Math.round(Math.max(0, p.y - 42) * 3.281);
  const hdgDeg = ((p.hdg * 180 / Math.PI) % 360 + 360) % 360;
  ctx.save();
  // speed tape (left) and altitude tape (right)
  tape(ctx, 26, H * 0.30, 86, H * 0.42, knots, 10, 6, 'KT', '#7fe3ff');
  tape(ctx, W - 112, H * 0.30, 86, H * 0.42, altFt, 100, 5, 'FT', '#ffd23c');
  // compass strip
  panel(ctx, W / 2 - 230, 18, 460, 46);
  ctx.save(); ctx.beginPath(); ctx.rect(W / 2 - 222, 22, 444, 38); ctx.clip();
  ctx.font = `bold 17px ${F}`; ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 10) {
    const deg = ((Math.round(hdgDeg / 10) * 10 + d) % 360 + 360) % 360;
    const x = W / 2 + (deg - hdgDeg + (Math.abs(deg - hdgDeg) > 180 ? (deg > hdgDeg ? -360 : 360) : 0)) * 3.4;
    const label = deg === 0 ? 'N' : deg === 90 ? 'E' : deg === 180 ? 'S' : deg === 270 ? 'W' : String(deg / 10).padStart(2, '0');
    ctx.fillStyle = deg % 90 === 0 ? '#ffd23c' : '#cfe9ff';
    ctx.fillText(label, x, 46);
    ctx.fillRect(x - 1, 50, 2, 7);
  }
  ctx.restore();
  ctx.fillStyle = '#ffc93c';
  ctx.beginPath(); ctx.moveTo(W / 2 - 8, 16); ctx.lineTo(W / 2 + 8, 16); ctx.lineTo(W / 2, 28); ctx.closePath(); ctx.fill();
  ctx.font = `bold 15px ${F}`; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
  ctx.fillText(`${String(Math.round(hdgDeg)).padStart(3, '0')}°`, W / 2, 82);
  // attitude ball + gauges, bottom centre console
  panel(ctx, W / 2 - 300, H - 128, 600, 112);
  attitude(ctx, W / 2 - 218, H - 72, 46, p);
  gauge(ctx, W / 2 - 96, H - 72, 40, p.throttle, 'THR', '#7fe3ff');
  gauge(ctx, W / 2 + 8, H - 72, 40, p.fuel / 100, 'FUEL', p.fuel < 25 ? '#ff5a4e' : '#8fe388');
  gauge(ctx, W / 2 + 112, H - 72, 40, 1 - p.damage / 100, 'HULL', '#ffd23c');
  ctx.fillStyle = '#cfe9ff'; ctx.font = `600 15px ${F}`; ctx.textAlign = 'left';
  ctx.fillText(`V/S ${p.vy >= 0 ? '+' : ''}${Math.round(p.vy * 196.85)} fpm`, W / 2 + 178, H - 92);
  ctx.fillText(`AGL ${Math.max(0, Math.round(p.agl || 0))} m`, W / 2 + 178, H - 66);
  ctx.fillText(game.wind ? `WIND ${game.wind > 0 ? '→' : '←'} ${Math.abs(game.wind)} kt` : 'WIND CALM', W / 2 + 178, H - 40);
  // mission banner
  panel(ctx, 26, 18, 360, 86);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd23c'; ctx.font = `bold 19px ${F}`;
  ctx.fillText(game.mission.name.toUpperCase(), 44, 48);
  ctx.fillStyle = '#eaf6ff'; ctx.font = `600 16px ${F}`;
  ctx.fillText(game.objective, 44, 74);
  ctx.fillStyle = '#9fd0f2'; ctx.font = `15px ${F}`;
  ctx.fillText(`Rings ${game.nextRing}/${game.mission.rings.length}   Time ${fmtTime(game.time)}   Score ${game.score}`, 44, 96);
  minimap(ctx, W - 196, 18, 170, p, game);
  if (p.stall) banner(ctx, W, H, 'STALL — NOSE DOWN, ADD POWER', '#ff5a4e');
  else if (p.fuel < 18 && p.airborne) banner(ctx, W, H, 'LOW FUEL — HEAD HOME', '#ffc93c');
  ctx.restore();
}
function fmtTime(s) { return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; }
function banner(ctx, W, H, text, col) {
  ctx.font = `bold 26px ${F}`; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 44;
  panel(ctx, W / 2 - w / 2, H * 0.20, w, 48);
  ctx.fillStyle = col; ctx.fillText(text, W / 2, H * 0.20 + 33);
}
function tape(ctx, x, y, w, h, value, step, count, unit, col) {
  panel(ctx, x, y, w, h);
  ctx.save(); ctx.beginPath(); ctx.rect(x + 3, y + 3, w - 6, h - 6); ctx.clip();
  ctx.font = `600 15px ${F}`; ctx.textAlign = 'right';
  const base = Math.round(value / step) * step;
  for (let i = -count; i <= count; i++) {
    const v = base + i * step; if (v < 0) continue;
    const yy = y + h / 2 - (v - value) / step * (h / (count * 2 + 1));
    ctx.fillStyle = '#cfe9ff'; ctx.fillText(String(v), x + w - 16, yy + 5);
    ctx.fillRect(x + w - 12, yy - 1, 8, 2);
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(6,14,24,0.92)';
  ctx.strokeStyle = col; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x + 6, y + h / 2 - 19, w - 12, 38, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = `bold 23px ${F}`; ctx.textAlign = 'center';
  ctx.fillText(String(value), x + w / 2, y + h / 2 + 3);
  ctx.fillStyle = col; ctx.font = `bold 11px ${F}`;
  ctx.fillText(unit, x + w / 2, y + h / 2 + 16);
}
function attitude(ctx, cx, cy, r, p) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
  ctx.translate(cx, cy); ctx.rotate(p.roll);
  const off = p.pitch * r * 1.5;
  ctx.fillStyle = '#3d84c6'; ctx.fillRect(-r, -r + off, r * 2, r);
  ctx.fillStyle = '#8a5a34'; ctx.fillRect(-r, off, r * 2, r);
  ctx.fillStyle = '#fff'; ctx.fillRect(-r, off - 1.4, r * 2, 2.8);
  ctx.restore();
  ctx.strokeStyle = 'rgba(160,225,255,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(cx - 30, cy); ctx.lineTo(cx - 9, cy); ctx.lineTo(cx, cy + 7);
  ctx.lineTo(cx + 9, cy); ctx.lineTo(cx + 30, cy); ctx.stroke();
  ctx.fillStyle = '#cfe9ff'; ctx.font = `bold 11px ${F}`; ctx.textAlign = 'center';
  ctx.fillText('ATT', cx, cy + r + 15);
}
function gauge(ctx, cx, cy, r, frac, label, col) {
  ctx.strokeStyle = 'rgba(140,200,235,0.35)'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(cx, cy, r - 6, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
  ctx.strokeStyle = col;
  ctx.beginPath(); ctx.arc(cx, cy, r - 6, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * Math.max(0, Math.min(1, frac)))); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = `bold 17px ${F}`; ctx.textAlign = 'center';
  ctx.fillText(`${Math.round(frac * 100)}%`, cx, cy + 6);
  ctx.fillStyle = '#9fd0f2'; ctx.font = `bold 11px ${F}`;
  ctx.fillText(label, cx, cy + r + 15);
}
function minimap(ctx, x, y, size, p, game) {
  panel(ctx, x, y, size, size);
  const S = size / 7600, cx = x + size / 2, cy = y + size / 2;
  ctx.save(); ctx.beginPath(); ctx.roundRect(x + 3, y + 3, size - 6, size - 6, 8); ctx.clip();
  ctx.fillStyle = '#274d33'; ctx.fillRect(x, y, size, size);
  ctx.fillStyle = '#3d7fb8';
  ctx.beginPath(); ctx.ellipse(cx + 2300 * S, cy - 400 * S, 950 * S, 1250 * S, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#e8edf2'; ctx.fillRect(cx - 3, cy - 900 * S - 40, 6, 80);
  game.mission.rings.forEach((r, i) => {
    ctx.strokeStyle = i < game.nextRing ? 'rgba(120,220,140,0.5)' : i === game.nextRing ? '#ffc93c' : '#7fe3ff';
    ctx.lineWidth = i === game.nextRing ? 3 : 2;
    ctx.beginPath(); ctx.arc(cx + r[0] * S, cy + r[2] * S, 7, 0, 7); ctx.stroke();
  });
  ctx.save(); ctx.translate(cx + p.x * S, cy + p.z * S); ctx.rotate(p.hdg);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
  ctx.restore(); ctx.restore();
  ctx.fillStyle = '#9fd0f2'; ctx.font = `bold 11px ${F}`; ctx.textAlign = 'center';
  ctx.fillText('MAP · N ↑', cx, y + size + 16);
}
