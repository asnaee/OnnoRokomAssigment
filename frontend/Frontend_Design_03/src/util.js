// Idempotency-Key বানায়। http (non-secure) পেজে crypto.randomUUID নাও থাকতে পারে, তাই fallback আছে।
export function newKey() {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === "function") return c.randomUUID();
  const b = new Uint8Array(16);
  if (c && typeof c.getRandomValues === "function") c.getRandomValues(b);
  else for (let i = 0; i < b.length; i++) b[i] = Math.floor(Math.random() * 256);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

// একই অনুরোধ আবার পাঠালে একই key; ইনপুট বদলালে নতুন key।
export function keyFor(ref, signature) {
  if (!ref.current.key || ref.current.sig !== signature) {
    ref.current = { sig: signature, key: newKey() };
  }
  return ref.current.key;
}

export function resetKey(ref) {
  ref.current = { sig: "", key: "" };
}
