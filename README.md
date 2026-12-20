<div align="center">

<img src="./favicon.svg" width="72" height="72" alt="Skydive Voice logo" />

# Skydive Voice

### **Use your browser at the speed of thought.**

A fast, interruptible voice & text assistant for Chrome. Open sites and search locally with **zero model calls**, run multi-step page tasks with **your choice of 8 AI providers**, and cut in mid-task without muting your mic.

<p>
  <a href="https://github.com/dev-dipeshkumar/skydive-voice/releases/tag/v7.4.0"><img src="https://img.shields.io/badge/release-v7.4.0-d9fb94?style=for-the-badge&labelColor=18221d&logo=github" alt="Release v7.4.0" /></a>
  <img src="https://img.shields.io/badge/Chrome-120%2B-4285F4?style=for-the-badge&labelColor=18221d&logo=googlechrome&logoColor=white" alt="Chrome 120+" />
  <img src="https://img.shields.io/badge/Manifest-V3-51896c?style=for-the-badge&labelColor=18221d" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/AI%20Providers-8%20%2B%20Ollama-a6d7ba?style=for-the-badge&labelColor=18221d" alt="8 AI Providers + Ollama" />
  <img src="https://img.shields.io/badge/Languages-16-f3f3e9?style=for-the-badge&labelColor=18221d" alt="16 Voice Languages" />
</p>

<p>
  <a href="https://github.com/dev-dipeshkumar/skydive-voice/releases/download/v7.4.0/skydive-voice-v7.4.0.zip"><strong>Download v7.4.0 (ZIP)</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="./index.html"><strong>Interactive Demo</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="https://github.com/dev-dipeshkumar/skydive-voice/releases/tag/v7.4.0"><strong>Release Notes</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="#quick-start"><strong>Quick Start</strong></a>
</p>

<br />

<img src="./skydive-74-preview.png" alt="Skydive Voice v7.4.0 preview — Use your browser at the speed of thought" width="100%" />

<br />

<sub><em>Independent Chrome extension · Early-access unpacked build · Not affiliated with OpenAI or ChatGPT</em></sub>

</div>

---

## Why Skydive Voice?

Most browser agents make you wait for a cloud LLM just to open a tab — and lock you out the moment they take a wrong turn.

**Skydive Voice is built for real everyday browsing:**
- **Instant local path** for common commands like opening sites, switching tabs, or searching Google and YouTube — no model call required.
- **Interrupt anytime** by saying **“Stop”**, clicking **Stop task**, or pressing **`Alt+Shift+X`** (`MacCtrl+Shift+X` on macOS). Your mic stays live so you can immediately steer what happens next.
- **Teach it once** with local, per-site **Saved Lessons** whenever a task needs a hint — reuse approved steps next time you ask for the same thing on the same site.
- **Bring your own model** across 8 cloud and local providers — including **Ollama** for free, local inference and a **Free only** model filter.

---

## Three Ways You Stay in Control

| | Mode | What happens |
| :---: | :--- | :--- |
| **01** | **Speak or Type** | Say *“Open a new tab and search Google for piano lessons”* or type any command from the popup. Everyday shortcuts execute directly in Chrome without calling a model. |
| **02** | **Interrupt Mid-Task** | Change your mind? Say **“Stop”** (or *“Wait, open YouTube”*). Skydive cancels the active task while keeping the microphone active for your next instruction. |
| **03** | **Teach It Once** | If an AI task gets stuck on a tricky workflow, add a short hint (*“Open Reports, then choose Monthly”*). Skydive saves it locally for that site and reuses it on matching requests. |

---

## Built-In Power Features

- **Zero-model shortcuts** — Direct tab creation, site navigation, and Google/YouTube searches run locally without burning API tokens.
- **16 voice languages** — Full support for **English + Hinglish (IN)**, Hindi, English (US/UK), Spanish, French, German, Portuguese, Arabic, Japanese, Korean, Chinese, Russian, Indonesian, Turkish, and Italian.
- **Flexible model discovery** — Search models, toggle **Free only**, or paste a manual model ID override directly inside the popup.
- **Optional vision** — Toggle **Include active tab screenshot** only when a task needs visual context.
- **Cross-provider fallback** — Optionally enable **Retry with other saved providers** if your primary provider fails or hits a rate limit.
- **Spoken replies (TTS)** — Toggle short spoken feedback on or off anytime.
- **Floating status dot** — Always know when Skydive is listening; **Pause microphone** turns listening off and hides the dot.

---

## Supported AI Providers

Bring your own API key (stored locally in Chrome extension storage — never in this repo) or run 100% locally with Ollama.

| Provider | Best For | Key / Setup |
| :--- | :--- | :--- |
| **Google Gemini** | Default balanced browser tasks | API key (`AIza...`) |
| **Groq** | Ultra-fast cloud inference | API key (`gsk_...`) |
| **Anthropic Claude** | Complex reasoning & multi-step pages | API key |
| **OpenAI Direct** | GPT model workflows | API key |
| **OpenRouter** | Access to many models + free-tier filtering | API key |
| **NVIDIA NIM** | High-throughput enterprise & open models | API key (`nvapi-...`) |
| **Arena.ai** | Alternative model routing | API key |
| **Ollama** | **Local & free** — no API key required | Local URL (`http://localhost:11434`) |

---

## What’s New in v7.4.0

> **Focus:** Faster browser commands & tighter task loop

- **Snappier shortcuts** — Supported single-step voice shortcuts now wait **180 ms** instead of **460 ms** *after Chrome returns the final transcript* (an internal delay, not an end-to-end speed benchmark).
- **Single-action search** — Commands like *“open a new tab and search Google for piano lessons”* now execute as one tab action with zero model calls. Explicit destinations can open in the current tab.
- **Parallel context snapshots** — AI-driven steps now collect a fresh page snapshot and the tab list in parallel while keeping stop and permission checks intact.
- **Cinematic landing page** — Includes [`index.html`](./index.html) with a no-mic, no-account interactive simulation so anyone can try the flow before installing.

<sub>**Verification:** Browser-based simulated regression checks passed and the unpacked build opened in an isolated Edge profile. Live microphone-to-action latency and provider performance have not been formally benchmarked.</sub>

---

<a id="quick-start"></a>

## Quick Start (2-Minute Install)

> Requires **Google Chrome 120+**. This is an early-access unpacked build — not distributed through the Chrome Web Store.

1. **Download** [`skydive-voice-v7.4.0.zip`](https://github.com/dev-dipeshkumar/skydive-voice/releases/download/v7.4.0/skydive-voice-v7.4.0.zip) from the release **Assets** (not GitHub’s generated source archive).
2. **Extract** the ZIP and keep the `skydive-extension/` folder somewhere permanent.
3. Open `chrome://extensions/` in Chrome and turn on **Developer mode**.
4. Click **Load unpacked** and select the extracted `skydive-extension` folder (the one containing `manifest.json`).
5. Click **Skydive Voice** in your Chrome toolbar:
   - Try typing **`Open a new tab`** right away (no API key needed).
   - For AI-driven tasks, pick a provider, save your API key (or Ollama URL), and choose a model.
   - For voice control, click **Start live voice** and allow microphone access when prompted.

---

## Controls & Shortcuts

| Action | How |
| :--- | :--- |
| **Cancel active task (keep mic on)** | Say **“Stop”** or click **Stop task** |
| **Global stop shortcut** | `Alt+Shift+X` (Windows/Linux) · `MacCtrl+Shift+X` (macOS) *(customizable at `chrome://extensions/shortcuts`)* |
| **Turn off listening** | Click **Pause microphone** (hides the floating dot) |
| **Teach a task hint** | Use **Teach this task** in the popup or say **“teach task”** followed by your instructions |
| **Reconnect mic mid-task** | Click **↻ Mic** without cancelling the running task |

<sub><em>Note: Stopping cancels future steps, but cannot undo actions Chrome has already executed.</em></sub>

---

## Try the Simulated Demo

Want to see how it feels without granting mic permissions or installing anything?
Open [`index.html`](./index.html) (or the deployed landing page) to play the interactive product story and command deck.

- **No microphone required**
- **No model API calls**
- **No changes to your real browser tabs**

---

## Privacy, Permissions & Honest Limits

Transparency matters — especially for a browser assistant:

- **Voice processing:** Chrome may process speech recognition online.
- **Model requests:** AI-driven tasks send your command and relevant page/tab context to the provider you select (and any backup providers you enable). Screenshots are **opt-in** and off by default.
- **Key storage:** API keys and saved lessons stay in **local extension storage** — never committed to this repository. Never include private details in saved lesson hints.
- **Permissions:** Skydive requests tab, scripting, storage, offscreen, alarms, debugger, and `<all_urls>` access so it can perform browser actions on web pages.
- **Browser restrictions:** Chrome blocks page controls on protected internal pages (like `chrome://` URLs and error pages).
- **Latency:** Real-world voice-to-action speed varies with speech recognition, network, chosen AI provider, and page load time.
- **Affiliation:** Skydive Voice is an independent project and is **not** affiliated with OpenAI, ChatGPT, Google, or Anthropic.

---

<details>
<summary><strong>Deploy the Landing Page on Vercel (for maintainers)</strong></summary>

<br />

1. Import `dev-dipeshkumar/skydive-voice` as a new Vercel project.
2. Choose **Other** as the framework preset, keep the repository root, and leave Install Command, Build Command, and Output Directory overrides off.
3. `index.html` is the entry point; no environment variables are required.
4. Once deployed, add the assigned URL to the repository’s **About → Website** field.

> **Release tip:** The landing page’s download buttons point directly to the versioned GitHub release ZIP asset. For future releases, update those links to match the new tag and ZIP filename.

</details>

---

<div align="center">

**Launching soon on Product Hunt.**

If Skydive Voice saves you a few hundred clicks, consider **giving this repo a star** and sharing feedback via [GitHub Issues](https://github.com/dev-dipeshkumar/skydive-voice/issues).

<br />

[Download v7.4.0](https://github.com/dev-dipeshkumar/skydive-voice/releases/download/v7.4.0/skydive-voice-v7.4.0.zip) · [Release Notes](https://github.com/dev-dipeshkumar/skydive-voice/releases/tag/v7.4.0) · [Source](./skydive-extension)

</div>
