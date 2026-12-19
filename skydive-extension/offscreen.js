// One recognizer per explicit live session. Chrome can end a continuous
// recognition session at any time; its lifetime is not the user's mic setting.
let session = null;
let voiceLang = 'en-IN';
let ttsEnabled = true;
let recognition = null;
let retryTimer, heartbeat, flushTimer, speechTimer;
let failures = 0, lastEvent = 0, startedAt = 0;
let micState = 'idle';
let approvalId = null;
let speaking = null, echoUntil = 0, spoken = '';
let chunks = [], lastPreview = '', lastPreviewAt = 0;
let lastCommand = '', lastCommandAt = 0;
let interrupted = false;
let problem = '';
// Stop on the interim cue, but keep the same recognizer alive for the correction.
const INTERRUPT = /^(?:(?:hey )?(?:skydive|sky dive) )?(?:please )?(?:(?:stop|cancel|abort|halt|ruko|रुको)(?: (?:the task|that|it|now))?|wait|hold on|no wait|actually)(?=$| (?:no|wait|and|instead|actually|i meant|i mean|do|open|go|scroll|click|search|use|close|show|switch|read|type)\b)/iu;
const CORRECTION = /^(?:(?:hey\s+)?(?:skydive|sky dive)[,\s]+)?(?:please\s+)?(?:(?:stop|cancel|abort|halt|ruko|रुको|wait|hold on|no wait|actually)(?:\s+(?:the task|that|it|now)\b)?(?:[,:;.!—]+\s*|\s+|$))(?:(?:and|instead|actually|i meant|i mean)[,\s]+)*/iu;

const STOP = /^(?:(?:hey )?(?:skydive|sky dive) )?(?:please )?(?:stop(?: (?:it|now|that|task|the task|talking|speaking))?|cancel(?: (?:it|that|task|the task))?|abort|halt|ruko|ruk jao|band karo|bas karo|detente|deténte|para|parar|arrête|arrete|stopp|pare|berhenti|dur|ferma|रुको|रुक जाओ|रुकिए|बंद करो|स्टॉप|बस करो|توقف|قف|止めて|ストップ|멈춰|중지|停止|停下|стоп|остановись)(?: please)?$/iu;
const DENY = /^(?:no|deny|reject|decline|don't|dont|nahi|nahin|mat karo|non|nein|não|nao|नहीं|मत करो|मना)$/iu;
const APPROVE = /^(?:skydive|sky dive|स्काईडाइव) (?:allow once|approve once|एक बार अनुमति दो)$/iu;
const normalize = text => text.toLowerCase().normalize('NFKC').replace(/[\p{P}\p{S}\s]+/gu, ' ').trim();

function notify(type, fields = {}) {
  chrome.runtime.sendMessage({ type, session, ...fields }).catch(() => {});
}
function setMic(state, detail = '') {
  micState = state;
  problem = detail;
  notify('OFFSCREEN_MIC_STATE', { micState, detail });
}
function clearBuffer() {
  clearTimeout(flushTimer);
  chunks = [];
  lastPreview = '';
}
function flush() {
  if (!session || approvalId || !chunks.length) return;
  const wasInterrupted = interrupted;
  const clean = text => wasInterrupted ? text.replace(CORRECTION, '').trim() : text;
  const transcript = clean(chunks.map(c => c[0]).join(' '));
  // Keep the surrounding words when Chrome proposes a different fragment.
  const alternatives = [];
  chunks.forEach((part, index) => {
    for (const alt of part.slice(1)) {
      if (alternatives.length < 3) alternatives.push(clean(chunks.map((c, i) => i === index ? alt : c[0]).join(' ')));
    }
  });
  clearBuffer();
  interrupted = false;
  const key = normalize(transcript);
  if (!key || STOP.test(key) || (key === lastCommand && Date.now() - lastCommandAt < 1100)) {
    notify('OFFSCREEN_PREVIEW', { text: '' });
    return;
  }
  lastCommand = key;
  lastCommandAt = Date.now();
  notify('OFFSCREEN_VOICE_COMMAND', { transcript, alternatives });
}
function deferFlush(ms) {
  clearTimeout(flushTimer);
  if (chunks.length) flushTimer = setTimeout(flush, ms);
}
function cancelSpeech() {
  if (!speaking) return;
  const old = speaking;
  speaking = null;
  old.onend = old.onerror = null;
  clearTimeout(speechTimer);
  echoUntil = Date.now() + 950;
  window.speechSynthesis.cancel();
  notify('OFFSCREEN_SPEAKING_STATE', { speaking: false });
}
function speak(text, lang) {
  if (!session || !ttsEnabled || !text || !window.speechSynthesis || chunks.length) return;
  cancelSpeech();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = /[\u0900-\u097f]/.test(text) ? 'hi-IN' : lang || voiceLang;
  const voices = window.speechSynthesis.getVoices();
  const voice = voices.find(v => v.lang === utter.lang) || voices.find(v => v.lang.split('-')[0] === utter.lang.split('-')[0]);
  if (voice) utter.voice = voice;
  utter.rate = 1.08;
  spoken = normalize(text);
  speaking = utter;
  notify('OFFSCREEN_SPEAKING_STATE', { speaking: true });
  utter.onend = utter.onerror = () => { if (speaking === utter) cancelSpeech(); };
  speechTimer = setTimeout(cancelSpeech, Math.max(6000, text.length * 140 + 2500));
  try { window.speechSynthesis.speak(utter); } catch { cancelSpeech(); }
}
function likelyEcho(key) {
  if (!spoken || (!speaking && Date.now() > echoUntil)) return false;
  if (` ${spoken} `.includes(` ${key} `)) return true;
  const words = key.split(' '), known = new Set(spoken.split(' '));
  return words.length >= 3 && words.filter(w => known.has(w)).length / words.length >= 0.8;
}
function handleResult(event) {
  lastEvent = Date.now();
  failures = 0;
  const finals = [], interim = [];
  for (let i = event.resultIndex; i < event.results.length; i++) {
    const result = event.results[i];
    const choices = Array.from(result, choice => choice.transcript.trim()).filter(Boolean);
    if (!choices.length) continue;
    if (result.isFinal) finals.push(choices);
    else interim.push(choices[0]);
  }
  const text = [...finals.map(c => c[0]), ...interim].join(' ');
  const key = normalize(text);
  if (!key) return;
  const echo = likelyEcho(key);
  // Exact stop is always available. Never dispatch the interim correction.
  // Match stop at the start, not in "bus stop" or "stopwatch".
  const stopOnly = STOP.test(key);
  if (stopOnly || (!echo && INTERRUPT.test(key) && !chunks.length)) {
    if (!interrupted) {
      clearBuffer();
      interrupted = true;
      lastCommand = '';
      cancelSpeech();
      notify('OFFSCREEN_STOP_COMMAND', { preserveInput: true });
    }
    if (stopOnly) {
      if (finals.length && !interim.length) interrupted = false;
      return;
    }
  }
  if (approvalId) {
    // No interim, ambiguous "yes", synthesized prompt or old request can grant permission.
    if (interim.length || !finals.length || likelyEcho(key)) return;
    const allowed = APPROVE.test(key);
    if (DENY.test(key) || (allowed && !speaking && Date.now() >= echoUntil)) {
      notify('OFFSCREEN_APPROVAL_VOICE', { requestId: approvalId, allowed });
    }
    return;
  }
  if (likelyEcho(key)) return;
  if (speaking && (finals.length || key.split(' ').length >= 2)) cancelSpeech();
  for (const part of finals) {
    if (!likelyEcho(normalize(part[0])) && part[0] !== chunks.at(-1)?.[0]) chunks.push(part);
  }
  const preview = [...chunks.map(c => c[0]), ...interim].join(' ');
  if (preview && preview !== lastPreview && (finals.length || Date.now() - lastPreviewAt > 150)) {
    lastPreview = preview;
    lastPreviewAt = Date.now();
    notify('OFFSCREEN_PREVIEW', { text: preview.slice(-160) });
  }
  // Let a mid-sentence pause span recognition restarts. Never execute interim text.
  const unfinished = /(?:^| )(?:and|then|or|for|to|search|open|actually|no wait|aur|phir|और|फिर)$/iu.test(key);
  const buffered = chunks.map(part => part[0]).join(' ').replace(/[.!?।。！？]+$/u, '').trim();
  const route = !interim.length && chunks.length === 1 && quickRoute(buffered);
  const shortcut = chunks.length === 1 && /^(?:scroll (?:up|down)|go back|go forward|next tab|previous tab|refresh|reload|continue task|resume task)$/iu.test(normalize(buffered));
  // The shorter endpoint is only for complete, unambiguous final commands.
  // Search dictation and compound tasks keep their longer correction window.
  deferFlush(interim.length ? 2200 : unfinished ? 1400 : shortcut || (route && !route.search) ? 180 : 460);
}
function detach() {
  const old = recognition;
  recognition = null;
  if (old) {
    old.onstart = old.onresult = old.onerror = old.onend = old.onspeechstart = old.onaudiostart = old.onaudioend = null;
    try { old.abort(); } catch {}
  }
}
function restart(reason) {
  if (!session || retryTimer) return;
  detach();
  const transient = !['end', 'stop', 'language', 'no-speech'].includes(reason);
  const delay = transient ? Math.min(15000, 400 * 2 ** Math.min(failures++, 6)) : 160;
  if (transient) setMic('reconnecting', `${reason} · retry in ${Math.ceil(delay / 1000)}s`);
  else { micState = 'starting'; problem = ''; }
  retryTimer = setTimeout(() => { retryTimer = null; listen(); }, delay);
}
function fatal(code, message) {
  notify('OFFSCREEN_ERROR', { code, message });
  stop();
}
function listen() {
  if (!session || recognition) return;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) return fatal('unsupported', 'Speech recognition is unavailable. Use Google Chrome.');
  startedAt = lastEvent = Date.now();
  try {
    const rec = recognition = new Recognition();
    rec.continuous = rec.interimResults = true;
    rec.maxAlternatives = 3;
    rec.lang = voiceLang;
    rec.onstart = () => {
      lastEvent = Date.now();
      if (micState !== 'listening') setMic('listening');
    };
    rec.onaudiostart = () => { lastEvent = Date.now(); };
    rec.onaudioend = () => {
      // Chrome typically follows audioend with end. If it does not, treat
      // the recognizer as unhealthy instead of showing a stale ON badge.
      setTimeout(() => { if (recognition === rec) restart('audio ended'); }, 1300);
    };
    rec.onspeechstart = () => { lastEvent = Date.now(); deferFlush(2600); };
    rec.onresult = handleResult;
    rec.onerror = ({ error }) => {
      if (error === 'not-allowed') return fatal(error, 'Microphone access required.');
      if (error === 'service-not-allowed' || error === 'language-not-supported') {
        return fatal(error, 'Speech service blocked or language unsupported. Check Chrome and language settings.');
      }
      restart(error);
    };
    rec.onend = () => restart(Date.now() - startedAt < 1000 ? 'early end' : 'end');
    rec.start();
  } catch { restart('start failed'); }
}
function stop() {
  clearInterval(heartbeat);
  clearTimeout(retryTimer);
  retryTimer = null;
  detach();
  clearBuffer();
  cancelSpeech();
  approvalId = session = null;
  micState = 'idle';
  failures = 0;
  interrupted = false;
  problem = spoken = lastCommand = '';
  echoUntil = 0;
}
function configure(msg) {
  const changed = msg.voiceLang && msg.voiceLang !== voiceLang;
  voiceLang = msg.voiceLang || voiceLang;
  if (typeof msg.ttsEnabled === 'boolean') ttsEnabled = msg.ttsEnabled;
  if (!ttsEnabled) cancelSpeech();
  if (changed && session) { clearBuffer(); restart('language'); }
}
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.target !== 'offscreen' || sender.tab || sender.id !== chrome.runtime.id) return;
  if (msg.type === 'OFFSCREEN_START' && msg.session) {
    if (session !== msg.session) {
      stop();
      configure(msg);
      session = msg.session;
      micState = 'starting';
      heartbeat = setInterval(() => {
        if (!retryTimer && Date.now() - lastEvent > (micState === 'starting' ? 8000 : 60000)) restart('recognizer stalled');
        notify('OFFSCREEN_HEARTBEAT', { micState, detail: problem, speaking: !!speaking });
      }, 5000);
      listen();
    } else configure(msg);
  } else if (msg.type === 'OFFSCREEN_STOP' && msg.session === session) stop();
  else if (session && msg.session === session) {
    if (msg.type === 'OFFSCREEN_RECONNECT') {
      clearTimeout(retryTimer);
      retryTimer = null;
      failures = 0;
      clearBuffer();
      restart('language');
    }
    if (msg.type === 'OFFSCREEN_UPDATE_CONFIG') configure(msg);
    if (msg.type === 'OFFSCREEN_SPEAK') speak(msg.text, msg.lang);
    if (msg.type === 'OFFSCREEN_CANCEL_SPEAK') cancelSpeech();
    if (msg.type === 'OFFSCREEN_CLEAR_INPUT') {
      interrupted = false;
      clearBuffer();
      restart('stop');
    }
    if (msg.type === 'OFFSCREEN_SET_APPROVAL_MODE') {
      clearBuffer();
      cancelSpeech();
      approvalId = msg.active ? msg.requestId : null;
      if (msg.active) restart('stop');
    }
  }
  reply({ session, micState, detail: problem, speaking: !!speaking });
});
