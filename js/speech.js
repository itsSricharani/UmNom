// Mic + filler word counting. Fillers are counted from live (interim) text so the blob reacts instantly.
const Speech = (() => {
  const LANG = 'en-IN'; // change to 'en-US', 'en-GB' etc. if recognition feels off
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const SOUND = /^(um+|uh+|erm?|ah+|hmm+)$/;
  const SINGLE = new Set(['basically', 'actually', 'literally']);
  const LIKE_PREV = new Set(['i', 'you', 'we', 'they', 'who', 'people', 'would', "wouldn't", 'do', "don't", 'did', "didn't", 'will', 'might', 'could', 'should', "i'd", "you'd", "we'd", "they'd", 'to', 'looks', 'look', 'looked', 'feels', 'feel', 'felt', 'sounds', 'sound', 'seems', 'seem', 'something', 'anything', 'nothing', 'someone', 'just', 'much', 'exactly', 'quite']);
  const LIKE_NEXT = new Set(['to']);
  const KIND_PREV = new Set(['a', 'an', 'the', 'what', 'this', 'that', 'these', 'those', 'any', 'every', 'some', 'one', 'another', 'same', 'different', 'which', 'whatever']);

  // Counts a word as a filler only when the surrounding words suggest it is a verbal tic.
  function findFillers(text) {
    const w = text.toLowerCase().replace(/[^a-z'\s]/g, ' ').split(/\s+/).filter(Boolean);
    const out = [];
    for (let i = 0; i < w.length; i++) {
      const cur = w[i], prev = w[i - 1] || '', next = w[i + 1] || '';
      if (SOUND.test(cur) || SINGLE.has(cur)) out.push(cur);
      else if (cur === 'like') { if (!LIKE_PREV.has(prev) && !LIKE_NEXT.has(next)) out.push('like'); }
      else if ((cur === 'kind' || cur === 'sort') && next === 'of') { if (!KIND_PREV.has(prev)) out.push(cur + ' of'); i++; }
      else if (cur === 'you' && next === 'know') { out.push('you know'); i++; }
      else if (cur === 'i' && next === 'mean') { out.push('i mean'); i++; }
    }
    return out;
  }
  let rec = null, active = false, cb = {}, archive = '', sessionText = '', counts = {}, credited = {};

  function build() {
    rec = new SR();
    rec.continuous = true; rec.interimResults = true; rec.lang = LANG;
    rec.onstart = () => { credited = {}; };
    rec.onresult = e => {
      let text = '';
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript + ' ';
      sessionText = text;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const found = findFillers(e.results[i][0].transcript);
        const prev = credited[i] || 0;
        if (found.length > prev) {
          const fresh = found.slice(prev); credited[i] = found.length;
          fresh.forEach(w => { counts[w] = (counts[w] || 0) + 1; });
          if (cb.onFiller) cb.onFiller(fresh);
        }
      }
      if (cb.onText) cb.onText((archive + sessionText).slice(-90));
    };
    rec.onerror = e => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        active = false;
        if (cb.onError) cb.onError('Microphone blocked. Allow mic access and try again.');
      }
    };
    rec.onend = () => { archive += sessionText; sessionText = ''; if (active) tryStart(0); };
  }

  function tryStart(n) {
    if (!active) return;
    try { rec.start(); } catch (e) { if (n < 15) setTimeout(() => tryStart(n + 1), 250); }
  }

  function fresh() {
    if (rec) { rec.onend = null; archive += sessionText; sessionText = ''; try { rec.abort(); } catch (e) {} }
    build(); tryStart(0);
  }

  return {
    supported: () => !!SR,
    start(h) { cb = h || {}; archive = ''; sessionText = ''; counts = {}; active = true; fresh(); },
    pause() { active = false; try { rec.stop(); } catch (e) {} },
    resume() { active = true; fresh(); },
    stop() { active = false; try { rec.stop(); } catch (e) {} },
    result: () => ({ transcript: (archive + sessionText).replace(/\s+/g, ' ').trim(), counts })
  };
})();