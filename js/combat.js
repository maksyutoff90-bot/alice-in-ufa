/* =========================================================
   БЛИЖНИЙ БОЙ: блок, уклон, серии ударов
   ========================================================= */
(function () {
  'use strict';

  const MAX = 100;
  let stamina = MAX;
  let blockHeld = false, blocking = false, blockLock = 0, blockStartedAt = 0;
  let dodgeT = 0, dodgeCool = 0, iframes = 0, dvx = 0, dvy = 0;
  let combo = 0, comboT = 0, comboBest = 0;
  let guardPulse = 0, hurtPulse = 0, lastDodgeDir = 'down';
  const trail = [];

  function reset() {
    stamina = MAX; blockHeld = false; blocking = false; blockLock = 0;
    dodgeT = 0; dodgeCool = 0; iframes = 0; dvx = 0; dvy = 0;
    combo = 0; comboT = 0; comboBest = 0; guardPulse = 0; hurtPulse = 0;
    trail.length = 0;
  }

  function update(dt) {
    if (blockLock > 0) blockLock -= dt;
    blocking = blockHeld && stamina > 0 && blockLock <= 0 && dodgeT <= 0;
    if (blocking) stamina = Math.max(0, stamina - 16 * dt);
    else stamina = Math.min(MAX, stamina + 13 * dt);
    if (dodgeT > 0) {
      dodgeT -= dt;
      if (dodgeT <= 0) { dvx = 0; dvy = 0; }
    }
    if (dodgeCool > 0) dodgeCool -= dt;
    if (iframes > 0) iframes -= dt;
    if (guardPulse > 0) guardPulse -= dt;
    if (hurtPulse > 0) hurtPulse -= dt;
    if (comboT > 0) {
      comboT -= dt;
      if (comboT <= 0) combo = 0;
    }
    for (let i = trail.length - 1; i >= 0; i--) {
      trail[i].life -= dt;
      if (trail[i].life <= 0) trail.splice(i, 1);
    }
  }

  function setBlock(on) {
    if (on && !blockHeld) blockStartedAt = performance.now();
    blockHeld = !!on;
    blocking = blockHeld && stamina > 0 && blockLock <= 0 && dodgeT <= 0;
  }

  function dodge(dx, dy) {
    if (dodgeCool > 0 || dodgeT > 0 || stamina < 22 || blocking) return false;
    const len = Math.hypot(dx, dy) || 1;
    dvx = dx / len * 168;
    dvy = dy / len * 168;
    lastDodgeDir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    dodgeT = 0.2;
    dodgeCool = 0.6;
    iframes = 0.46;
    stamina = Math.max(0, stamina - 22);
    trail.length = 0;
    for (let i = 1; i <= 3; i++) trail.push({ x: -dx / len * i * 5, y: -dy / len * i * 4, life: 0.22 - i * 0.04 });
    return true;
  }

  function absorb(amount, type) {
    if (iframes > 0 || dodgeT > 0) return { amount: 0, dodged: true, blocked: false, parried: false };
    if ((blocking || blockHeld) && type === 'melee') {
      const fresh = performance.now() - blockStartedAt < 240;
      if (fresh && stamina > 12) {
        stamina = Math.max(0, stamina - 10);
        guardPulse = 0.5;
        return { amount: 0, dodged: false, blocked: true, parried: true };
      }
      stamina = Math.max(0, stamina - (11 + amount * 0.8));
      guardPulse = 0.35;
      if (stamina <= 0) { blocking = false; blockHeld = false; blockLock = 0.8; }
      return { amount: Math.max(1, Math.round(amount * 0.25)), dodged: false, blocked: true, parried: false };
    }
    return { amount, dodged: false, blocked: false, parried: false };
  }

  function registerHit() {
    combo++;
    comboT = 1.8;
    if (combo > comboBest) comboBest = combo;
    return combo;
  }
  function hitDamage() { return 1 + Math.floor(combo / 3); }
  function isHeavy() { return combo > 0 && combo % 3 === 0; }
  function speedFactor() { return blocking ? 0.45 : 1; }
  function dodgeVel() { return { vx: dvx, vy: dvy }; }

  function drawWorld(ctx, player, t) {
    if (stamina < MAX - 1 || blocking) {
      const x = player.x - 11, y = player.y - 30;
      ctx.fillStyle = 'rgba(8,12,16,.75)';
      ctx.fillRect(x - 1, y - 1, 24, 4);
      ctx.fillStyle = 'rgba(255,255,255,.15)';
      ctx.fillRect(x, y, 22, 2);
      const pct = Math.max(0, Math.min(1, stamina / MAX));
      ctx.fillStyle = pct > 0.55 ? '#9fe0a8' : pct > 0.25 ? '#ffd98a' : '#ff8a7a';
      ctx.fillRect(x, y, Math.round(22 * pct), 2);
    }
    if (combo > 1) {
      ctx.font = '700 10px "Pixelify Sans", "Golos Text", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = combo >= 6 ? '#ffd98a' : combo >= 3 ? '#ffb070' : '#f4ead6';
      ctx.fillText('x' + combo, Math.round(player.x), Math.round(player.y) - 40);
      ctx.textAlign = 'left';
    }
    if (blocking) {
      const dir = player.dir;
      const ox = dir === 'left' ? -7 : dir === 'right' ? 7 : 0;
      const oy = dir === 'up' ? -6 : dir === 'down' ? 6 : 0;
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.25 * Math.sin(t * 10);
      ctx.strokeStyle = guardPulse > 0 ? '#ffe8b0' : '#9fd8ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(player.x + ox, player.y - 10 + oy, 9, dir === 'left' ? Math.PI * 0.6 : dir === 'right' ? -Math.PI * 0.4 : dir === 'up' ? Math.PI * 1.1 : Math.PI * 0.1, dir === 'left' ? Math.PI * 1.4 : dir === 'right' ? Math.PI * 0.4 : dir === 'up' ? Math.PI * 1.9 : Math.PI * 0.9);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.restore();
    }
    if (dodgeT > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(180,230,255,.5)';
      ctx.lineWidth = 1;
      for (const p of trail) {
        ctx.globalAlpha = Math.max(0, p.life * 3);
        ctx.beginPath();
        ctx.moveTo(player.x + p.x - 3, player.y - 8 + p.y);
        ctx.lineTo(player.x + p.x + 3, player.y - 8 + p.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }
  }

  function drawHud(ctx, W, H, t, T) {
    const x = 14, y = H - 34, w = 92, h = 5;
    ctx.fillStyle = 'rgba(8,12,16,.75)';
    ctx.fillRect(x - 4, y - 12, w + 8, 24);
    ctx.fillStyle = 'rgba(255,255,255,.12)';
    ctx.fillRect(x, y, w, h);
    const pct = Math.max(0, Math.min(1, stamina / MAX));
    ctx.fillStyle = pct > 0.55 ? '#9fe0a8' : pct > 0.25 ? '#ffd98a' : '#ff8a7a';
    ctx.fillRect(x, y, Math.round(w * pct), h);
    ctx.font = '700 7px "Golos Text", sans-serif';
    ctx.fillStyle = pct > 0.25 ? 'rgba(255,232,176,.8)' : '#ffb0a0';
    ctx.fillText((T ? T('combat.stamina') : 'STAMINA'), x, y - 4);
    if (blocking) {
      ctx.fillStyle = '#9fd8ff';
      ctx.fillText(T ? T('combat.block') : 'BLOCK', x + w - 26, y - 4);
    }
    if (combo > 1) {
      const cx = W / 2, cy = H - 26;
      const pulse = 1 + Math.max(0, comboT - 1.5) * 0.6;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(pulse, pulse);
      ctx.font = '700 16px "Pixelify Sans", "Golos Text", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = combo >= 6 ? '#ffd98a' : combo >= 3 ? '#ffb070' : '#f4ead6';
      ctx.fillText('x' + combo, 0, 0);
      ctx.restore();
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,.18)';
      ctx.fillRect(cx - 20, cy + 5, 40, 2);
      ctx.fillStyle = '#ffd98a';
      ctx.fillRect(cx - 20, cy + 5, Math.round(40 * Math.max(0, comboT / 1.8)), 2);
    }
  }

  window.GAME_COMBAT = {
    reset, update, setBlock, dodge, absorb, registerHit, hitDamage, isHeavy,
    speedFactor, dodgeVel, drawWorld, drawHud,
    get stamina() { return stamina; }, get maxStamina() { return MAX; },
    get blocking() { return blocking; }, get dodging() { return dodgeT > 0; },
    get combo() { return combo; }, get comboBest() { return comboBest; },
    get iframes() { return iframes; }, get cooldown() { return dodgeCool; }
  };
})();
