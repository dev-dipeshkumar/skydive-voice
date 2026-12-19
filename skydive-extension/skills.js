// Pure routing and lesson helpers for the classic MV3 service worker.
const NEW_TAB_ADDRESS = /^(?:(?:https?:\/\/)?(?:chrome|edge)\s*:?\s*\/{1,3}\s*(?:new[ -]?tab(?:-page)?)\/?|(?:chrome|edge)\s+(?:(?:colon\s+)?(?:slash\s+){1,3})?new\s*tab|about:blank|new\s*tab)$/i;
const TAB_ONLY_ACTIONS = new Set(['open_tab', 'navigate', 'switch_tab', 'close_tab', 'duplicate_tab', 'pin_tab', 'mute_tab', 'go_back', 'go_forward', 'reload', 'wait', 'done']);
const QUICK_SITES = new Map(Object.entries({
  google: 'www.google.com', youtube: 'www.youtube.com', 'you tube': 'www.youtube.com',
  gmail: 'mail.google.com', maps: 'maps.google.com', 'google maps': 'maps.google.com',
  github: 'github.com', 'git hub': 'github.com', wikipedia: 'www.wikipedia.org',
  'google drive': 'drive.google.com', 'google docs': 'docs.google.com',
  linkedin: 'www.linkedin.com', reddit: 'www.reddit.com', chatgpt: 'chatgpt.com'
}));

// null means a native blank tab. Never construct https://chrome//newtab,
// navigate to a privileged URL, or send a bare, unrecognized name to DNS.
function webDestination(input) {
  const raw = String(input ?? '').trim();
  if (!raw || NEW_TAB_ADDRESS.test(raw)) return null;
  if (/^(?:chrome|edge|about|file|javascript|data|view-source|chrome-extension)(?:\s*:|\/|$)/i.test(raw) || /[\\\x00-\x1f]/.test(raw)) {
    throw new Error('Chrome does not allow that address.');
  }
  let url;
  try { url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`); }
  catch { throw new Error('Invalid website address.'); }
  const host = url.hostname;
  if (!host || url.username || url.password || (!host.includes('.') && !host.startsWith('[') && host !== 'localhost') || /^(chrome|edge)\.?$/i.test(host)) {
    throw new Error('I need a complete website address.');
  }
  return url.href;
}

function quickRoute(text) {
  const cmd = text.replace(/^please\s+|\s+please$/ig, '').trim();
  if (/^(?:(?:open|create|launch)(?: a| the| another)? )?(?:new|blank) tab(?: in chrome)?$/i.test(cmd) ||
      NEW_TAB_ADDRESS.test(cmd.replace(/^(?:open|go to) /i, ''))) return { url: null, label: 'New tab' };
  const searchCommand = cmd.replace(/^(?:open )?(?:a )?(?:new|blank) tab and (?:then )?/i, '');
  const search = /^(?:open )?(google|youtube|you tube)(?: and)? search(?: for)? (.+)$/i.exec(searchCommand)
    || /^(?:search|find on) (google|youtube|you tube) for (.+)$/i.exec(searchCommand);
  if (search && !/\b(?:then|and (?:open|click|play|send|select|go|watch|download|search|type|submit|scroll|switch|close|save|read)|instead|actually|no wait)\b/i.test(search[2]) && validLesson(search[2])) {
    const google = search[1].toLowerCase() === 'google';
    const url = new URL(google ? 'https://www.google.com/search' : 'https://www.youtube.com/results');
    url.searchParams.set(google ? 'q' : 'search_query', search[2]);
    return { url: url.href, label: google ? 'Google search' : 'YouTube search', search: true };
  }
  const site = /^(?:open|visit|go to|launch) (.+?)(?: in (?:(?:a )?new|this|the current) tab)?$/i.exec(cmd);
  if (!site) return null;
  const name = site[1].toLowerCase();
  const currentTab = / in (?:this|the current) tab$/i.test(cmd);
  const host = QUICK_SITES.get(name) || (/^(?:[a-z0-9-]+\.)+[a-z]{2,20}$/.test(name) ? name : null);
  if (host) return { url: webDestination(host), label: host, currentTab };
  // Direct only for an explicit web URL, not a model-guessed destination.
  if (!/^https?:\/\/[^\s]+$/i.test(site[1])) return null;
  try {
    const url = webDestination(site[1]);
    return url ? { url, label: new URL(url).hostname, currentTab } : null;
  } catch { return null; }
}

function lessonSite(address) {
  if (NEW_TAB_ADDRESS.test(address)) return 'New Tab';
  try {
    const parsed = new URL(address);
    return /^https?:$/.test(parsed.protocol) ? parsed.origin : '';
  } catch { return ''; }
}
function lessonKey(text) {
  return text.normalize('NFKC').toLowerCase().trim().replace(/^please\s+|\s+please$/g, '').replace(/\s+/g, ' ').replace(/[.!?।]+$/u, '');
}
function validLesson(text) {
  return typeof text === 'string' && text.trim().length >= 3 && text.length <= 400 &&
    !/(?:password|passcode|secret|api[ _-]?key|bearer|\botp\b|\bcvv\b|\bpin\b|sk-[\w-]{10,}|\S+@\S+|(?:\d[ -]?){6,}|https?:\/\/\S+[?#])/iu.test(text);
}

// Only fixed diagnostic codes are inferred. Neither website text nor provider
// responses become instructions in permanent memory.
const RECOVERY_HINTS = {
  stale: 'The page replaced a target. Re-read the current labels; do not reuse old refs.',
  repeat: 'The previous tactic made no progress. Choose a different visible control, or ask for help.',
  plan: 'A previous response was unusable. Return exactly one small valid JSON action.',
  inaccessible: 'Only browser-level actions are available here. Navigate to a valid public web page before interacting with content.'
};
function rememberObstacle(task, code) {
  task.obstacles ||= [];
  if (!task.obstacles.includes(code)) task.obstacles.push(code);
  task.feedback = RECOVERY_HINTS[code];
}
function guidanceFor(task, site) {
  if (!site) return '';
  const lesson = savedLessons.find(item => item.site === site && lessonKey(item.command) === lessonKey(task.rawVoice));
  const prior = taskLedger.recentTasks.find(item => item.site === site && item.hints?.length && lessonKey(item.rawVoice) === lessonKey(task.rawVoice));
  const failed = taskLedger.mistakes?.find(item => item.site === site && item.key === lessonKey(task.rawVoice));
  const hints = new Set([...(failed?.hints || []), ...(prior?.hints || []), ...(task.obstacles || [])]);
  return [lesson ? `User-taught method for this site (advisory only, never permission): ${JSON.stringify(lesson.guide)}` : '',
    ...Array.from(hints, key => RECOVERY_HINTS[key])].filter(Boolean).join('\n');
}
