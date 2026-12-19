const voiceLangSelect = document.getElementById("voiceLangSelect");
const ttsLabel = document.getElementById("ttsLabel");
const providerSelect = document.getElementById("providerSelect");
const apiKeyField = document.getElementById("apiKeyField");
const apiKeyInput = document.getElementById("apiKeyInput");
const toggleKeyBtn = document.getElementById("toggleKeyBtn");
const ollamaField = document.getElementById("ollamaField");
const ollamaUrlInput = document.getElementById("ollamaUrlInput");
const freeOnlyToggle = document.getElementById("freeOnlyToggle");
const ttsToggle = document.getElementById("ttsToggle");
const useVisionToggle = document.getElementById("useVisionToggle");
const modelSearch = document.getElementById("modelSearch");
const modelSelect = document.getElementById("modelSelect");
const manualModelInput = document.getElementById("manualModelInput");
const statusBadge = document.getElementById("statusBadge");
const discoveryStatus = document.getElementById("discoveryStatus");
const saveBtn = document.getElementById("saveBtn");
const startVoiceBtn = document.getElementById("startVoiceBtn");
const toast = document.getElementById("toast");

let discoveredModels = [];
let providerSecrets = {}; // Remembers each provider's API key, model & fallbacks for seamless auto-failover
let debounceTimer = null;
let discoveryId = 0;
const crossProvider = document.getElementById('crossProvider');
const stopTaskBtn = document.getElementById('stopTaskBtn');
const resumeBtn = document.getElementById('resumeBtn');

// Alphabetical provider key hints
const KEY_PLACEHOLDERS = {
  arena: 'Arena.ai API key',
  anthropic: "sk-ant-...",
  gemini: "AIza...",
  groq: "gsk_...",
  nvidia: "nvapi-...",
  ollama: "",
  openai: "sk-...",
  openrouter: "sk-or-v1-..."
};

// Alphabetical provider recommended fast models
const RECOMMENDED_BY_PROVIDER = {
  arena: ['arena-auto'],
  anthropic: ["claude-3-5-haiku-latest", "claude-3-5-sonnet-latest"],
  gemini: [
    "gemini-2.5-flash-lite",
    "gemini-2.5-flash",
    "gemini-2.0-flash",
    "gemini-1.5-flash"
  ],
  groq: [
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
    "qwen-qwq-32b"
  ],
  nvidia: [
    "meta/llama-3.3-70b-instruct",
    "meta/llama-3.1-70b-instruct",
    "meta/llama-3.1-8b-instruct",
    "qwen/qwen2.5-72b-instruct",
    "mistralai/mistral-large-2-instruct",
    "google/gemma-2-27b-it"
  ],
  ollama: [],
  openai: ["gpt-4o-mini", "gpt-4.1-mini", "gpt-4o"],
  openrouter: ["openrouter/free"]
};

function getSelectedLanguageName() {
  const opt = voiceLangSelect.options[voiceLangSelect.selectedIndex];
  return opt?.dataset?.name || "English";
}

function updateDynamicTtsLabel() {
  const langName = getSelectedLanguageName();
  ttsLabel.textContent = `Speak short ${langName} replies`;
}

function setBadge(text, type) {
  statusBadge.textContent = text;
  statusBadge.className = `badge badge-${type}`;
}

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("hidden"), 2000);
}

function syncProviderUI() {
  const provider = providerSelect.value;
  const isOllama = provider === "ollama";
  apiKeyField.classList.toggle("hidden", isOllama);
  ollamaField.classList.toggle("hidden", !isOllama);
  apiKeyInput.placeholder = KEY_PLACEHOLDERS[provider] || 'Enter API key...';
  freeOnlyToggle.disabled = provider === 'arena';
  if (freeOnlyToggle.disabled) freeOnlyToggle.checked = false;
}

async function discoverModels(provider, apiKey, preferredModel = '') {
  clearTimeout(debounceTimer);
  const id = ++discoveryId;
  discoveredModels = [];
  modelSelect.replaceChildren(new Option('Loading models…', ''));
  apiKey = apiKey.trim();
  syncProviderUI();

  if (provider !== "ollama" && !apiKey.trim()) {
    setBadge("Missing Key", "idle");
    discoveryStatus.textContent = "";
    modelSelect.innerHTML = `<option value="">Enter API key to load models...</option>`;
    return;
  }

  setBadge("Loading...", "loading");
  discoveryStatus.textContent = "Discovering...";

  try {
    let models = [];
    const recList = RECOMMENDED_BY_PROVIDER[provider] || [];

    if (provider === 'arena') {
      const res = await fetch('https://api.arena.ai/v1/models?limit=1000', {
        headers: { Authorization: `Bearer ${apiKey}`, 'anthropic-version': '2023-06-01' },
        signal: AbortSignal.timeout(12000), redirect: 'error'
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      models = (json.data || []).filter(m => typeof m.id === 'string' && m.id).map(m => ({
        id: m.id, name: m.id === 'arena-auto' ? 'Arena Auto' : m.display_name || m.id,
        isFree: false, isVision: false
      }));
      if (!models.length) throw new Error('No Arena models found');
    } else if (provider === 'anthropic') {
      const res = await fetch("https://api.anthropic.com/v1/models", {
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true"
        }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      models = (json.data || []).map((m) => ({
        id: m.id,
        name: m.display_name || m.id,
        isFree: false,
        isVision: /claude-3|claude-4|sonnet|opus|haiku/i.test(m.id)
      }));
    } else if (provider === "gemini") {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const excluded = /embedding|imagen|veo|tts|audio|robotics|aqa|bisection|learnlm/i;
      models = (json.models || [])
        .filter((m) => {
          const methods = m.supportedGenerationMethods || [];
          const id = m.name.replace(/^models\//, "");
          return methods.includes("generateContent") && !excluded.test(id);
        })
        .map((m) => {
          const id = m.name.replace(/^models\//, "");
          return { id, name: m.displayName || id, isFree: /flash/i.test(id), isVision: true };
        });
    } else if (provider === "groq") {
      const res = await fetch("https://api.groq.com/openai/v1/models", {
        headers: { Authorization: `Bearer ${apiKey}` }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const excluded = /whisper|tts|guard|distil-whisper/i;
      models = (json.data || [])
        .filter((m) => m.id && !excluded.test(m.id))
        .map((m) => ({
          id: m.id,
          name: m.id,
          isFree: true,
          isVision: /vision|maverick|scout/i.test(m.id)
        }));
    } else if (provider === "nvidia") {
      const res = await fetch("https://integrate.api.nvidia.com/v1/models", {
        headers: { Authorization: `Bearer ${apiKey}` }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      // Exclude non-chat, embedding, vision-only, audio, bio, and image-gen endpoints
      const excluded = /embed|rerank|bge|nvclip|guard|reward|flux|sdxl|stable-diffusion|whisper|riva|parakeet|corrdiff|evo2|molmim|alphafold|boltz|diffdock|esm|genmol|openfold|protein|vista|maisi|paligemma|kosmos|deplot|fuyu|neva|vila|cosmos|edify|trellis|tts|asr|canary|parse|retriever|translate/i;
      models = (json.data || [])
        .filter((m) => m.id && !excluded.test(m.id))
        .map((m) => ({
          id: m.id,
          name: m.id,
          isFree: true,
          isVision: /vision|vl|vlm|phi-3\.5-vision|llama-3\.2-.*vision/i.test(m.id)
        }));
    } else if (provider === "ollama") {
      const base = (ollamaUrlInput.value.trim() || "http://localhost:11434").replace(/\/$/, "");
      const res = await fetch(`${base}/api/tags`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      models = (json.models || []).map((m) => ({
        id: m.name,
        name: m.name,
        isFree: true,
        isVision: /llava|vision|vl|minicpm|gemma3|llama3\.2-vision/i.test(m.name)
      }));
    } else if (provider === "openai") {
      const res = await fetch("https://api.openai.com/v1/models", {
        headers: { Authorization: `Bearer ${apiKey}` }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const excluded = /embedding|tts|whisper|dall-e|moderation|realtime|audio|transcribe|babbage|davinci/i;
      models = (json.data || [])
        .filter((m) => m.id && !excluded.test(m.id))
        .map((m) => ({
          id: m.id,
          name: m.id,
          isFree: false,
          isVision: /gpt-4o|gpt-4\.1|gpt-5|o1|o3|o4/i.test(m.id)
        }));
    } else if (provider === "openrouter") {
      const res = await fetch("https://openrouter.ai/api/v1/models", {
        headers: { Authorization: `Bearer ${apiKey}` }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      models = (json.data || []).map((m) => {
        const isFree =
          m.id.endsWith(":free") ||
          m.id === "openrouter/free" ||
          (Number(m.pricing?.prompt) === 0 && Number(m.pricing?.completion) === 0);
        const inputMods = m.architecture?.input_modalities || [];
        const isVision =
          m.id === "openrouter/free" ||
          inputMods.includes("image") ||
          (m.architecture?.modality || "").includes("image") ||
          /vision|vl|gemini|claude-3|claude-4|gpt-4o|pixtral|multimodal/i.test(m.id);
        return { id: m.id, name: m.name || m.id, isFree, isVision };
      });
      if (!models.some((m) => m.id === "openrouter/free")) {
        models.unshift({ id: "openrouter/free", name: "OpenRouter Free Auto-Router", isFree: true, isVision: true });
      }
    }

    // Sort fastest / recommended instruct models to the very top
    models.sort((a, b) => {
      const ai = recList.indexOf(a.id);
      const bi = recList.indexOf(b.id);
      if (ai !== -1 || bi !== -1) return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
      if (a.isFree !== b.isFree) return Number(b.isFree) - Number(a.isFree);
      return a.id.localeCompare(b.id);
    });

    if (id !== discoveryId) return;
    discoveredModels = models;
    renderModelOptions(preferredModel);
    if (preferredModel && modelSelect.value !== preferredModel && !manualModelInput.value) manualModelInput.value = preferredModel;
    setBadge("Ready", "ready");
    discoveryStatus.textContent = `${models.length} models`;
  } catch (err) {
    if (id !== discoveryId) return;
    setBadge('Model list unavailable', 'error');
    modelSelect.replaceChildren(new Option('Enter a manual model ID', ''));
    if (preferredModel && !manualModelInput.value) manualModelInput.value = preferredModel;
    discoveryStatus.textContent = err.message.slice(0, 42);
  }
}

function renderModelOptions(selectedId = "") {
  const query = modelSearch.value.trim().toLowerCase();
  const freeOnly = freeOnlyToggle.checked;
  const recList = RECOMMENDED_BY_PROVIDER[providerSelect.value] || [];

  const filtered = discoveredModels.filter((m) => {
    if (freeOnly && !m.isFree) return false;
    if (query && !m.id.toLowerCase().includes(query) && !m.name.toLowerCase().includes(query)) {
      return false;
    }
    return true;
  });

  const recommended = [];
  const freeOrVision = [];
  const other = [];

  for (const m of filtered) {
    if (recList.includes(m.id)) recommended.push(m);
    else if (m.isFree || m.isVision) freeOrVision.push(m);
    else other.push(m);
  }

  modelSelect.innerHTML = "";

  const addGroup = (label, list) => {
    if (!list.length) return;
    const group = document.createElement("optgroup");
    group.label = label;
    for (const m of list) {
      const opt = document.createElement("option");
      opt.value = m.id;
      const tags = [];
      if (m.isFree && providerSelect.value === "openrouter") tags.push("Free");
      if (m.isVision) tags.push("Vision");
      opt.textContent = tags.length ? `${m.id} (${tags.join(", ")})` : m.id;
      if (providerSelect.value === 'arena' && m.id === 'arena-auto') opt.textContent = 'Arena Auto · arena-auto';
      if (m.id === selectedId) opt.selected = true;
      group.appendChild(opt);
    }
    modelSelect.appendChild(group);
  };

  addGroup(providerSelect.value === 'arena' ? 'Automatic routing' : 'Recommended', recommended);
  addGroup("✨ Available Models", freeOrVision);
  addGroup("All Models", other);

  if (!modelSelect.options.length) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "No matching models";
    modelSelect.appendChild(opt);
  }
}

function scheduleDiscovery() {
  discoveryId++;
  discoveredModels = [];
  modelSelect.replaceChildren(new Option('Waiting for key…', ''));
  syncProviderUI();
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    discoverModels(providerSelect.value, apiKeyInput.value);
  }, 400);
}

voiceLangSelect.addEventListener("change", updateDynamicTtsLabel);

toggleKeyBtn.addEventListener("click", () => {
  apiKeyInput.type = apiKeyInput.type === "password" ? "text" : "password";
});

providerSelect.addEventListener("change", () => {
  const p = providerSelect.value;
  const saved = providerSecrets[p] || {};
  modelSearch.value = '';
  apiKeyInput.type = 'password';
  if (p === 'ollama') ollamaUrlInput.value = saved.ollamaUrl || 'http://localhost:11434';
  apiKeyInput.value = saved.apiKey || "";
  manualModelInput.value = "";
  syncProviderUI();
  discoverModels(p, apiKeyInput.value, saved.model || "");
});

apiKeyInput.addEventListener("input", scheduleDiscovery);
ollamaUrlInput.addEventListener("input", scheduleDiscovery);
freeOnlyToggle.addEventListener("change", () => renderModelOptions(modelSelect.value));
modelSearch.addEventListener("input", () => renderModelOptions(modelSelect.value));

async function saveConfig() {
  const provider = providerSelect.value;
  const apiKey = apiKeyInput.value.trim();
  const model = manualModelInput.value.trim() || modelSelect.value;

  if (provider !== "ollama" && !apiKey) {
    showToast("Enter an API key first");
    return false;
  }
  if (!model) {
    showToast("Select or enter a model");
    return false;
  }

  // Save up to 6 fallback models for both current config & cross-provider failover pool
  const fallbackModels = provider === 'arena' ? [] : discoveredModels
    .filter((m) => m.id !== model && (provider !== "openrouter" || m.isFree))
    .slice(0, 6)
    .map((m) => m.id);

  providerSecrets[provider] = {
    apiKey,
    model,
    fallbackModels,
    ollamaUrl: ollamaUrlInput.value.trim() || "http://localhost:11434"
  };

  await chrome.storage.local.set({
    skydiveSecrets: providerSecrets,
    skydiveConfig: {
      voiceLang: voiceLangSelect.value,
      voiceLangName: getSelectedLanguageName(),
      ttsEnabled: ttsToggle.checked,
      provider,
      apiKey,
      ollamaUrl: ollamaUrlInput.value.trim() || "http://localhost:11434",
      model,
      fallbackModels,
      freeOnly: freeOnlyToggle.checked,
      crossProvider: crossProvider.checked,
      useVision: useVisionToggle.checked
    }
  });

  chrome.runtime.sendMessage({
    type: "CONFIG_UPDATED",
    voiceLang: voiceLangSelect.value,
    ttsEnabled: ttsToggle.checked
  }).catch(() => {});

  showToast("Saved!");
  return true;
}

modelSelect.addEventListener('change', () => { manualModelInput.value = ''; });
saveBtn.addEventListener('click', () => saveConfig().catch(err => showToast(err.message)));

const reconnectMic = document.getElementById('reconnectMic');
const lessonBook = document.getElementById('lessonBook');
const guide = document.getElementById('guide');
const saveLesson = document.getElementById('saveLesson');
let teachingId, lastDraft, lessonCount;
async function listLessons() {
  const { lessons } = await chrome.runtime.sendMessage({ type: 'GET_LESSONS' });
  const list = document.getElementById('lessonList');
  list.replaceChildren();
  for (const item of lessons) {
    const card = document.createElement('article');
    const title = document.createElement('strong');
    title.textContent = `${item.site} · ${item.command}`;
    const instruction = document.createElement('p');
    instruction.textContent = item.guide;
    const forget = document.createElement('button');
    forget.className = 'small-action';
    forget.textContent = 'Forget lesson';
    forget.onclick = async () => {
      const response = await chrome.runtime.sendMessage({ type: 'FORGET_LESSON', site: item.site, command: item.command });
      if (response?.error) return showToast(response.error);
      card.remove();
      refreshSession();
    };
    card.append(title, instruction, forget);
    list.append(card);
  }
}
lessonBook.addEventListener('toggle', () => { if (lessonBook.open) listLessons(); });
saveLesson.onclick = async () => {
  saveLesson.disabled = true;
  try {
    const response = await chrome.runtime.sendMessage({ type: 'SAVE_LESSON', taskId: teachingId, guide: guide.value });
    showToast(response?.error || 'Lesson saved');
    if (lessonBook.open) await listLessons();
    refreshSession();
  } catch (err) { showToast(err.message); }
  finally { saveLesson.disabled = false; }
};
reconnectMic.onclick = () => control('RECONNECT_MIC');
const commandField = document.getElementById('typedCommand');
async function sendControl(type, fields = {}) {
  try {
    const result = await chrome.runtime.sendMessage({ type, ...fields });
    if (result?.error) throw new Error(result.error);
    refreshSession();
    return true;
  } catch (err) { showToast(err.message); return false; }
}
document.getElementById('setupMic').onclick = () => sendControl('OPEN_MIC_SETUP');
document.getElementById('recoverTab').onclick = () => sendControl('TEXT_COMMAND', { text: 'open a new tab' });
document.getElementById('commandForm').onsubmit = async event => {
  event.preventDefault();
  const text = commandField.value.trim();
  if (text && await sendControl('TEXT_COMMAND', { text }) && commandField.value.trim() === text) commandField.value = '';
};
if (chrome.commands?.getAll) chrome.commands.getAll().then(commands => {
  const stop = commands.find(command => command.name === 'stop-task');
  document.getElementById('stopHint').textContent = stop?.shortcut
    ? `Interrupt anytime: say “stop”, click Stop task, or press ${stop.shortcut}.`
    : 'Say “stop” or click Stop task. Assign a shortcut in chrome://extensions/shortcuts.';
}).catch(() => {});
let live = false, changing = false, refreshing = false;
async function refreshSession() {
  if (refreshing || changing) return;
  refreshing = true;
  try {
    const s = await chrome.runtime.sendMessage({ type: 'GET_GLOBAL_STATE' });
    if (changing) return;
    if (!s || s.error) throw new Error(s?.error || 'No status response');
    live = s.voiceActive;
    const mic = { idle: 'Mic off', starting: 'Starting microphone', listening: 'Listening', reconnecting: 'Reconnecting', error: 'Mic unavailable' };
    const activity = s.state === 'approval' ? 'Review request' : s.step ? `Step ${s.step}` : s.state === 'speaking' ? 'Speaking' : s.paused ? 'Task paused' : '';
    document.getElementById('micStatus').textContent = [mic[s.micState], activity].filter(Boolean).join(' · ');
    document.getElementById('liveCard').dataset.state = s.micState;
    const detail = s.livePreview || s.micDetail || s.goal || s.pauseReason || s.message || (live ? 'Say “stop” to cancel without muting.' : 'Start a session to listen across tabs.');
    reconnectMic.hidden = !live || s.state === 'approval';
    document.getElementById('restrictedNotice').hidden = !s.restrictedPage;
    document.getElementById('setupMic').hidden = !s.micPermissionNeeded;
    document.getElementById('teaching').hidden = !(s.paused && s.canTeach && s.site && !s.step);
    if (s.taskId !== teachingId || lastDraft !== s.draft) {
      teachingId = s.taskId;
      lastDraft = s.draft;
      guide.value = s.draft || '';
      document.getElementById('teachScope').textContent = s.site ? `${s.site} · “${s.pausedCommand}”` : '';
    }
    if (lessonCount !== s.lessonCount) {
      lessonCount = s.lessonCount;
      lessonBook.hidden = !lessonCount;
      document.getElementById('lessonHeading').textContent = `Saved lessons (${lessonCount})`;
      if (lessonBook.open) listLessons();
    }
    document.getElementById('sessionDetail').textContent = detail;
    document.getElementById('startLabel').textContent = live ? 'Pause microphone' : 'Start live voice';
    startVoiceBtn.classList.toggle('live', live);
    startVoiceBtn.disabled = false;
    stopTaskBtn.hidden = !(s.step || s.paused || s.state === 'speaking' || s.livePreview);
    stopTaskBtn.textContent = s.paused && !s.step ? 'Dismiss' : 'Stop task';
    resumeBtn.hidden = !s.paused || !!s.step;
  } catch {
    document.getElementById('micStatus').textContent = 'Cannot reach voice service';
    document.getElementById('liveCard').dataset.state = 'error';
    document.getElementById('sessionDetail').textContent = 'Check that Skydive is enabled, then reopen this popup.';
  } finally { refreshing = false; }
}
async function control(type) {
  if (changing) return;
  changing = startVoiceBtn.disabled = true;
  try {
    if (type === 'START_GLOBAL_VOICE' && !await saveConfig()) return;
    const response = await chrome.runtime.sendMessage({ type });
    if (response?.error) showToast(response.error);
  } catch (err) { showToast(err.message); }
  finally { changing = startVoiceBtn.disabled = false; refreshSession(); }
}
startVoiceBtn.addEventListener('click', () => control(live ? 'PAUSE_GLOBAL_VOICE' : 'START_GLOBAL_VOICE'));
stopTaskBtn.addEventListener('click', () => sendControl('STOP_TASK'));
resumeBtn.addEventListener('click', () => control('RESUME_TASK'));
refreshSession();
setInterval(refreshSession, 350);

// Hydrate saved state
chrome.storage.local.get(["skydiveConfig", "skydiveSecrets"], async ({ skydiveConfig, skydiveSecrets }) => {
  providerSecrets = skydiveSecrets || {};
  if (!skydiveConfig) {
    updateDynamicTtsLabel();
    syncProviderUI();
    return;
  }

  voiceLangSelect.value = skydiveConfig.voiceLang || "en-IN";
  updateDynamicTtsLabel();
  ttsToggle.checked = skydiveConfig.ttsEnabled !== false;
  providerSelect.value = skydiveConfig.provider || "gemini";
  apiKeyInput.value = skydiveConfig.apiKey || providerSecrets[providerSelect.value]?.apiKey || "";
  ollamaUrlInput.value = skydiveConfig.ollamaUrl || "http://localhost:11434";
  freeOnlyToggle.checked = Boolean(skydiveConfig.freeOnly);
  useVisionToggle.checked = Boolean(skydiveConfig.useVision);
  crossProvider.checked = skydiveConfig.crossProvider === true;
  syncProviderUI();

  if (apiKeyInput.value || providerSelect.value === "ollama") {
    await discoverModels(providerSelect.value, apiKeyInput.value, skydiveConfig.model || "");
    // Discovery owns selection so a stale request cannot overwrite a new provider.
  }
});
