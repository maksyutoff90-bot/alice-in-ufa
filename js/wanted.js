/* =========================================================
   ПАНЕЛЬ РОЗЫСКА — компактный HUD
   ========================================================= */
(function () {
  'use strict';

  function draw(ctx, W, state, player, T, D, I) {
    if (!state.wanted) return;
    const R = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const police = window.GAME_POLICE;
    const active = !!(police && police.active);
    const info = active ? police.closestUnit(player.x, player.y) : null;
    const district = info ? D.districtAt(info.unit.x, info.unit.y, I.lang) : '';
    const h = active ? 34 : state.wanted >= 2 ? 19 : 13;
    const x = W - 108, y = 54;
    R(x - 2, y - 2, 106, h + 4, 'rgba(8,14,21,.94)');
    R(x - 2, y - 2, 106, 1, 'rgba(232,180,90,.55)');
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.font = '700 7px "Golos Text", sans-serif';
    ctx.fillStyle = '#ff9a8a';
    ctx.fillText(I.lang === 'en' ? 'WANTED' : 'РОЗЫСК', x + 3, y + 5);
    for (let i = 0; i < 5; i++) {
      const sx = x + 55 + i * 8, sy = y + 5;
      const on = i < state.wanted;
      ctx.globalAlpha = on ? 0.8 : 0.24;
      ctx.fillStyle = on ? (i < 2 ? '#ff5a4a' : i < 4 ? '#ffb04a' : '#ff7a3a') : '#6a4a3a';
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const ang = -Math.PI / 2 + k * Math.PI / 5;
        const r = k % 2 ? 1.5 : 3;
        const px = sx + Math.cos(ang) * r, py = sy + Math.sin(ang) * r;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = '600 6px "Golos Text", sans-serif';
    if (active) {
      ctx.fillStyle = '#ffd9a8';
      ctx.fillText(district, x + 3, y + 14);
      const esc = Math.round((police.escape || 0) * 100);
      ctx.fillStyle = esc > 0 ? '#9fe0a8' : '#8a7a66';
      ctx.textAlign = 'right';
      ctx.fillText(T('police.hideProgress', { n: esc }), x + 101, y + 14);
      ctx.textAlign = 'left';
      const wp = state.wanted >= 4 ? T('police.weapon45') : state.wanted === 3 ? T('police.weapon3') : state.wanted === 2 ? T('police.weapon2') : T('police.weapon1');
      ctx.fillStyle = '#ffc0a0';
      ctx.fillText(wp, x + 3, y + 22);
      R(x + 3, y + 27, 99, 2, 'rgba(80,60,50,.6)');
      if (esc > 0) R(x + 3, y + 27, 99 * esc / 100, 2, '#7fe0a0');
      R(x + 3, y + 31, 99, 2, 'rgba(80,60,50,.35)');
      if (state.wanted >= 2) R(x + 3, y + 31, 99 * Math.max(0.12, state.wanted / 5), 2, '#ff6a4a');
    } else if (state.wanted >= 2) {
      const wp = state.wanted >= 4 ? T('police.weapon45') : state.wanted === 3 ? T('police.weapon3') : T('police.weapon2');
      ctx.fillStyle = '#ff9a8a';
      ctx.fillText(wp, x + 3, y + 13);
    }
    ctx.restore();
  }

  window.GAME_WANTED = { draw };
})();
