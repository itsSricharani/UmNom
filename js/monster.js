// Soft pixel blob factory: fine pixels, smooth shading, fluffy edges.
// Monster = the big stage blob. Demo = the small replica used on the landing page.
function makeBlob(canvas, o = {}) {
  const ctx = canvas.getContext('2d');
  const CELL = o.cell || 5, BASE = o.base || 0.19, CYF = o.cy || 0.7, FULL = o.full !== false;
  const BINS = 720, TAU = Math.PI * 2, lut = new Float32Array(BINS);
  let W, H, img, cx, cy, coverR, last = 0, paused = false;
  const m = { target: 0, shown: 0, droop: 0, slouch: false, chomp: 0, sleepy: null, joy: 0, mouth: 0, anger: 0, angerT: 0 };

  function resize(px) {
    if (FULL) { W = Math.ceil(innerWidth / CELL); H = Math.ceil(innerHeight / CELL); }
    else { const s = px || 300; W = H = Math.ceil(s / CELL); canvas.style.width = canvas.style.height = s + 'px'; }
    canvas.width = W; canvas.height = H;
    img = ctx.createImageData(W, H);
    cx = W / 2; cy = H * CYF;
    coverR = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.25;
  }
  if (FULL) addEventListener('resize', () => resize());
  resize(o.size);

  function hash(x, y) {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (c, k, t) => [lerp(c[0], k[0], t), lerp(c[1], k[1], t), lerp(c[2], k[2], t)];

  function draw(t) {
    const d = img.data;
    const baseR = Math.min(W, H) * BASE;
    const R = lerp(baseR, coverR, Math.pow(m.shown, 1.5)) * (1 + 0.07 * m.chomp + 0.02 * Math.sin(t * 1.4));
    const squash = 1 + m.droop * 0.3 * (1 - m.shown * m.shown);
    const oy = cy + m.droop * baseR * 0.25 * (1 - m.shown);
    const wild = 0.5 + m.shown * 1.0, A = m.anger;
    for (let b = 0; b < BINS; b++) {
      const a = b / BINS * TAU - Math.PI;
      lut[b] = 1 + 0.04 * wild * (Math.sin(a * 11 + t * 1.2) + 0.6 * Math.sin(a * 23 - t * 1.7) + 0.4 * Math.sin(a * 47 + t * 2.3));
    }
    const body = mix(mix([248, 182, 208], [150, 160, 214], m.droop), [238, 98, 98], A * 0.85);
    const blush = [255, 150, 160], eyeC = [48, 40, 84], mouthC = [92, 48, 80];
    const sleepy = m.sleepy !== null ? m.sleepy : (m.shown < 0.12 ? 0.5 : 0);
    const lid = Math.max(m.droop * 0.5, sleepy, A * 0.3);
    const blink = (t % 5) < 0.14;
    const es = R * 0.15, eyeY = -R * 0.1, eyeX = R * 0.3;
    const lidLine = eyeY - es + 2 * es * lid;
    const pOffX = Math.sin(t * 0.6) * es * 0.2, pOffY = m.droop * es * 0.25;
    const open = Math.max(m.chomp, m.mouth, m.shown > 0.6 ? (m.shown - 0.6) * 1.5 : 0);
    const mw = R * 0.16, my = R * 0.26, mh = R * (0.03 + 0.18 * open);
    const smileDir = 1 - 2 * Math.max(m.droop, A), smileAmt = R * 0.05 * (1 + m.joy * 0.8) * smileDir;
    const gy = oy + R * 0.95, shadowOn = 1 - m.shown;
    const ground = (i, dx, y) => {
      const sx = dx / (R * 0.85), sy = (y - gy) / (R * 0.12), q = sx * sx + sy * sy;
      if (q < 1 && shadowOn > 0.05) { d[i] = 50; d[i + 1] = 30; d[i + 2] = 70; d[i + 3] = 110 * (1 - q) * shadowOn; }
      else d[i + 3] = 0;
    };

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        const dx = x - cx, ry = y - oy, dy = ry * squash;
        const dist = Math.sqrt(dx * dx + dy * dy);
        let edge = R;
        if (dist >= R * 0.8) {
          const a = Math.atan2(dy, dx);
          edge = R * lut[Math.min(BINS - 1, ((a + Math.PI) / TAU * BINS) | 0)];
          if (dist > edge) { ground(i, dx, y); continue; }
          const soft = (edge - dist) / 3.5;
          if (soft < 1 && hash(x + 7, y + 13) > soft) { ground(i, dx, y); continue; }
        }
        const f = dist / edge;
        const lit = 1.08 - 0.3 * f * f - 0.14 * (ry / R);
        const fur = 0.95 + hash(x, y) * 0.1;
        let c = [body[0] * lit * fur, body[1] * lit * fur, body[2] * lit * fur];
        for (let s = -1; s <= 1; s += 2) {
          const bx = dx - s * R * 0.52, by = ry - R * 0.14, br = R * 0.13;
          const q = (bx * bx + by * by) / (br * br);
          if (q < 1) c = mix(c, blush, (0.45 + 0.25 * m.joy) * (1 - q));
        }
        for (let s = -1; s <= 1; s += 2) {
          const ex = dx - s * eyeX, ey = ry - eyeY;
          if (ex * ex + ey * ey <= es * es && !blink && ry >= lidLine) {
            c = eyeC;
            const hx = ex + es * 0.3, hy = ey + es * 0.3;
            if (hx * hx + hy * hy <= (es * 0.28) ** 2) c = [255, 255, 255];
          }
        }
        if (A > 0.05) {
          for (let s = -1; s <= 1; s += 2) {
            const u = (dx - s * eyeX) / (es * 1.2);
            if (Math.abs(u) <= 1) { const yb = eyeY - es * 1.55 - s * u * es * 0.55; if (Math.abs(ry - yb) <= es * 0.22 * A + 0.6) c = eyeC; }
          }
        }
        if (open > 0.12) {
          const mx = dx / (mw * 1.3), mm = (ry - my) / mh;
          if (mx * mx + mm * mm <= 1) c = mouthC;
        } else if (Math.abs(dx) <= mw) {
          const curve = my - (dx * dx) / (mw * mw) * smileAmt;
          if (Math.abs(ry - curve) <= 0.8) c = mouthC;
        }
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
    m.shown += (m.target - m.shown) * Math.min(1, dt * 3);
    m.droop += ((m.slouch ? 1 : 0) - m.droop) * Math.min(1, dt * 2);
    m.chomp = Math.max(0, m.chomp - dt * 2.5);
    m.anger += (m.angerT - m.anger) * Math.min(1, dt * 10);
    if (!paused) draw(ts / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return {
    setTarget: v => { m.target = Math.max(0, Math.min(1, v)); },
    setSlouch: b => { m.slouch = !!b; },
    chomp: () => { m.chomp = 1; },
    shown: () => m.shown,
    snap: v => { m.target = v; m.shown = v; },
    resize, pause: b => { paused = !!b; },
    set(s) {
      if ('shown' in s) m.target = s.shown;
      if ('droop' in s) m.slouch = s.droop > 0.5;
      if ('sleepy' in s) m.sleepy = s.sleepy;
      if ('joy' in s) m.joy = s.joy;
      if ('mouth' in s) m.mouth = s.mouth;
      if ('anger' in s) m.angerT = s.anger;
    }
  };
}
const Monster = makeBlob(document.getElementById('monster'), { cell: 5, base: 0.19, cy: 0.7 });
const Demo = makeBlob(document.getElementById('demo-blob'), { cell: 4, base: 0.3, cy: 0.5, full: false, size: 360 });