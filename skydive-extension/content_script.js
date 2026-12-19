(() => {
  if (window.__SKYDIVE_VOICE_V71__) return;
  window.__SKYDIVE_VOICE_V71__ = true;
  // An extension reload invalidates the old content script but may leave its overlay.
  const previous = document.getElementById('skydive-voice-host');
  if (previous?.parentElement === document.documentElement && previous.style.zIndex === '2147483647') previous.remove();

  // 1. Minimalist Single Blinking Dot + On-Demand Privacy/Security Permission Modal
  const host = document.createElement("div");
  host.id = "skydive-voice-host";
  host.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:none;";
  document.documentElement.appendChild(host);

  const shadow = host.attachShadow({ mode: "closed" });

  shadow.innerHTML = `
    <style>
      * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif; }
      #svg-layer {
        position: fixed; inset: 0; width: 100vw; height: 100vh;
        pointer-events: none; overflow: visible;
      }
      #orb-wrap {
        position: fixed; top: 18px; right: 22px;
        pointer-events: auto;
        display: flex; align-items: center; gap: 10px;
        flex-direction: row-reverse;
        user-select: none;
      }
      #orb-wrap.closed { display: none; }

      .orb-btn {
        position: relative;
        width: 22px; height: 22px;
        border-radius: 50%;
        border: none;
        padding: 0;
        background: transparent;
        cursor: pointer;
        display: flex; align-items: center; justify-content: center;
        outline: none;
      }

      .orb-core {
        width: 14px; height: 14px;
        border-radius: 50%;
        background: #64748b;
        box-shadow: 0 0 10px rgba(100, 116, 139, 0.55);
        transition: background 0.2s, box-shadow 0.2s, transform 0.2s;
      }

      .orb-ring {
        position: absolute; inset: -4px;
        border-radius: 50%;
        border: 2px solid transparent;
        opacity: 0;
        pointer-events: none;
      }

      .state-listening .orb-core {
        background: linear-gradient(135deg, #10b981, #06b6d4);
        box-shadow: 0 0 14px #10b981, 0 0 28px rgba(6, 182, 212, 0.5);
        animation: blinkSlow 1.35s ease-in-out infinite;
      }
      .state-listening .orb-ring {
        border-color: #10b981;
        animation: sonar 1.75s ease-out infinite;
      }

      .state-starting .orb-core, .state-reconnecting .orb-core { background: #fbbf24; animation: blinkSlow 1s infinite; }
      .state-acting .orb-core {
        background: #f59e0b;
        box-shadow: 0 0 16px #f59e0b, 0 0 30px rgba(245, 158, 11, 0.65);
        animation: blinkFast 0.5s ease-in-out infinite;
      }
      .state-acting .orb-ring {
        border-color: #f59e0b;
        animation: sonar 0.85s ease-out infinite;
      }

      .state-speaking .orb-core {
        background: #38bdf8;
        box-shadow: 0 0 16px #38bdf8;
        animation: blinkSlow 0.85s ease-in-out infinite;
      }

      .state-approval .orb-core {
        background: #a855f7;
        box-shadow: 0 0 16px #a855f7, 0 0 30px rgba(168, 85, 247, 0.65);
        animation: blinkFast 0.75s ease-in-out infinite;
      }
      .state-approval .orb-ring {
        border-color: #a855f7;
        animation: sonar 1.1s ease-out infinite;
      }

      .state-stopped .orb-core, .state-error .orb-core {
        background: #ef4444;
        box-shadow: 0 0 16px #ef4444;
      }

      .whisper {
        max-width: 300px;
        padding: 5px 11px;
        border-radius: 999px;
        background: rgba(9, 13, 22, 0.9);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border: 1px solid rgba(148, 163, 184, 0.22);
        color: #f8fafc;
        font-size: 11.5px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        opacity: 0;
        transform: translateX(6px);
        transition: opacity 0.22s, transform 0.22s;
        pointer-events: none;
      }
      .whisper.visible { opacity: 1; transform: translateX(0); }
      .whisper.error { border-color: rgba(239, 68, 68, 0.6); color: #fca5a5; }

      /* Privacy & Security Permission Pop-up */
      #perm-modal {
        position: fixed;
        top: 52px;
        right: 22px;
        width: 320px;
        background: rgba(11, 17, 30, 0.96);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border: 1px solid rgba(16, 185, 129, 0.38);
        border-radius: 14px;
        padding: 13px 14px;
        color: #f8fafc;
        box-shadow: 0 16px 40px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(148, 163, 184, 0.12);
        pointer-events: auto;
        display: none;
        flex-direction: column;
        gap: 9px;
        animation: popIn 0.18s ease-out;
      }
      #perm-modal.open { display: flex; }

      .perm-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .perm-title-row {
        display: flex;
        align-items: center;
        gap: 7px;
        font-size: 12.5px;
        font-weight: 700;
        color: #f8fafc;
      }
      .perm-shield {
        width: 18px; height: 18px;
        border-radius: 50%;
        background: rgba(245, 158, 11, 0.18);
        color: #fbbf24;
        display: flex; align-items: center; justify-content: center;
        font-size: 11px;
        flex-shrink: 0;
      }
      .perm-badge {
        font-size: 10px;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 999px;
        background: rgba(245, 158, 11, 0.16);
        color: #fbbf24;
        border: 1px solid rgba(245, 158, 11, 0.35);
        white-space: nowrap;
      }
      .perm-summary {
        font-size: 12px;
        line-height: 1.4;
        color: #e2e8f0;
      }
      .perm-detail {
        font-size: 11px;
        line-height: 1.35;
        color: #94a3b8;
        background: rgba(15, 23, 42, 0.8);
        border: 1px solid rgba(148, 163, 184, 0.14);
        border-radius: 8px;
        padding: 6px 8px;
        word-break: break-word;
      }
      .perm-hint {
        font-size: 10px;
        color: #64748b;
      }
      .perm-actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        margin-top: 2px;
      }
      .perm-btn {
        border: none;
        border-radius: 8px;
        padding: 7px 10px;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        transition: opacity 0.15s, transform 0.1s;
      }
      .perm-btn:active { transform: scale(0.97); }
      .perm-deny {
        background: rgba(239, 68, 68, 0.15);
        color: #fca5a5;
        border: 1px solid rgba(239, 68, 68, 0.35);
      }
      .perm-allow {
        background: linear-gradient(135deg, #10b981, #06b6d4);
        color: #042f2e;
      }

      @keyframes popIn {
        from { opacity: 0; transform: translateY(-6px) scale(0.97); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      @keyframes blinkSlow {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.35; transform: scale(0.84); }
      }
      @keyframes blinkFast {
        0%, 100% { opacity: 1; transform: scale(1.12); }
        50% { opacity: 0.3; transform: scale(0.78); }
      }
      @keyframes sonar {
        0% { transform: scale(0.8); opacity: 0.85; }
        100% { transform: scale(2.1); opacity: 0; }
      }
      @keyframes targetRing {
        0% { r: 6; opacity: 1; }
        100% { r: 28; opacity: 0; }
      }
      .target-ring { animation: targetRing 0.75s ease-out forwards; }
    </style>

    <svg id="svg-layer"></svg>

    <div id="orb-wrap" class="state-idle closed">
      <button id="orbBtn" class="orb-btn" title="Skydive Voice — Click to toggle microphone. Say 'stop' to cancel a task.">
        <span class="orb-ring"></span>
        <span class="orb-core"></span>
      </button>
      <div id="whisper" class="whisper"></div>
    </div>

    <div id="perm-modal" role="dialog" aria-modal="true" aria-label="Skydive Permission Required">
      <div class="perm-head">
        <div class="perm-title-row">
          <span class="perm-shield">!</span>
          <span>Permission Required</span>
        </div>
        <span id="permBadge" class="perm-badge">Privacy & Security</span>
      </div>
      <div id="permSummary" class="perm-summary"></div>
      <div id="permDetail" class="perm-detail"></div>
      <div class="perm-hint">Review first. Click Allow Once or, after the prompt, say <strong>“Skydive allow once”</strong>. Say <strong>“deny”</strong> to cancel.</div>
      <div class="perm-actions">
        <button id="permDenyBtn" class="perm-btn perm-deny">Deny</button>
        <button id="permAllowBtn" class="perm-btn perm-allow">Allow Once</button>
      </div>
    </div>
  `;

  const svgLayer = shadow.getElementById("svg-layer");
  const orbWrap = shadow.getElementById("orb-wrap");
  const orbBtn = shadow.getElementById("orbBtn");
  const whisper = shadow.getElementById("whisper");

  const permModal = shadow.getElementById("perm-modal");
  const permBadge = shadow.getElementById("permBadge");
  const permSummary = shadow.getElementById("permSummary");
  const permDetail = shadow.getElementById("permDetail");
  const permDenyBtn = shadow.getElementById("permDenyBtn");
  const permAllowBtn = shadow.getElementById("permAllowBtn");

  let whisperTimer = null;
  let activePermissionId = null;
  let liveRefElements = new Map();

  function setVisualState(state) {
    orbWrap.classList.remove(
      "state-idle",
      "state-listening",
      "state-acting",
      "state-speaking",
      "state-approval",
      "state-stopped",
      "state-error"
    );
    orbWrap.classList.remove('state-starting', 'state-reconnecting');
    orbWrap.classList.add(`state-${state || 'idle'}`);
    orbBtn.title = `Skydive · ${state || 'idle'} • Click to toggle mic • Say “stop” to cancel task`;
  }

  function showWhisper(text, isError = false, durationMs = 2200) {
    if (!text) return;
    whisper.textContent = text;
    whisper.classList.toggle("error", Boolean(isError));
    whisper.classList.add("visible");
    clearTimeout(whisperTimer);
    whisperTimer = setTimeout(() => whisper.classList.remove("visible"), durationMs);
  }

  function openPermissionModal({ requestId, category, summary, detail }) {
    activePermissionId = requestId;
    permBadge.textContent = category || "Privacy & Security";
    permSummary.textContent = summary || "Skydive wants to perform a sensitive action.";
    permDetail.textContent = detail || location.hostname;
    permModal.classList.add("open");
  }

  function closePermissionModal() {
    activePermissionId = null;
    permModal.classList.remove("open");
  }

  function sendPermissionDecision(allowed) {
    if (!activePermissionId) return;
    const id = activePermissionId;
    closePermissionModal();
    chrome.runtime.sendMessage({ type: "PERMISSION_DECISION", requestId: id, allowed }).catch(() => {});
  }

  permAllowBtn.addEventListener("click", () => sendPermissionDecision(true));
  permDenyBtn.addEventListener("click", () => sendPermissionDecision(false));

  function pulseTarget(normX, normY) {
    const px = Math.round((normX / 1000) * window.innerWidth);
    const py = Math.round((normY / 1000) * window.innerHeight);
    const ns = "http://www.w3.org/2000/svg";
    svgLayer.innerHTML = "";
    const ring = document.createElementNS(ns, "circle");
    ring.setAttribute("cx", px);
    ring.setAttribute("cy", py);
    ring.setAttribute("r", "10");
    ring.setAttribute("fill", "none");
    ring.setAttribute("stroke", "#f59e0b");
    ring.setAttribute("stroke-width", "3");
    ring.setAttribute("class", "target-ring");
    svgLayer.appendChild(ring);
    setTimeout(() => {
      svgLayer.innerHTML = "";
    }, 800);
  }

  let dragging = false;
  let moved = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let origLeft = 0;
  let origTop = 0;

  orbBtn.addEventListener("mousedown", (e) => {
    dragging = true;
    moved = false;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    const rect = orbWrap.getBoundingClientRect();
    origLeft = rect.left;
    origTop = rect.top;
  });

  window.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
    if (!moved) return;
    orbWrap.style.right = "auto";
    orbWrap.style.left = `${Math.max(8, Math.min(window.innerWidth - 36, origLeft + dx))}px`;
    orbWrap.style.top = `${Math.max(8, Math.min(window.innerHeight - 36, origTop + dy))}px`;
  });

  window.addEventListener("mouseup", () => {
    if (!dragging) return;
    dragging = false;
    if (!moved) chrome.runtime.sendMessage({ type: "TOGGLE_GLOBAL_VOICE" }).catch(() => {});
  });

  // Escape dismisses the permission panel only. Pressing Escape twice on a
  // website must never terminate the microphone session.
  window.addEventListener('keydown', event => {
    if (event.isTrusted && event.key === 'Escape' && activePermissionId) sendPermissionDecision(false);
  }, true);

  function syncVoiceOrb(status) {
    const visible = status?.voiceActive === true && !status.closed;
    orbWrap.classList.toggle('closed', !visible);
    if (!visible) {
      dragging = false;
      clearTimeout(whisperTimer);
      whisper.classList.remove('visible');
    }
    setVisualState(visible ? status.state : 'idle');
    return visible;
  }

  let stateRevision = 0;
  function refreshVoiceOrb() {
    const revision = ++stateRevision;
    try {
      chrome.runtime.sendMessage({ type: 'GET_GLOBAL_STATE' }, status => {
        const error = chrome.runtime.lastError;
        if (stateRevision === revision) syncVoiceOrb(error ? null : status);
      });
    } catch {
      // The extension may have been reloaded while this page was cached.
      syncVoiceOrb(null);
    }
  }
  refreshVoiceOrb();
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      syncVoiceOrb(null);
      refreshVoiceOrb();
    }
  });

  // 2. Rich Compact DOM Snapshotter (65 visible elements + privacy metadata + masked passwords)
  const INTERACTIVE_SELECTOR = [
    "input",
    "textarea",
    "[contenteditable='true']",
    "[contenteditable='']",
    "button",
    "a[href]",
    "select",
    "[role='button']",
    "[role='link']",
    "[role='textbox']",
    "[role='combobox']",
    "[role='searchbox']",
    "[role='tab']",
    "[role='menuitem']",
    "[role='checkbox']",
    "[role='switch']",
    "[role='option']"
  ].join(",");

  const SENSITIVE_FIELD_REGEX =
    /password|passwd|passcode|otp|one[-_ ]?time|pin|cvv|cvc|card[-_ ]?num|credit|debit|expir|ssn|aadhaar|aadhar|pan[-_ ]?num|bank|account[-_ ]?num|routing|iban|swift|upi|phone|mobile|address|billing|passport|license/i;

  function isElementVisible(el, rect) {
    if (!rect || rect.width < 4 || rect.height < 4) return false;
    if (rect.bottom < 0 || rect.top > window.innerHeight || rect.right < 0 || rect.left > window.innerWidth) {
      return false;
    }
    const style = window.getComputedStyle(el);
    return style.display !== "none" && style.visibility !== "hidden" && Number(style.opacity) !== 0;
  }

  function cleanText(str, maxLen = 55) {
    return (str || "").replace(/\s+/g, " ").trim().slice(0, maxLen);
  }

  function captureDomSnapshot() {
    liveRefElements = new Map();
    const refMap = {};
    const lines = [];
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;

    lines.push(`Title: ${cleanText(document.title, 80)}`);
    lines.push(`URL: ${location.href}`);
    lines.push(`Scroll Y: ${Math.round(window.scrollY)} of ${Math.max(0, document.documentElement.scrollHeight - vh)}`);
    lines.push(`Elements:`);

    const nodes = document.querySelectorAll(INTERACTIVE_SELECTOR);
    let idx = 0;

    for (const el of nodes) {
      if (idx >= 65) break;
      if (el === host || host.contains(el)) continue;

      const rect = el.getBoundingClientRect();
      if (!isElementVisible(el, rect)) continue;

      idx++;
      const ref = `e${idx}`;
      liveRefElements.set(ref, el);

      const x1 = Math.max(0, Math.min(1000, Math.round((rect.left / vw) * 1000)));
      const y1 = Math.max(0, Math.min(1000, Math.round((rect.top / vh) * 1000)));
      const x2 = Math.max(0, Math.min(1000, Math.round((rect.right / vw) * 1000)));
      const y2 = Math.max(0, Math.min(1000, Math.round((rect.bottom / vh) * 1000)));
      const cx = Math.round((x1 + x2) / 2);
      const cy = Math.round((y1 + y2) / 2);

      const tag = el.tagName.toLowerCase();
      const inputType = (el.getAttribute("type") || "").toLowerCase();
      const nameAttr = cleanText(el.getAttribute("name") || el.id || "", 32);
      const aria = cleanText(el.getAttribute("aria-label") || el.getAttribute("title"), 48);
      const placeholder = cleanText(el.getAttribute("placeholder") || el.getAttribute("data-placeholder"), 48);
      const text = cleanText(el.innerText || el.textContent, 48);
      const isEditable = el.isContentEditable || tag === "input" || tag === "textarea";

      const combinedMeta = `${inputType} ${nameAttr} ${aria} ${placeholder} ${text}`;
      const isSensitive = inputType === "password" || SENSITIVE_FIELD_REGEX.test(combinedMeta);

      refMap[ref] = {
        x1,
        y1,
        x2,
        y2,
        cx,
        cy,
        tag,
        type: inputType,
        label: aria || placeholder || text || nameAttr || tag,
        // Used by the worker for handoff, not included in the model's page text.
        linkHref: el.closest('a[href]')?.href || '',
        isSensitive
      };

      const parts = [];
      if (inputType && tag === "input") parts.push(`type=${inputType}`);
      if (aria) parts.push(`"${aria}"`);
      if (placeholder && placeholder !== aria) parts.push(`ph="${placeholder}"`);
      if (text && text !== aria && text !== placeholder && tag !== "select") parts.push(`"${text}"`);

      if (tag === "input" && (inputType === "checkbox" || inputType === "radio")) {
        parts.push(el.checked ? "[checked]" : "[unchecked]");
      } else if (tag === "input" || tag === "textarea") {
        const val = el.value || "";
        if (val) parts.push(isSensitive ? `val="***"` : `val="${cleanText(val, 24)}"`);
      } else if (tag === "select") {
        const opts = Array.from(el.options || [])
          .slice(0, 6)
          .map((o) => cleanText(o.text, 20))
          .filter(Boolean);
        if (opts.length) parts.push(`opts=[${opts.join("|")}]`);
      }

      lines.push(`[${ref}] <${tag}${isEditable ? "*" : ""}> ${parts.join(" ")} @(${cx},${cy})`);
    }

    const bodyText = cleanText(document.body?.innerText || "", 450);
    if (bodyText) lines.push(`Text: ${bodyText}`);

    return {
      snapshotText: lines.join("\n"),
      refMap,
      viewport: { width: vw, height: vh }
    };
  }

  function selectDropdownOption(ref, optionText) {
    const el = liveRefElements.get(ref);
    if (!el || !el.isConnected || el.tagName.toLowerCase() !== "select") {
      return { ok: false, reason: "Select element not found" };
    }
    const target = (optionText || "").trim().toLowerCase();
    const opts = Array.from(el.options || []);
    const match =
      opts.find((o) => o.text.trim().toLowerCase() === target || o.value.trim().toLowerCase() === target) ||
      opts.find((o) => o.text.trim().toLowerCase().includes(target));
    if (!match) return { ok: false, reason: `Option "${optionText}" not found` };
    el.value = match.value;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return { ok: true, chosen: match.text.trim() };
  }

  function downscaleImage(dataUrl, maxWidth = 960, quality = 0.55) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.type === "SKYDIVE_PING") {
      sendResponse({ ok: true });
      return true;
    }

    if (msg.type === "CAPTURE_DOM_SNAPSHOT") {
      sendResponse(captureDomSnapshot());
      return true;
    }

    if (msg.type === "READ_VISIBLE_TEXT") {
      const text = cleanText(document.body?.innerText || "", 2200);
      sendResponse({ title: document.title, url: location.href, text });
      return true;
    }

    if (msg.type === "SELECT_OPTION") {
      sendResponse(selectDropdownOption(msg.ref, msg.option));
      return true;
    }

    if (msg.type === "SCROLL_AND_LOCATE_REF") {
      const el = liveRefElements.get(msg.ref);
      if (el && el.isConnected) {
        // Snapshot refs were already on screen. Do not scroll on behalf of
        // a delayed lookup; the planner can choose a scroll on a fresh view.
        const rect = el.getBoundingClientRect();
        const left = Math.max(0, rect.left), right = Math.min(innerWidth, rect.right);
        const top = Math.max(0, rect.top), bottom = Math.min(innerHeight, rect.bottom);
        const px = Math.floor((left + right) / 2), py = Math.floor((top + bottom) / 2);
        const hit = left < right && top < bottom ? document.elementFromPoint(px, py) : null;
        // A cookie banner or layout change may now cover the model's target.
        // Refresh the snapshot rather than click whatever is in that spot.
        sendResponse(hit && (hit === el || el.contains(hit)) ? { found: true, px, py } : { found: false });
      } else {
        sendResponse({ found: false });
      }
      return true;
    }

    if (msg.type === "DOWNSCALE_IMAGE") {
      downscaleImage(msg.dataUrl, msg.maxWidth || 960, msg.quality || 0.55).then((dataUrl) =>
        sendResponse({ dataUrl })
      );
      return true;
    }

    if (msg.type === "LOCAL_SCROLL") {
      const delta = msg.direction === "up" ? -Math.round(window.innerHeight * 0.72) : Math.round(window.innerHeight * 0.72);
      window.scrollBy({ top: delta, behavior: 'smooth' });
      sendResponse({ ok: true });
      return;
    }

    if (msg.type === "SCROLL_EDGE") {
      window.scrollTo({ top: msg.edge === 'top' ? 0 : document.documentElement.scrollHeight, behavior: 'smooth' });
      sendResponse({ ok: true });
      return;
    }

    if (msg.type === "PULSE_TARGET") {
      pulseTarget(msg.x, msg.y);
      return;
    }

    if (msg.type === "SHOW_PERMISSION_MODAL") {
      openPermissionModal(msg);
      sendResponse({ ok: true });
      return;
    }

    if (msg.type === "HIDE_PERMISSION_MODAL") {
      closePermissionModal();
      return;
    }

    if (msg.type === 'SYNC_GLOBAL_STATE') {
      stateRevision++;
      if (syncVoiceOrb(msg) && msg.whisper) showWhisper(msg.whisper, Boolean(msg.isError), msg.durationMs || 2200);
    }
  });
})();
