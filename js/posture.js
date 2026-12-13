// Webcam slouch detection with MediaPipe Pose (runs fully in the browser).
const Posture = (() => {
  let pose = null, stream = null, video = null, loopOn = false, lastSend = 0;
  let autoSamples = [], calibrating = false, samples = [], baseline = null, badSince = null;
  const state = { available: false, slouching: false, calibrated: false, visible: false };

  async function init(videoEl) {
    video = videoEl;
    stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false });
    video.srcObject = stream; await video.play();
    if (!pose) {
      pose = new Pose({ locateFile: f => `https://cdn.jsdelivr.net/npm/@mediapipe/pose@0.5.1675469404/${f}` });
      pose.setOptions({ modelComplexity: 0, smoothLandmarks: true, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
      pose.onResults(onResults);
      await pose.initialize();
    }
    state.available = true; loopOn = true; requestAnimationFrame(tick);
  }

  async function tick(ts) {
    if (!loopOn) return;
    if (ts - lastSend > 66 && video.readyState >= 2) {
      lastSend = ts;
      try { await pose.send({ image: video }); } catch (e) {}
    }
    requestAnimationFrame(tick);
  }

  function onResults(r) {
    const lm = r.poseLandmarks;
    if (!lm) { state.visible = false; return; }
    const L = lm[11], R = lm[12], N = lm[0];
    if ([L, R, N].some(p => p.visibility < 0.5)) { state.visible = false; return; }
    state.visible = true;
    const w = Math.hypot(L.x - R.x, L.y - R.y);
    if (w < 0.05) return;
    // How far the nose sits above the shoulder line, relative to shoulder width.
    const ratio = ((L.y + R.y) / 2 - N.y) / w;
    if (calibrating) { samples.push(ratio); return; }
    if (baseline === null) {
      // Fallback: if the countdown calibration missed you, learn a baseline from the first steady frames.
      autoSamples.push(ratio);
      if (autoSamples.length >= 20) { autoSamples.sort((a, b) => a - b); baseline = autoSamples[10]; state.calibrated = true; autoSamples = []; }
      return;
    }
    const bad = ratio < baseline * 0.88, now = performance.now();
    if (bad) { if (badSince === null) badSince = now; state.slouching = now - badSince > 1000; }
    else { badSince = null; state.slouching = false; }
  }

  async function calibrate(ms) {
    samples = []; calibrating = true;
    await new Promise(r => setTimeout(r, ms));
    calibrating = false;
    if (samples.length < 5) { baseline = null; state.calibrated = false; return false; }
    samples.sort((a, b) => a - b);
    baseline = samples[Math.floor(samples.length / 2)];
    state.calibrated = true; badSince = null; state.slouching = false;
    return true;
  }

  function stop() {
    loopOn = false;
    if (stream) stream.getTracks().forEach(t => t.stop());
    if (video) video.srcObject = null;
    stream = null; baseline = null; autoSamples = []; badSince = null;
    Object.assign(state, { available: false, slouching: false, calibrated: false, visible: false });
  }

  return { init, calibrate, stop, state };
})();