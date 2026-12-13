// Golden fragments, pixel-block edge, nav colour, and the sparkly blob cursor.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);
  function hash(x, y, z) {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  const land = document.getElementById('landing');

  // Golden fragments
  const sc = document.getElementById('sparkles'), sx = sc.getContext('2d');
  const tc = document.getElementById('trail'), tx = tc.getContext('2d');
  let SW, SH;
  const sizeS = () => { SW = sc.width = tc.width = innerWidth; SH = sc.height = tc.height = innerHeight; };
  addEventListener('resize', sizeS); sizeS();
  const parts = Array.from({ length: reduce ? 0 : 70 }, () => ({
    x: rnd(0, 1), y: rnd(0, 1), s: rnd(2, 6), v: rnd(0.008, 0.03),
    w: rnd(0.2, 0.8), ph: rnd(0, 6.28), rot: rnd(0, 6.28), rs: rnd(-0.6, 0.6)
  }));

  // Pixel-block edge
  const ec = document.getElementById('edge'), ex = ec.getContext('2d');
  const CELL = 32, ROWS = 7;
  const sizeE = () => { ec.width = Math.ceil(ec.clientWidth); ec.height = CELL * ROWS; };
  function drawEdge(t) {
    if (land.hidden) return;
    if (ec.width !== Math.ceil(ec.clientWidth)) sizeE();
    const W = ec.width; if (!W) return;
    ex.clearRect(0, 0, W, ec.height);
    const cols = Math.ceil(W / CELL), off = Math.floor(land.scrollTop / CELL);
    for (let r = 0; r < ROWS; r++) {
      const p = r === ROWS - 1 ? 2 : Math.pow((r + 0.5) / ROWS, 1.3);
      for (let c = 0; c < cols; c++) {
        const phase = Math.floor(t * 0.7 + hash(c, r, 7) * 5);
        if (hash(c, r + off, phase) < p) {
          ex.fillStyle = hash(c, r, 3) < 0.35 ? '#ecebe5' : '#f5f4ef';
          ex.fillRect(c * CELL, r * CELL, CELL, CELL);
        }
      }
    }
  }

  // Nav colour: dark logo once the cream section reaches the top
  const brand = document.getElementById('brand'), hero = land.querySelector('.hero');
  land.addEventListener('scroll', () => brand.classList.toggle('on-cream', land.scrollTop > hero.offsetHeight - 44), { passive: true });

  // Sparkly blob cursor
  const mouse = { x: 0, y: 0, bx: 0, by: 0, on: false, overBtn: false };
  addEventListener('pointermove', e => {
    if (!mouse.on) { mouse.bx = e.clientX; mouse.by = e.clientY; }
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; mouse.overBtn = !!e.target.closest('button');
  });
  document.documentElement.addEventListener('pointerleave', () => { mouse.on = false; });
  const dust = [];
  const frontHalf = () => fine && !reduce && !land.hidden && land.scrollTop < innerHeight * 0.55;

  function cursor(dt) {
    tx.clearRect(0, 0, SW, SH);
    const active = frontHalf();
    document.body.classList.toggle('blobcursor', active);
    if (!active) { dust.length = 0; return; }
    if (mouse.on && !mouse.overBtn) {
      const px = mouse.bx, py = mouse.by, k = Math.min(1, dt * 16);
      mouse.bx += (mouse.x - mouse.bx) * k; mouse.by += (mouse.y - mouse.by) * k;
      const moved = Math.hypot(mouse.bx - px, mouse.by - py);
      const n = moved > 0.4 ? Math.min(3, 1 + Math.floor(moved / 8)) : 0;
      for (let i = 0; i < n && dust.length < 120; i++)
        dust.push({ x: mouse.bx + rnd(-6, 6), y: mouse.by + rnd(-6, 6), vx: rnd(-14, 14), vy: rnd(-6, 26), s: rnd(2, 5), life: 1, ttl: rnd(0.6, 1.1) });
    }
    for (let i = dust.length - 1; i >= 0; i--) {
      const p = dust[i]; p.life -= dt / p.ttl;
      if (p.life <= 0) { dust.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      tx.shadowColor = 'rgba(255,210,120,.9)'; tx.shadowBlur = 8;
      tx.fillStyle = `rgba(255,226,150,${p.life})`; tx.fillRect(p.x, p.y, p.s * p.life + 1, p.s * p.life + 1);
    }
    tx.shadowBlur = 0;
    if (mouse.on && !mouse.overBtn) {
      const x = mouse.bx, y = mouse.by;
      const g = tx.createRadialGradient(x - 3, y - 4, 1, x, y, 12);
      g.addColorStop(0, '#ffd3e6'); g.addColorStop(1, '#f2a3c6');
      tx.shadowColor = 'rgba(255,210,120,.8)'; tx.shadowBlur = 14;
      tx.fillStyle = g; tx.beginPath(); tx.arc(x, y, 11, 0, 6.2832); tx.fill();
      tx.shadowBlur = 0; tx.fillStyle = '#302854';
      tx.fillRect(x - 5, y - 2, 3, 3); tx.fillRect(x + 2, y - 2, 3, 3);
    }
  }

  // Curtains: open at the start (once per visit), and close/open again around the score
  const cur = document.getElementById('curtains'), wait = ms => new Promise(r => setTimeout(r, ms));
  window.Curtains = {
    open() {
      try { sessionStorage.setItem('umnom-curtains', '1'); } catch (e) {}
      cur.classList.remove('msg'); cur.classList.add('open');
      return wait(1400).then(() => { cur.style.pointerEvents = 'none'; });
    },
    close() {
      cur.style.pointerEvents = 'auto'; cur.classList.remove('open');
      return wait(1400).then(() => cur.classList.add('msg'));
    }
  };
  let seen = false; try { seen = sessionStorage.getItem('umnom-curtains') === '1'; } catch (e) {}
  if (seen || reduce) { cur.style.transition = 'none'; cur.querySelectorAll('.curtain,.pelmet').forEach(n => { n.style.transition = 'none'; }); cur.classList.add('open'); cur.style.pointerEvents = 'none'; }
  else { setTimeout(() => Curtains.open(), 600); cur.addEventListener('click', () => { if (!cur.classList.contains('open')) Curtains.open(); }); }

  // Pixel-block wipe: blocks cover the screen, the screen changes underneath, blocks dissolve
  const wc = document.getElementById('wipe'), wx = wc.getContext('2d');
  window.Wipe = {
    run(mid) {
      if (reduce) { mid(); return; }
      wc.width = innerWidth; wc.height = innerHeight; wc.style.pointerEvents = 'auto';
      const C = 56, cols = Math.ceil(wc.width / C), rows = Math.ceil(wc.height / C), pal = ['#2b2960', '#34316b', '#54457f', '#ffc9b5'];
      const cells = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
        cells.push({ x: c * C, y: r * C, a: Math.random(), b: Math.random(), col: pal[Math.random() < 0.08 ? 3 : Math.floor(Math.random() * 3)] });
      const T1 = 450, T2 = 550, t0 = performance.now(); let done = false;
      (function step(now) {
        const el = now - t0; wx.clearRect(0, 0, wc.width, wc.height);
        let cover = el < T1, p = cover ? el / T1 : (el - T1) / T2;
        if (!cover && !done) { done = true; mid(); }
        if (el >= T1 + T2) { wc.style.pointerEvents = 'none'; return; }
        for (const k of cells) if (cover ? k.a < p * 1.2 : k.b > p * 1.2) { wx.fillStyle = k.col; wx.fillRect(k.x, k.y, C, C); }
        requestAnimationFrame(step);
      })(performance.now());
    }
  };

  // Story: replica blob travels down from the stage, mood word rolls like a slot machine
  const story = document.getElementById('story'), demoC = document.getElementById('demo-blob');
  const track = document.getElementById('roll-track'), moodText = document.getElementById('mood-text');
  const MOODS = [
    { w: 'Happy', t: 'Calm, clear speaking keeps it smiling and fluffy.', s: { shown: 0.18, droop: 0, sleepy: 0, joy: 1, mouth: 0 } },
    { w: 'Sleepy', t: 'Before you start talking, it dozes off and waits for you.', s: { shown: 0.05, droop: 0, sleepy: 0.6, joy: 0, mouth: 0 } },
    { w: 'Hungry', t: 'Every um, like or you know is a snack. Listen for the chomp.', s: { shown: 0.24, droop: 0, sleepy: 0, joy: 0, mouth: 0 } },
    { w: 'Droopy', t: 'Slouch and it sags, turns blue and gets gloomy.', s: { shown: 0.18, droop: 1, sleepy: 0, joy: 0, mouth: 0 } },
    { w: 'Stuffed', t: 'Too many fillers and it swallows the whole screen. Time to breathe.', s: { shown: 0.46, droop: 0, sleepy: 0, joy: 0, mouth: 0.9 } }
  ];
  track.innerHTML = MOODS.map(m => `<div>${m.w}</div>`).join('');
  let S = 360, geo = {}, moodIdx = -1;
  let mode = 'story', pose = { x: 0, y: 0, k: 1, op: 0 };   // story | fall | away | toy
  function layoutStory() {
    const vw = innerWidth, vh = innerHeight, wide = vw >= 860;
    S = Math.round(Math.min(380, vh * 0.52, vw * 0.8)); Demo.resize(S);
    geo = { vh, rx: wide ? vw * 0.27 : vw / 2, ry: wide ? vh * 0.5 : vh * 0.3, sx: vw / 2, sy: vh * 0.7, k0: 0.19 * Math.min(vw, vh) / (S * 0.3) };
  }
  function setMood(i) {
    moodIdx = i; Demo.set(MOODS[i].s);
    moodText.style.opacity = 0;
    setTimeout(() => { if (moodIdx === i) { moodText.textContent = MOODS[i].t; moodText.style.opacity = 1; } }, 160);
  }
  function updateStory() {
    if (land.hidden) return;
    const T = land.scrollTop, top = story.offsetTop, sh = story.offsetHeight, vh = geo.vh;
    const q = Math.min(1, Math.max(0, T / top)), e = q * q * (3 - 2 * q), pinEnd = top + sh - vh;
    const x = geo.sx + (geo.rx - geo.sx) * e, k = geo.k0 + (1 - geo.k0) * e;
    const y = geo.sy + (geo.ry - geo.sy) * e - Math.max(0, T - pinEnd);
    pose = { x, y, k, op: Math.min(1, q * 10) };
    if (mode === 'story') {
      demoC.style.opacity = pose.op;
      demoC.style.transform = `translate(${x - S / 2}px,${y - S / 2}px) scale(${k})`;
      Demo.pause(q <= 0.01);
    }
    const N = MOODS.length, p = Math.min(1, Math.max(0, (T - top) / (sh - vh))), f = p * N, i = Math.min(N - 1, Math.floor(f));
    const t = Math.min(1, Math.max(0, (f - i - 0.35) / 0.65)), off = i === N - 1 ? N - 1 : i + t * t * (3 - 2 * t);
    track.style.transform = `translateY(${-off * 1.15}em)`;
    const mi = Math.round(off); if (mode === 'story' && mi !== moodIdx) setMood(mi);
  }
  layoutStory(); setMood(0); updateStory();
  addEventListener('resize', () => { layoutStory(); updateStory(); });
  land.addEventListener('scroll', updateStory, { passive: true });
  // After the story the blob falls, then lands in the footer as a toy you can drag, throw and poke
  const KT = 0.6, G = 1800;
  const play = document.querySelector('.foot'), hint = document.getElementById('play-hint');
  const SLEEPY = { shown: 0.05, droop: 0, sleepy: 0.6, joy: 0, mouth: 0, anger: 0 };
  const HAPPY = { shown: 0.18, droop: 0, sleepy: 0, joy: 1, mouth: 0, anger: 0 };
  let bx = 0, by = 0, bvx = 0, bvy = 0, bk = 1, sq = 0, entered = false, dragging = false, grab = null;
  let angryUntil = 0, lastTouch = 0, sleeping = false;
  const radius = () => 0.3 * S * bk;
  function renderBlob(now) {
    const r = radius(), sx = 1 + sq * 0.6, sy = 1 - sq, angry = now < angryUntil;
    const shake = angry ? Math.sin(now / 1000 * 70) * 3 : 0;
    demoC.style.opacity = 1;
    demoC.style.transform = `translate(${bx + shake - S / 2}px,${by + r * sq - S / 2}px) rotate(${shake}deg) scale(${bk * sx},${bk * sy})`;
  }
  const wake = now => { lastTouch = now; if (sleeping) { sleeping = false; Demo.set(HAPPY); } };
  function angry(now) {
    angryUntil = now + 1800; bvy = -650; lastTouch = now; sleeping = false;
    Demo.set({ anger: 1, shown: 0.22, joy: 0, sleepy: 0, droop: 0, mouth: 0.5 });
  }
  function blobTick(dt, now) {
    if (land.hidden) return;
    const T = land.scrollTop, top = story.offsetTop, sh = story.offsetHeight, pinEnd = top + sh - geo.vh;
    if (T < pinEnd - 20 && mode !== 'story') { mode = 'story'; moodIdx = -1; dragging = false; angryUntil = 0; Demo.set({ anger: 0 }); updateStory(); return; }
    if (mode === 'story') {
      if (T <= pinEnd + 40) return;
      mode = 'fall'; bx = pose.x; by = pose.y; bk = pose.k; bvx = rnd(-80, 80); bvy = 0; sq = 0;      // the blob lets go and drops
    }
    if (mode === 'fall') {
      bvy += G * dt; bx += bvx * dt; by += bvy * dt; bk += (KT - bk) * Math.min(1, dt * 2.5);
      renderBlob(now);
      if (by > innerHeight + S) { mode = 'away'; Demo.pause(true); demoC.style.opacity = 0; }
      return;
    }
    const pr = play.getBoundingClientRect();
    if (mode === 'away') {
      if (pr.top < innerHeight - 20) {                                                               // footer is in view: the blob is already resting there
        mode = 'toy'; bk = KT; Demo.pause(false); Demo.set(SLEEPY); sleeping = true; hint.classList.remove('gone');
        bx = innerWidth * 0.55; by = pr.bottom - radius() - 8; bvx = 0; bvy = 0; lastTouch = now;
      } else return;
    }
    // toy mode
    if (pr.top >= innerHeight) { mode = 'away'; Demo.pause(true); demoC.style.opacity = 0; return; }
    const r = radius(), floor = pr.bottom - r - 8, ceil = pr.top + r + 6;
    if (!dragging) {
      bvy += G * dt; bx += bvx * dt; by += bvy * dt; bvx *= 1 - Math.min(1, dt * 0.4);
    }
    if (by < ceil) { by = ceil; if (bvy < 0) bvy = -bvy * 0.4; }
    if (by > floor) {
      by = floor;
      if (bvy > 200) sq = Math.min(0.35, bvy / 3500);
      bvy = Math.abs(bvy) < 160 ? 0 : -bvy * 0.42; bvx *= 0.88;
    }
    if (bx < r) { bx = r; bvx = Math.abs(bvx) * 0.5; } else if (bx > innerWidth - r) { bx = innerWidth - r; bvx = -Math.abs(bvx) * 0.5; }
    sq *= 1 - Math.min(1, dt * 9);
    if (angryUntil && now > angryUntil) { angryUntil = 0; Demo.set(HAPPY); }
    if (!sleeping && !angryUntil && !dragging && now - lastTouch > 9000) { sleeping = true; Demo.set({ shown: 0.05, sleepy: 0.6, joy: 0, anger: 0 }); }
    renderBlob(now);
  }
  const hit = e => mode === 'toy' && Math.hypot(e.clientX - bx, e.clientY - by) < radius() * 1.05;
  land.addEventListener('pointerdown', e => {
    if (!hit(e)) return;
    e.preventDefault();
    const now = performance.now();
    dragging = true; grab = { dx: e.clientX - bx, dy: e.clientY - by, x0: e.clientX, y0: e.clientY, t0: now, lt: now, moved: false };
    bvx = bvy = 0; land.setPointerCapture(e.pointerId); land.style.cursor = 'grabbing'; wake(now); hint.classList.add('gone');
  });
  land.addEventListener('pointermove', e => {
    if (!dragging) { if (mode === 'toy') land.style.cursor = hit(e) ? 'grab' : ''; return; }
    const now = performance.now(), nx = e.clientX - grab.dx, ny = e.clientY - grab.dy, dtm = Math.max(1, now - grab.lt) / 1000;
    if (Math.hypot(e.clientX - grab.x0, e.clientY - grab.y0) > 6) grab.moved = true;
    bvx = 0.5 * bvx + 0.5 * (nx - bx) / dtm; bvy = 0.5 * bvy + 0.5 * (ny - by) / dtm;
    bx = nx; by = ny; grab.lt = now;
  });
  const release = e => {
    if (!dragging) return;
    dragging = false; land.style.cursor = '';
    const now = performance.now();
    if (!grab.moved && now - grab.t0 < 500) { angry(now); return; }
    if (now - grab.lt > 90) { bvx = bvy = 0; }
    const v = Math.hypot(bvx, bvy); if (v > 2400) { bvx *= 2400 / v; bvy *= 2400 / v; }
    wake(now);
  };
  land.addEventListener('pointerup', release); land.addEventListener('pointercancel', release);

  setInterval(() => { if (moodIdx === 2) Demo.chomp(); }, 1100);
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); if (en.target.id === 'card-fb') replay(); } }), { root: land, threshold: 0.25 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  // Landing cards: interactive mini scenes
  const earViz = document.getElementById('ear-viz'), lane = document.getElementById('ear-lane'), earEl = document.getElementById('ear'), heardEl = document.getElementById('heard');
  const WORDS = ['um', 'like', 'so', 'you know', 'uh', 'basically', 'actually', 'umm'];
  let heard = 0, hoverEar = false;
  function spawnWord() {
    if (reduce || land.hidden || document.hidden || !document.getElementById('card-ear').classList.contains('in')) return;
    const w = document.createElement('span'); w.className = 'fw' + (Math.random() < 0.5 ? ' alt' : ''); w.textContent = WORDS[Math.floor(Math.random() * WORDS.length)];
    w.style.top = (14 + Math.random() * Math.max(10, lane.clientHeight - 56)) + 'px'; lane.appendChild(w);
    const dist = Math.max(60, lane.clientWidth - 130 - w.offsetWidth);
    const a = w.animate([{ transform: 'translateX(0)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translateX(${dist}px) scale(.8)`, opacity: 0.9, offset: 0.92 }, { transform: `translateX(${dist + 30}px) scale(.4)`, opacity: 0 }], { duration: hoverEar ? 1500 : 2600, easing: 'ease-in' });
    a.onfinish = () => { w.remove(); heardEl.textContent = ++heard; earEl.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 260 }); };
  }
  setInterval(spawnWord, 900); setInterval(() => { if (hoverEar) spawnWord(); }, 380);
  earViz.addEventListener('pointerenter', () => { hoverEar = true; }); earViz.addEventListener('pointerleave', () => { hoverEar = false; });

  const pv = document.getElementById('pv'), chip = document.getElementById('pv-chip'); let slouch = false, pvHover = false;
  const setPv = s => { slouch = s; pv.classList.toggle('slouch', s); chip.textContent = s ? 'Slouching' : 'Upright'; };
  setInterval(() => { if (!pvHover && !land.hidden && document.getElementById('card-posture').classList.contains('in')) setPv(!slouch); }, 2600);
  pv.addEventListener('pointerenter', () => { pvHover = true; setPv(true); }); pv.addEventListener('pointerleave', () => { pvHover = false; setPv(false); });

  const fb = document.getElementById('fb-viz');
  function replay() { fb.classList.remove('play'); void fb.offsetWidth; fb.classList.add('play'); }
  setInterval(() => { if (!land.hidden && document.getElementById('card-fb').classList.contains('in')) replay(); }, 7500);
  fb.addEventListener('pointerenter', replay);

  let last = performance.now();
  let heroH = hero.offsetHeight;
  addEventListener('resize', () => { heroH = hero.offsetHeight; });
  document.getElementById('to-top').addEventListener('click', () => land.scrollTo({ top: 0, behavior: 'smooth' }));

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000), t = now / 1000; last = now;
    // Once the cream section covers the hero, stop drawing the stage blob, sparkles and edge (keeps scrolling smooth)
    const covered = !land.hidden && land.scrollTop > heroH - 40;
    Monster.pause(covered);
    sx.clearRect(0, 0, SW, SH);
    if (!covered) {
      for (const p of parts) {
        p.y -= p.v * dt; if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
        const x = (p.x + Math.sin(t * p.w + p.ph) * 0.015) * SW, y = p.y * SH;
        const a = 0.35 + 0.65 * Math.abs(Math.sin(t * p.w * 2 + p.ph));
        sx.save(); sx.translate(x, y); sx.rotate(p.rot + t * p.rs);
        sx.shadowColor = 'rgba(255,210,120,.9)'; sx.shadowBlur = p.s * 3;
        sx.fillStyle = `rgba(255,226,150,${a})`; sx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s);
        sx.restore();
      }
      drawEdge(t);
    }
    blobTick(dt, now);
    cursor(dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();