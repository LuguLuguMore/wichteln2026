const form = document.getElementById("code-form");
const codeInput = document.getElementById("code-input");
const submitBtn = document.getElementById("submit-btn");
const btnText = submitBtn.querySelector(".btn-text");
const btnLoader = submitBtn.querySelector(".btn-loader");
const errorMsg = document.getElementById("error-msg");
const resultBox = document.getElementById("result-box");
const giverNameEl = document.getElementById("giver-name");
const receiverNameEl = document.getElementById("receiver-name");
const resetBtn = document.getElementById("reset-btn");

let pairingsPromise = null;

function loadPairings() {
  if (window.WICHTEL_DATA) {
    return Promise.resolve(window.WICHTEL_DATA);
  }
  if (!pairingsPromise) {
    pairingsPromise = fetch("./pairings.json", { cache: "no-store" }).then((res) => {
      if (!res.ok) throw new Error("Daten konnten nicht geladen werden.");
      return res.json();
    });
  }
  return pairingsPromise;
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

async function deriveKey(code, saltBytes, iterations) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(code),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );
}

async function tryDecryptEntry(code, entry, iterations) {
  try {
    const salt = base64ToBytes(entry.salt);
    const iv = base64ToBytes(entry.iv);
    const ciphertext = base64ToBytes(entry.data);
    const key = await deriveKey(code, salt, iterations);

    const plaintextBuffer = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      ciphertext
    );

    const dec = new TextDecoder();
    return JSON.parse(dec.decode(plaintextBuffer));
  } catch {
    return null;
  }
}

function setLoading(isLoading) {
  submitBtn.disabled = isLoading;
  btnText.hidden = isLoading;
  btnLoader.hidden = !isLoading;
}

function showError(message) {
  errorMsg.textContent = message;
  errorMsg.hidden = false;
  resultBox.hidden = true;
}

function showResult(giver, receiver) {
  errorMsg.hidden = true;
  giverNameEl.textContent = giver;
  receiverNameEl.textContent = receiver;
  resultBox.hidden = false;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const code = codeInput.value.replace(/\s+/g, "").trim();

  if (!/^\d{4,12}$/.test(code)) {
    showError("Bitte gib einen gültigen Zahlencode ein.");
    return;
  }

  setLoading(true);
  errorMsg.hidden = true;

  try {
    const payload = await loadPairings();
    const iterations = payload.iterations || 100000;

    for (const entry of payload.entries) {
      const match = await tryDecryptEntry(code, entry, iterations);
      if (match && match.giver && match.receiver) {
        showResult(match.giver, match.receiver);
        return;
      }
    }

    showError("Unbekannter Zahlencode. Bitte überprüfe deine Eingabe.");
  } catch (err) {
    showError(err.message || "Ein Fehler ist aufgetreten.");
  } finally {
    setLoading(false);
  }
});

resetBtn.addEventListener("click", () => {
  resultBox.hidden = true;
  errorMsg.hidden = true;
  codeInput.value = "";
  codeInput.focus();
});
