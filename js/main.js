const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const FILLER_STEP = 0.09;     // growth per filler word (about 11 fillers = swallowed)
const SLOUCH_RATE = 0.015;    // growth per second while slouching
const CALM_RATE = 0.004;      // blob slowly relaxes while you speak well
const BREATHE_SECONDS = 10;

let duration = 60, state = 'idle', remaining = 0, growth = 0, camOk = false;
let stats, last = 0;

const show = id => {
  ['landing', 'screen-setup', 'screen-prep', 'hud', 'screen-results'].forEach(s => { $(s).hidden = s !== id; });
  if (id === 'screen-setup') requestAnimationFrame(syncWheels);
};
const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

['begin', 'begin2'].forEach(id => $(id).addEventListener('click', () => Wipe.run(() => show('screen-setup'))));

// ---- Time picker: quick picks + iPhone-style wheels (10 sec to 3 min) ----
const MINS = [0, 1, 2, 3], SECS = Array.from({ length: 12 }, (_, i) => i * 5), ROW = 44;
const wMin = $('w-min'), wSec = $('w-sec');
const fillWheel = (el, vals, pad) => { el.innerHTML = vals.map(v => `<div class="wi">${String(v).padStart(pad, '0')}</div>`).join(''); };
fillWheel(wMin, MINS, 1); fillWheel(wSec, SECS, 2);
const idxOf = el => Math.max(0, Math.round(el.scrollTop / ROW));
const goTo = (el, i, smooth) => el.scrollTo({ top: i * ROW, behavior: smooth ? 'smooth' : 'auto' });
const markSel = (el, i) => [...el.children].forEach((c, k) => c.classList.toggle('sel', k === i));
function markPresets() {
  document.querySelectorAll('.dur').forEach(b => b.classList.toggle('active', +b.dataset.sec === duration));
}
function syncWheels() {
  const mi = MINS.indexOf(Math.floor(duration / 60)), si = SECS.indexOf(duration % 60);
  goTo(wMin, mi, false); goTo(wSec, si, false); markSel(wMin, mi); markSel(wSec, si); markPresets();
}
function applyWheels() {
  let m = MINS[Math.min(idxOf(wMin), MINS.length - 1)], s = SECS[Math.min(idxOf(wSec), SECS.length - 1)];
  if (m >= 3) s = 0;                  // 3:00 is the maximum
  if (m * 60 + s < 10) s = 10;        // 0:10 is the minimum
  duration = m * 60 + s;
  const si = SECS.indexOf(s);
  if (idxOf(wSec) !== si) goTo(wSec, si, true);
  markSel(wMin, MINS.indexOf(m)); markSel(wSec, si); markPresets();
}
let wheelTimer;
[wMin, wSec].forEach(el => el.addEventListener('scroll', () => {
  markSel(el, Math.min(idxOf(el), el.children.length - 1));
  clearTimeout(wheelTimer); wheelTimer = setTimeout(applyWheels, 90);
}));
document.querySelectorAll('.dur').forEach(b => b.addEventListener('click', () => { duration = +b.dataset.sec; syncWheels(); }));

// ---- Brand link: back to the landing page ----
function goHome() {
  state = 'idle'; Monster.snap(0); Monster.setSlouch(false);
  show('landing'); $('landing').scrollTop = 0;
}
$('brand').addEventListener('click', () => {
  if (!$('landing').hidden) $('landing').scrollTo({ top: 0, behavior: 'smooth' });
  else goHome();
});

if (!Speech.supported()) $('warn').textContent = 'Speech recognition is not supported in this browser. Please use Chrome or Edge.';

$('start').addEventListener('click', async () => {
  if (!Speech.supported()) return;
  $('start').disabled = true; $('warn').textContent = 'Requesting mic and camera...';
  try { (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach(t => t.stop()); }
  catch { $('warn').textContent = 'Microphone blocked. Allow mic access and try again.'; $('start').disabled = false; return; }
  try { await Posture.init($('cam')); camOk = true; } catch { camOk = false; }
  $('warn').textContent = ''; $('start').disabled = false;
  prep();
});

async function prep() {
  const topic = TOPICS[Math.floor(Math.random() * TOPICS.length)];
  stats = { topic, fillers: 0, slouchSec: 0, swallows: 0, counts: {} };
  growth = 0; Monster.snap(0); Monster.setSlouch(false);
  $('prep-topic').textContent = topic; $('hud-topic').textContent = topic;
  document.body.classList.add('in-session');
  show('screen-prep'); state = 'prep';
  const calib = camOk ? Posture.calibrate(5000) : null;
  for (let i = 5; i >= 1; i--) { $('prep-count').textContent = i; await sleep(1000); }
  if (calib) await calib;
  startTalk();
}

function startTalk() {
  remaining = duration; state = 'running';
  $('s-fill').textContent = 0; $('s-swal').textContent = 0; $('hud-text').textContent = '';
  show('hud');
  Speech.start({
    onFiller: words => {
      if (state !== 'running') return;
      stats.fillers += words.length; growth += FILLER_STEP * words.length;
      Monster.chomp(); $('s-fill').textContent = stats.fillers;
    },
    onText: t => { $('hud-text').textContent = t; },
    onError: msg => { alert(msg); finish(); }
  });
}

async function swallowed() {
  state = 'swallow'; Speech.pause();
  while (Monster.shown() < 0.98) await sleep(50);
  stats.swallows++; $('s-swal').textContent = stats.swallows;
  state = 'breathe'; $('breathe').hidden = false;
  for (let i = BREATHE_SECONDS; i >= 1; i--) {
    $('breathe-sec').textContent = i;
    $('breathe-text').textContent = i > BREATHE_SECONDS / 2 ? 'Breathe in' : 'Breathe out';
    await sleep(1000);
  }
  $('breathe').hidden = true;
  growth = 0.12; Monster.setTarget(growth); Monster.setSlouch(false);
  state = 'running'; Speech.resume();
}

function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (state === 'running') {
    remaining -= dt;
    const slouching = camOk && Posture.state.slouching;
    if (slouching) { stats.slouchSec += dt; growth += SLOUCH_RATE * dt; }
    else growth = Math.max(0, growth - CALM_RATE * dt);
    Monster.setSlouch(slouching);
    $('s-posture').textContent = !camOk ? 'No camera' : !Posture.state.visible ? 'Shoulders not in view' : slouching ? 'Slouching' : 'Upright';
    $('hud-timer').textContent = fmt(remaining);
    growth = Math.min(1, growth); Monster.setTarget(growth);
    if (growth >= 1) swallowed();
    else if (remaining <= 0) finish();
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

const CIRC = 339.3;
function countUp(el, to, ms) {
  const t0 = performance.now();
  (function step(now) { const p = Math.min(1, (now - t0) / ms); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); })(t0);
}

async function finish() {
  if (state === 'done') return;
  state = 'done'; Speech.stop();
  document.body.classList.remove('in-session');
  await Curtains.close();                       // curtains shut, "Calculating your score" shows
  const { transcript, counts } = Speech.result();
  Posture.stop(); Monster.setSlouch(false); Monster.setTarget(0.1);
  stats.counts = counts;
  const words = transcript ? transcript.split(/\s+/).length : 0;
  const mins = duration / 60, per = Math.max(mins, 1), wpm = Math.round(words / mins);
  const slouchPct = camOk ? Math.round(stats.slouchSec / duration * 100) : null;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  const raw = 100 - (stats.fillers / per) * 4 - (slouchPct || 0) * 0.3 - (stats.swallows / per) * 5;
  const delivery = Math.max(0, Math.min(100, Math.round(raw * Math.min(1, wpm / 70))));

  const aiCall = words < 10 ? Promise.resolve(null)
    : Promise.race([AI.getFeedback({ topic: stats.topic, transcript, seconds: duration }), sleep(70000).then(() => null)]).catch(() => null);
  const [ai] = await Promise.all([aiCall, sleep(1600)]);

  const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const rel = ai && Number.isFinite(+ai.relevance) ? Math.max(0, Math.min(10, Math.round(+ai.relevance))) : null;
  const overall = rel === null ? delivery : Math.round(0.4 * delivery + 0.6 * rel * 10);

  $('score-topic').textContent = stats.topic;
  $('score-sub').textContent = rel === null ? 'delivery score' : 'overall score';
  $('score-sum').textContent = ai && ai.summary ? ai.summary
    : words < 10 ? 'Not enough speech to judge. Try again and keep talking.'
    : 'Written feedback was unavailable this time, so this score reflects your delivery only.';
  $('stats-grid').innerHTML = [
    [stats.fillers, top ? 'Fillers (mostly "' + esc(top[0]) + '")' : 'Fillers'],
    [slouchPct === null ? 'n/a' : slouchPct + '%', 'Time slouching'],
    [stats.swallows, 'Times swallowed'],
    [wpm, 'Words per minute'],
    [rel === null ? 'n/a' : rel + '/10', 'Stayed on topic'],
    [delivery, 'Delivery score']
  ].map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
  $('fb-good-tab').hidden = $('fb-tip-tab').hidden = !ai;
  if (ai) { $('fb-good').textContent = ai.strength || ''; $('fb-tip').textContent = ai.tip || ''; }

  const ring = $('ring'); $('score').textContent = '0';
  ring.style.transition = 'none'; ring.style.strokeDashoffset = CIRC; ring.getBoundingClientRect();
  show('screen-results'); $('screen-results').scrollTop = 0;
  Curtains.open();                              // curtains part to reveal the card
  await sleep(500);
  ring.style.transition = ''; ring.style.strokeDashoffset = CIRC * (1 - overall / 100);
  countUp($('score'), overall, 1400);
}

$('again').addEventListener('click', () => { Monster.snap(0); state = 'idle'; show('screen-setup'); });
$('home').addEventListener('click', () => Wipe.run(goHome));