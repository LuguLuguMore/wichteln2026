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

const demoBanner = document.getElementById("demo-banner");
const receiverWishesNameEl = document.getElementById("receiver-wishes-name");
const receiverWishesList = document.getElementById("receiver-wishes-list");
const receiverWishesEmpty = document.getElementById("receiver-wishes-empty");
const refreshWishesBtn = document.getElementById("refresh-wishes-btn");

const wishForm = document.getElementById("wish-form");
const wishInput = document.getElementById("wish-input");
const wishAddBtn = document.getElementById("wish-add-btn");
const ownWishesList = document.getElementById("own-wishes-list");
const ownWishesEmpty = document.getElementById("own-wishes-empty");
const wishSaveStatus = document.getElementById("wish-save-status");
const wishErrorMsg = document.getElementById("wish-error-msg");

let pairingsPromise = null;
let currentSession = null;
let isSavingWishes = false;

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
  receiverWishesNameEl.textContent = receiver;
  resultBox.hidden = false;

  currentSession = {
    giver,
    receiver,
    ownWishes: [],
  };

  demoBanner.hidden = Boolean(getFirebaseBaseUrl());
  wishErrorMsg.hidden = true;
  wishSaveStatus.textContent = "";
  loadAllWishesForSession();
}

function getFirebaseBaseUrl() {
  const raw = window.WICHTEL_CONFIG?.firebaseDbUrl || "";
  return raw.trim().replace(/\/+$/, "");
}

function toDbKey(name) {
  return encodeURIComponent(name.trim().toLowerCase()).replace(/\./g, "%2E");
}

function createWishId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function fetchWishes(personName) {
  const key = toDbKey(personName);
  const baseUrl = getFirebaseBaseUrl();

  if (!baseUrl) {
    const raw = localStorage.getItem(`wichteln2026_wishes_${key}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed.items) ? parsed.items : [];
  }

  const res = await fetch(`${baseUrl}/wishes/${key}.json`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error("Wünsche konnten nicht geladen werden.");
  }
  const data = await res.json();
  if (!data || !Array.isArray(data.items)) return [];
  return data.items;
}

async function persistWishes(personName, items) {
  const key = toDbKey(personName);
  const baseUrl = getFirebaseBaseUrl();
  const payload = { items, updatedAt: Date.now() };

  if (!baseUrl) {
    localStorage.setItem(`wichteln2026_wishes_${key}`, JSON.stringify(payload));
    return;
  }

  const res = await fetch(`${baseUrl}/wishes/${key}.json`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error("Wünsche konnten nicht gespeichert werden.");
  }
}

function appendLinkedText(container, text) {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = String(text).split(urlRegex);
  for (const part of parts) {
    if (!part) continue;
    if (/^https?:\/\//.test(part)) {
      const link = document.createElement("a");
      link.href = part;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = part;
      container.appendChild(link);
    } else {
      container.appendChild(document.createTextNode(part));
    }
  }
}

function renderWishList(listEl, emptyEl, items, options = {}) {
  const { editable = false } = options;
  listEl.replaceChildren();
  emptyEl.hidden = items.length > 0;

  for (const item of items) {
    const li = document.createElement("li");
    li.className = "wish-item";

    const textSpan = document.createElement("span");
    textSpan.className = "wish-item-text";
    appendLinkedText(textSpan, item.text);
    li.appendChild(textSpan);

    if (editable) {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "wish-delete-btn";
      delBtn.title = "Wunsch entfernen";
      delBtn.setAttribute("aria-label", `Wunsch entfernen: ${item.text}`);
      delBtn.textContent = "✕";
      delBtn.disabled = isSavingWishes;
      delBtn.addEventListener("click", () => removeOwnWish(item.id));
      li.appendChild(delBtn);
    }

    listEl.appendChild(li);
  }
}

async function loadAllWishesForSession() {
  if (!currentSession) return;
  const sessionSnapshot = currentSession;
  refreshWishesBtn.disabled = true;

  try {
    const [receiverItems, ownItems] = await Promise.all([
      fetchWishes(sessionSnapshot.receiver),
      fetchWishes(sessionSnapshot.giver),
    ]);
    if (currentSession !== sessionSnapshot) return;

    currentSession.ownWishes = ownItems;
    renderWishList(receiverWishesList, receiverWishesEmpty, receiverItems, { editable: false });
    renderWishList(ownWishesList, ownWishesEmpty, ownItems, { editable: true });
    wishErrorMsg.hidden = true;
  } catch (err) {
    if (currentSession !== sessionSnapshot) return;
    wishErrorMsg.textContent = err.message || "Fehler beim Laden der Wünsche.";
    wishErrorMsg.hidden = false;
  } finally {
    refreshWishesBtn.disabled = false;
  }
}

async function saveOwnWishes(nextItems) {
  if (!currentSession || isSavingWishes) return;
  const sessionSnapshot = currentSession;
  isSavingWishes = true;
  wishAddBtn.disabled = true;
  wishSaveStatus.textContent = "Speichere...";
  wishErrorMsg.hidden = true;
  renderWishList(ownWishesList, ownWishesEmpty, sessionSnapshot.ownWishes, { editable: true });

  try {
    await persistWishes(sessionSnapshot.giver, nextItems);
    if (currentSession !== sessionSnapshot) return;
    currentSession.ownWishes = nextItems;
    wishSaveStatus.textContent = "Gespeichert ✓";
  } catch (err) {
    if (currentSession !== sessionSnapshot) return;
    wishSaveStatus.textContent = "";
    wishErrorMsg.textContent = err.message || "Fehler beim Speichern.";
    wishErrorMsg.hidden = false;
  } finally {
    isSavingWishes = false;
    wishAddBtn.disabled = false;
    if (currentSession === sessionSnapshot) {
      renderWishList(ownWishesList, ownWishesEmpty, currentSession.ownWishes, { editable: true });
    }
  }
}

function removeOwnWish(wishId) {
  if (!currentSession || isSavingWishes) return;
  const nextItems = currentSession.ownWishes.filter((item) => item.id !== wishId);
  saveOwnWishes(nextItems);
}

wishForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!currentSession || isSavingWishes) return;
  const text = wishInput.value.trim();
  if (!text) return;

  const nextItems = [
    ...currentSession.ownWishes,
    { id: createWishId(), text, createdAt: Date.now() },
  ];
  wishInput.value = "";
  saveOwnWishes(nextItems);
});

refreshWishesBtn.addEventListener("click", () => {
  loadAllWishesForSession();
});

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
  currentSession = null;
  resultBox.hidden = true;
  errorMsg.hidden = true;
  wishErrorMsg.hidden = true;
  wishSaveStatus.textContent = "";
  receiverWishesList.replaceChildren();
  ownWishesList.replaceChildren();
  wishInput.value = "";
  codeInput.value = "";
  codeInput.focus();
});
