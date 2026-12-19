# Skydive Voice

**Use your browser at the speed of thought.**

Skydive Voice is an independent Chrome extension that turns spoken and typed commands into browser actions. Open sites and search without a model call, use a configured provider for multi-step page tasks, and interrupt a task without turning off your microphone. It is not affiliated with OpenAI or ChatGPT.

[Download v7.4.0](https://github.com/dev-dipeshkumar/skydive-voice/releases/download/v7.4.0/skydive-voice-v7.4.0.zip) · [Landing page source](./index.html) · [Release notes](https://github.com/dev-dipeshkumar/skydive-voice/releases/tag/v7.4.0)

## Install the early-access build

1. Download the ZIP and extract it. The archive contains a `skydive-extension/` folder.
2. In Chrome 120 or later, open `chrome://extensions/` and enable **Developer mode**.
3. Click **Load unpacked** and select the extracted `skydive-extension` folder (the one containing `manifest.json`). This is not a Chrome Web Store install.
4. Open Skydive Voice in Chrome’s toolbar. Try typing **Open a new tab**. For AI-driven tasks, configure a provider in the popup. For voice commands, select **Start live voice** and grant microphone access if prompted.

Say **Stop**, click **Stop task**, or use **Alt+Shift+X** (when assigned in `chrome://extensions/shortcuts`) to cancel an active task. **Pause microphone** turns off listening and hides the floating dot. Stop cannot undo actions that already reached Chrome.

## Privacy and limits

Chrome may process speech online. AI-driven tasks send the command and relevant browsing context to the selected provider; screenshots and retries across providers are optional. Provider keys are stored in local extension storage, not in this repository. Skydive requests access to tabs and web pages to perform browser actions. It cannot interact with page content on Chrome’s protected pages. Live microphone-to-action latency varies with recognition, network, provider, and page load.

The landing-page demo is a simulation: it does not use the microphone, call a model, or change real browser tabs.

## Deploy the landing page on Vercel

Import `dev-dipeshkumar/skydive-voice` as a new Vercel project. Select **Other** as the framework preset, keep the repository root, and leave the Install Command, Build Command, and Output Directory overrides off. `index.html` is the entry point; no environment variables are required. Once deployed, add the assigned URL to the repository’s **About → Website** field.

The landing page’s download buttons point directly to the versioned GitHub release asset. For future releases, update those links to match the new tag and ZIP filename. Use the extension ZIP from **Assets**, not GitHub’s generated source archives.
