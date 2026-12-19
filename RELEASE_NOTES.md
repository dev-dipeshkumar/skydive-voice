# Skydive Voice v7.4.0 — Faster browser commands

This early-access build keeps everyday Chrome commands on a local path and reduces avoidable waiting during model-driven tasks.

- Supported single-step voice shortcuts now wait 180 ms rather than 460 ms **after Chrome returns the final transcript**. This is an internal delay, not an end-to-end speed benchmark.
- Commands like “open a new tab and search Google for piano lessons” run as one tab action without a model call. Explicit destinations can open in the current tab.
- AI-driven steps collect a fresh page snapshot and the tab list in parallel. Stop and permission checks still apply.
- Includes the cinematic landing page and a simulated demo you can try without an account or a microphone.

**Install:** Download `skydive-voice-v7.4.0.zip` from the release assets, extract it, and use **Load unpacked** at `chrome://extensions/` to select the extracted `skydive-extension` folder. Requires Chrome 120+. Not distributed through the Chrome Web Store.

**Verification:** The browser-based simulated regression checks passed and the unpacked extension opened in an isolated Edge profile. Live microphone-to-action latency and provider performance have not been benchmarked.
