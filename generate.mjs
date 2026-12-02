import { webcrypto, randomInt } from "node:crypto";
import { writeFileSync } from "node:fs";

const PARTICIPANTS = [
  "Luca",
  "Davide",
  "Domenica",
  "Alessandra",
  "Raphaela",
  "Werni",
  "Esthi",
];

const ITERATIONS = 100000;

/**
 * Sattolo's algorithm: produces a random cyclic derangement
 * so no participant draws themselves.
 */
function createDerangement(names) {
  const receivers = [...names];
  for (let i = receivers.length - 1; i > 0; i--) {
    const j = randomInt(0, i); // 0 <= j < i
    [receivers[i], receivers[j]] = [receivers[j], receivers[i]];
  }
  return names.map((giver, idx) => ({ giver, receiver: receivers[idx] }));
}

function generateUniqueCodes(count) {
  const codes = new Set();
  while (codes.size < count) {
    codes.add(String(randomInt(100000, 1000000)));
  }
  return [...codes];
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

async function encryptPairing(code, payload) {
  const subtle = webcrypto.subtle;
  const enc = new TextEncoder();

  const salt = webcrypto.getRandomValues(new Uint8Array(16));
  const iv = webcrypto.getRandomValues(new Uint8Array(12));

  const keyMaterial = await subtle.importKey(
    "raw",
    enc.encode(code),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  const key = await subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt"]
  );

  const ciphertext = await subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    enc.encode(JSON.stringify(payload))
  );

  return {
    salt: Buffer.from(salt).toString("base64"),
    iv: Buffer.from(iv).toString("base64"),
    data: Buffer.from(ciphertext).toString("base64"),
  };
}

async function main() {
  const pairings = createDerangement(PARTICIPANTS);
  const codes = generateUniqueCodes(PARTICIPANTS.length);

  const encryptedEntries = [];
  const secretLines = [
    "GEHEIME WICHTEL-CODES (NICHT AUF GITHUB HOCHLADEN!)",
    "==================================================",
    "Jede Person bekommt nur ihren eigenen 6-stelligen Code:",
    "",
  ];

  for (let i = 0; i < pairings.length; i++) {
    const pairing = pairings[i];
    const code = codes[i];
    const encrypted = await encryptPairing(code, pairing);
    encryptedEntries.push(encrypted);
    secretLines.push(`${pairing.giver.padEnd(12, " ")} -> ${code}`);
  }

  const output = {
    version: 1,
    iterations: ITERATIONS,
    entries: shuffleArray(encryptedEntries),
  };

  const jsonText = JSON.stringify(output, null, 2);
  writeFileSync("pairings.json", jsonText + "\n", "utf8");
  writeFileSync("data.js", `window.WICHTEL_DATA = ${jsonText};\n`, "utf8");
  writeFileSync("CODES_GEHEIM.txt", secretLines.join("\n") + "\n", "utf8");

  console.log("Fertig! data.js, pairings.json und CODES_GEHEIM.txt wurden erstellt.");
}

main();
