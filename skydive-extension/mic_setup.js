const grantBtn = document.getElementById("grantBtn");
const statusEl = document.getElementById("status");

async function requestMic() {
  try {
    statusEl.textContent = "Requesting microphone permission...";
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    statusEl.textContent = 'Microphone allowed. Return to the Skydive popup and click Start live voice.';
    grantBtn.disabled = true;
  } catch (err) {
    statusEl.style.color = "#f87171";
    statusEl.textContent = `Permission denied (${err.message}). Click the lock icon in the address bar to allow Microphone.`;
  }
}

grantBtn.addEventListener('click', requestMic);
