/* Alice in Ufa — изометрический прототип на Phaser 3
   Демо: комната из новых ассетов, Алиса ходит, мебель интерактивна.
   Ничего не импортирует из основного движка — это отдельная песочница. */

const GW = 22, GH = 16;          // размер комнаты в тайлах
const TW = 64, TH = 32;          // экранный размер изометрического тайла
const WALL_H = 150;
const SPEED = 3.4;               // тайлов в секунду

const isoX = (x, y) => (x - y) * (TW / 2);
const isoY = (x, y) => (x + y) * (TH / 2);

const FURNITURE = [
  { key: 'kitchen',      x: 1,  y: 1,  w: 8, d: 4, label: 'Кухня',            action: 'Приготовить еду, открыть холодильник' },
  { key: 'couch',        x: 5,  y: 10, w: 4, d: 2, label: 'Диван',            action: 'Отдохнуть или посмотреть телевизор' },
  { key: 'coffeeTable',  x: 7,  y: 13, w: 2, d: 1, label: 'Журнальный столик',action: 'Поставить чашку и полистать журнал' },
  { key: 'tv',           x: 9,  y: 7,  w: 5, d: 2, label: 'Телевизор',        action: 'Включить приставку' },
  { key: 'bed',          x: 10, y: 1,  w: 4, d: 2, label: 'Кровать',          action: 'Поспать до утра' },
  { key: 'nightstand',   x: 9,  y: 2,  w: 1, d: 1, label: 'Тумбочка',         action: 'Выпить воды, записать день' },
  { key: 'closet',       x: 14, y: 1,  w: 1, d: 2, label: 'Шкаф',             action: 'Переодеться' },
  { key: 'showerSpot',   x: 18, y: 4,  w: 3, d: 1, label: 'Душевая',          action: 'Принять душ' },
  { key: 'sink',         x: 15, y: 7,  w: 1, d: 1, label: 'Раковина',         action: 'Умыться и почистить зубы' },
  { key: 'toilet',       x: 16, y: 7,  w: 1, d: 1, label: 'Туалет',           action: 'Привести себя в порядок' },
  { key: 'bath',         x: 18, y: 9,  w: 3, d: 1, label: 'Ванна',            action: 'Полежать в тёплой воде' },
  { key: 'plantSmall',   x: 9,  y: 6,  w: 1, d: 1, label: 'Монстера',         action: 'Полить растение' },
  { key: 'plantMedium',  x: 11, y: 6,  w: 1, d: 1, label: 'Папоротник',       action: 'Протереть листья' },
  { key: 'ficus',        x: 13, y: 4,  w: 1, d: 1, label: 'Фикус',            action: 'Полить растение' },
  { key: 'plantSmall',   x: 20, y: 10, w: 1, d: 1, label: 'Фикус',            action: 'Полить растение' }
];

class RoomScene extends Phaser.Scene {
  constructor() { super('room'); }

  preload() {
    this.load.spritesheet('alice', '../assets/alice-hero.png', { frameWidth: 128, frameHeight: 128 });
    const keys = ['kitchen','island','couch','coffeeTable','tv','bed','nightstand','closet',
      'showerSpot','sink','toilet','bath','plantSmall','plantMedium','ficus'];
    for (const k of keys) this.load.image(k, `../assets/props/${k}.png`);
  }

  create() {
    this.makeAnims();
    this.buildFloor();
    this.buildWalls();
    this.buildFurniture();
    this.buildAlice();
    this.buildInput();
    this.fitCamera();

    this.scale.on('resize', () => this.fitCamera());
    this.game.events.on('step', () => {});
    this.time.addEvent({ delay: 500, loop: true, callback: () => {
      const el = document.getElementById('fps');
      if (el) el.textContent = Math.round(this.game.loop.actualFps) + ' FPS';
    }});
  }

  makeAnims() {
    const anim = (key, start, end) => this.anims.create({
      key, frames: this.anims.generateFrameNumbers('alice', { start, end }),
      frameRate: 10, repeat: -1
    });
    anim('walk-down', 1, 8);
    anim('walk-right', 10, 17);
    anim('walk-up', 19, 26);
    anim('walk-left', 28, 35);
  }

  /* ---------- пол, зоны, ковры ---------- */
  buildFloor() {
    const g = this.add.graphics().setDepth(-3000);
    const wood = [0x8a5a36, 0x94613c, 0x7f5230, 0x9d6a42];
    for (let y = 0; y < GH; y++) {
      for (let x = 0; x < GW; x++) {
        const kitchen = x >= 1 && x <= 9 && y >= 1 && y <= 7;
        const bath = x >= 15 && y >= 4 && y <= 11;
        let col;
        if (kitchen) col = ((x + y) % 2) ? 0xe9e3d5 : 0xe3ddcd;
        else if (bath) col = ((x + y) % 2) ? 0xf1f2ee : 0xe7e9e4;
        else col = wood[(x * 7 + y * 13) % 4];
        g.fillStyle(col, 1);
        g.fillPoints([
          { x: isoX(x, y), y: isoY(x, y) },
          { x: isoX(x + 1, y), y: isoY(x + 1, y) },
          { x: isoX(x + 1, y + 1), y: isoY(x + 1, y + 1) },
          { x: isoX(x, y + 1), y: isoY(x, y + 1) }
        ], true);
      }
    }
    g.lineStyle(1, 0x5c3a22, 0.18);
    for (let i = 0; i <= GW; i++) {
      g.lineBetween(isoX(i, 0), isoY(i, 0), isoX(i, GH), isoY(i, GH));
      g.lineBetween(isoX(0, i), isoY(0, i), isoX(GW, i), isoY(GW, i));
    }

    // ковры
    const rug = (x1, y1, x2, y2, fill, edge) => {
      const r = this.add.graphics().setDepth(-2500);
      r.fillStyle(fill, 1);
      r.fillPoints([
        { x: isoX(x1, y1), y: isoY(x1, y1) },
        { x: isoX(x2, y1), y: isoY(x2, y1) },
        { x: isoX(x2, y2), y: isoY(x2, y2) },
        { x: isoX(x1, y2), y: isoY(x1, y2) }
      ], true);
      r.lineStyle(3, edge, 1);
      r.strokePoints([
        { x: isoX(x1, y1), y: isoY(x1, y1) },
        { x: isoX(x2, y1), y: isoY(x2, y1) },
        { x: isoX(x2, y2), y: isoY(x2, y2) },
        { x: isoX(x1, y2), y: isoY(x1, y2) }
      ], true);
      return r;
    };
    rug(4, 9, 12, 14, 0xefe6d2, 0xcbb994);
    rug(9, 3, 14, 6, 0xf1e9d6, 0xcbb994);
  }

  /* ---------- стены, окна, картины ---------- */
  buildWalls() {
    const g = this.add.graphics().setDepth(-2000);
    const base = 0xefe6cf, dark = 0xdfd3b7, board = 0xc7b28a;
    const wallAlongY0 = (x1, x2) => {
      const a = { x: isoX(x1, 0), y: isoY(x1, 0) };
      const b = { x: isoX(x2, 0), y: isoY(x2, 0) };
      g.fillStyle(base, 1);
      g.fillPoints([a, b, { x: b.x, y: b.y - WALL_H }, { x: a.x, y: a.y - WALL_H }], true);
      g.fillStyle(board, 1);
      g.fillPoints([{ x: a.x, y: a.y - 22 }, { x: b.x, y: b.y - 22 }, b, a], true);
      g.lineStyle(2, dark, 0.7);
      g.lineBetween(a.x, a.y - WALL_H, b.x, b.y - WALL_H);
    };
    const wallAlongX0 = (y1, y2) => {
      const a = { x: isoX(0, y1), y: isoY(0, y1) };
      const b = { x: isoX(0, y2), y: isoY(0, y2) };
      g.fillStyle(0xe7dcc2, 1);
      g.fillPoints([a, b, { x: b.x, y: b.y - WALL_H }, { x: a.x, y: a.y - WALL_H }], true);
      g.fillStyle(board, 1);
      g.fillPoints([{ x: a.x, y: a.y - 22 }, { x: b.x, y: b.y - 22 }, b, a], true);
    };
    wallAlongY0(0, GW);
    wallAlongX0(0, GH);

    // окна на дальней стене
    const windowOnY0 = (x1, x2) => {
      const a = { x: isoX(x1, 0), y: isoY(x1, 0) };
      const b = { x: isoX(x2, 0), y: isoY(x2, 0) };
      const yb = -46, yt = -132;
      g.fillStyle(0x3a3428, 1);
      g.fillPoints([{ x: a.x - 3, y: a.y + yb - 3 }, { x: b.x + 3, y: b.y + yb - 3 },
        { x: b.x + 3, y: b.y + yt - 3 }, { x: a.x - 3, y: a.y + yt - 3 }], true);
      g.fillStyle(0x17243c, 1);
      g.fillPoints([{ x: a.x, y: a.y + yb }, { x: b.x, y: b.y + yb },
        { x: b.x, y: b.y + yt }, { x: a.x, y: a.y + yt }], true);
      // огни города
      const n = Math.floor((x2 - x1) * 4);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const bx = a.x + (b.x - a.x) * t;
        const by = a.y + (b.y - a.y) * t;
        const h = 10 + ((i * 37) % 22);
        g.fillStyle(0x24324c, 1);
        g.fillRect(bx - 2, by + yb - h, 5, h);
        g.fillStyle((i % 3) ? 0xf4d48a : 0x9fd0e8, 0.9);
        g.fillRect(bx - 1, by + yb - h + 3, 1, 1);
        g.fillRect(bx + 1, by + yb - h + 6, 1, 1);
      }
      g.lineStyle(2, 0xbfae90, 1);
      g.lineBetween(a.x, a.y + yt, b.x, b.y + yt);
      g.lineBetween(a.x, a.y + yb, b.x, b.y + yb);
      g.lineBetween((a.x + b.x) / 2, (a.y + b.y) / 2 + yt, (a.x + b.x) / 2, (a.y + b.y) / 2 + yb);
    };
    windowOnY0(2, 4);
    windowOnY0(10, 13);
    windowOnY0(17, 19);

    // окно на левой стене
    const windowOnX0 = (y1, y2) => {
      const a = { x: isoX(0, y1), y: isoY(0, y1) };
      const b = { x: isoX(0, y2), y: isoY(0, y2) };
      const yb = -46, yt = -132;
      g.fillStyle(0x3a3428, 1);
      g.fillPoints([{ x: a.x - 3, y: a.y + yb - 3 }, { x: b.x - 3, y: b.y + yb - 3 },
        { x: b.x - 3, y: b.y + yt - 3 }, { x: a.x - 3, y: a.y + yt - 3 }], true);
      g.fillStyle(0x17243c, 1);
      g.fillPoints([{ x: a.x, y: a.y + yb }, { x: b.x, y: b.y + yb },
        { x: b.x, y: b.y + yt }, { x: a.x, y: a.y + yt }], true);
      const n = Math.floor((y2 - y1) * 4);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const bx = a.x + (b.x - a.x) * t;
        const by = a.y + (b.y - a.y) * t;
        const h = 10 + ((i * 29) % 22);
        g.fillStyle(0x24324c, 1);
        g.fillRect(bx - 2, by + yb - h, 5, h);
        g.fillStyle((i % 2) ? 0xf4d48a : 0x9fd0e8, 0.9);
        g.fillRect(bx - 1, by + yb - h + 3, 1, 1);
      }
      g.lineStyle(2, 0xbfae90, 1);
      g.lineBetween(a.x, a.y + yt, b.x, b.y + yt);
      g.lineBetween(a.x, a.y + yb, b.x, b.y + yb);
    };
    windowOnX0(6, 9);

    // картины
    const painting = (x) => {
      const a = { x: isoX(x, 0), y: isoY(x, 0) };
      const b = { x: isoX(x + 1, 0), y: isoY(x + 1, 0) };
      g.fillStyle(0x6b4a2e, 1);
      g.fillPoints([{ x: a.x + 6, y: a.y - 66 }, { x: b.x - 6, y: b.y - 66 },
        { x: b.x - 6, y: b.y - 106 }, { x: a.x + 6, y: a.y - 106 }], true);
      g.fillStyle(0x9a7a54, 1);
      g.fillPoints([{ x: a.x + 9, y: a.y - 70 }, { x: b.x - 9, y: b.y - 70 },
        { x: b.x - 9, y: b.y - 102 }, { x: a.x + 9, y: a.y - 102 }], true);
    };
    painting(6);
    painting(15);
  }

  /* ---------- мебель ---------- */
  buildFurniture() {
    this.blocked = new Uint8Array(GW * GH);
    this.furniture = [];
    for (const f of FURNITURE) {
      for (let y = f.y; y < f.y + f.d; y++) {
        for (let x = f.x; x < f.x + f.w; x++) {
          if (x >= 0 && y >= 0 && x < GW && y < GH) this.blocked[y * GW + x] = 1;
        }
      }
      const fx = isoX(f.x + f.w, f.y + f.d);
      const fy = isoY(f.x + f.w, f.y + f.d);
      const img = this.add.image(fx, fy, f.key).setOrigin(0.5, 1);
      img.setDepth(this.depthOf(f.x + f.w / 2, f.y + f.d));
      img.setInteractive({ useHandCursor: true });
      img.on('pointerover', () => {
        img.setTint(0xffe6a8);
        const hint = document.getElementById('hint');
        if (hint) hint.textContent = `${f.label} — ${f.action}`;
      });
      img.on('pointerout', () => {
        img.clearTint();
        const hint = document.getElementById('hint');
        if (hint) hint.textContent = 'WASD / стрелки — ходить · E — взаимодействовать · клик по мебели';
      });
      img.on('pointerdown', () => {
        const cx = f.x + f.w / 2, cy = f.y + f.d / 2;
        if (Math.hypot(cx - this.px, cy - this.py) < 3.4) this.showToast(f);
        else this.showToast(null, 'Подойди ближе к мебели');
      });
      this.furniture.push({ ...f, img });
    }
  }

  depthOf(a, b) { return (a + b) * 10; }

  buildAlice() {
    this.px = 10.5; this.py = 11.6;
    const sx = isoX(this.px, this.py), sy = isoY(this.px, this.py);
    this.shadow = this.add.ellipse(sx, sy - 2, 34, 12, 0x000000, 0.28)
      .setDepth(this.depthOf(this.px, this.py) - 1);
    this.alice = this.add.sprite(sx, sy, 'alice', 0).setOrigin(0.5, 1);
    this.alice.setDepth(this.depthOf(this.px, this.py) + 1);
  }

  buildInput() {
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');
    this.input.keyboard.on('keydown-E', () => this.interact());
    this.joy = { x: 0, y: 0 };
    this.bindTouch();
  }

  bindTouch() {
    const stick = document.getElementById('stick');
    const knob = stick && stick.querySelector('.knob');
    const act = document.getElementById('act');
    if (!stick || !knob) return;
    let id = null;
    const center = () => { const r = stick.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; };
    const move = (e) => {
      if (id === null) return;
      const c = center();
      let dx = e.clientX - c.x, dy = e.clientY - c.y;
      const len = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, len / (c.r - 10));
      dx = dx / len * k; dy = dy / len * k;
      this.joy.x = dx; this.joy.y = dy;
      knob.style.transform = `translate(${dx * 34}px, ${dy * 34}px)`;
    };
    stick.addEventListener('pointerdown', (e) => { id = e.pointerId; stick.setPointerCapture(id); move(e); });
    stick.addEventListener('pointermove', move);
    const end = () => { id = null; this.joy.x = 0; this.joy.y = 0; knob.style.transform = 'translate(0,0)'; };
    stick.addEventListener('pointerup', end);
    stick.addEventListener('pointercancel', end);
    if (act) act.addEventListener('pointerdown', (e) => { e.preventDefault(); this.interact(); });
  }

  fitCamera() {
    const cam = this.cameras.main;
    const minX = isoX(0, GH), maxX = isoX(GW, 0);
    const minY = -WALL_H, maxY = isoY(GW, GH);
    const w = maxX - minX, h = maxY - minY;
    const vw = this.scale.width, vh = this.scale.height;
    const z = Math.min(vw / (w + 190), vh / (h + 150));
    cam.setZoom(z);
    cam.centerOn((minX + maxX) / 2, (minY + maxY) / 2 + 12);
    this.camZoom = z;
  }

  /* ---------- взаимодействие ---------- */
  interact() {
    let best = null, bd = 1e9;
    for (const f of this.furniture) {
      const cx = f.x + f.w / 2, cy = f.y + f.d / 2;
      const d = Math.hypot(cx - this.px, cy - this.py);
      if (d < bd) { bd = d; best = f; }
    }
    if (best && bd < 3.4) this.showToast(best);
    else this.showToast(null, 'Подойди ближе к мебели');
  }

  showToast(f, text) {
    const el = document.getElementById('toast');
    if (!el) return;
    if (f) el.innerHTML = `<span class="label">${f.label}</span><br>${f.action}`;
    else el.innerHTML = text || '';
    el.classList.add('show');
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => el.classList.remove('show'), 2400);
  }

  /* ---------- цикл ---------- */
  update(time, delta) {
    const dt = Math.min(0.05, delta / 1000);
    let sx = 0, sy = 0; // направление на экране
    if (this.keys.W.isDown || this.keys.UP.isDown) sy -= 1;
    if (this.keys.S.isDown || this.keys.DOWN.isDown) sy += 1;
    if (this.keys.A.isDown || this.keys.LEFT.isDown) sx -= 1;
    if (this.keys.D.isDown || this.keys.RIGHT.isDown) sx += 1;
    if (this.joy.x || this.joy.y) { sx = this.joy.x; sy = this.joy.y; }

    const moving = Math.abs(sx) > 0.05 || Math.abs(sy) > 0.05;
    if (moving) {
      // экранные оси -> мировые оси изометрии
      let dx = sx / 2 + sy;
      let dy = sy - sx / 2;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len; dy /= len;
      const nx = this.px + dx * SPEED * dt;
      const ny = this.py + dy * SPEED * dt;
      if (!this.blockedAt(nx, this.py)) this.px = nx;
      if (!this.blockedAt(this.px, ny)) this.py = ny;

      const dir = Math.abs(sx) > Math.abs(sy) ? (sx < 0 ? 'left' : 'right') : (sy < 0 ? 'up' : 'down');
      this.alice.anims.play('walk-' + dir, true);
      this.lastDir = dir;
    } else {
      this.alice.anims.stop();
      this.alice.setFrame(this.lastDir ? { down: 0, right: 9, up: 18, left: 27 }[this.lastDir] : 0);
    }

    const ax = isoX(this.px, this.py), ay = isoY(this.px, this.py);
    this.alice.setPosition(ax, ay);
    this.alice.setDepth(this.depthOf(this.px, this.py) + 1);
    this.shadow.setPosition(ax, ay - 2);
    this.shadow.setDepth(this.depthOf(this.px, this.py));
  }

  blockedAt(px, py) {
    const r = 0.26;
    for (const ox of [-r, 0, r]) {
      for (const oy of [-r, 0, r]) {
        const tx = Math.floor(px + ox), ty = Math.floor(py + oy);
        if (tx < 0 || ty < 0 || tx >= GW || ty >= GH) return true;
        if (this.blocked[ty * GW + tx]) return true;
      }
    }
    return false;
  }
}

window.__PROTO = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 960,
  height: 720,
  backgroundColor: '#0d1119',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [RoomScene]
});
