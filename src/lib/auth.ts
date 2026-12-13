import type { UserRole } from '../types/kas';

/**
 * SHA-256 hash untuk PIN default Bendahara ("123456").
 * PIN tidak pernah disimpan dalam bentuk plain text di kode sumber maupun storage.
 */
const DEFAULT_PIN_SHA256 =
  '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92';

const PIN_HASH_STORAGE_KEY = 'kaskosan_admin_pin_sha256_v1';
const SESSION_ROLE_KEY = 'kaskosan_session_role_v1';
const SESSION_ADMIN_HASH_KEY = 'kaskosan_session_pin_hash_v1';
const SESSION_GATE_SEEN_KEY = 'kaskosan_gate_seen_v1';

/**
 * Pure JS SHA-256 fallback bila crypto.subtle tidak tersedia pada origin non-secure.
 */
function sha256Fallback(ascii: string): string {
  const rightRotate = (value: number, amount: number) =>
    (value >>> amount) | (value << (32 - amount));

  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = '';
  const words: number[] = [];
  const asciiBitLength = ascii.length * 8;

  const hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;
  const isComposite: Record<number, boolean> = {};

  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) {
        isComposite[i] = true;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  ascii += '\x80';
  while ((ascii.length % 64) - 56) ascii += '\x00';
  for (let i = 0; i < ascii.length; i++) {
    const j = ascii.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);

    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

      hash.unshift((temp1 + temp2) | 0);
      hash.pop();
      hash[4] = (hash[4] + temp1) | 0;
    }

    for (let i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

export async function hashPinSha256(pin: string): Promise<string> {
  const normalized = pin.trim();
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(normalized);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  return sha256Fallback(normalized);
}

export function getStoredPinHash(): string {
  try {
    const customHash = localStorage.getItem(PIN_HASH_STORAGE_KEY);
    if (customHash && /^[a-f0-9]{64}$/i.test(customHash)) {
      return customHash;
    }
  } catch {
    // ignore storage access issues
  }
  return DEFAULT_PIN_SHA256;
}

export function getSessionAdminPinHash(): string | null {
  try {
    const hash = sessionStorage.getItem(SESSION_ADMIN_HASH_KEY);
    if (hash && /^[a-f0-9]{64}$/i.test(hash)) {
      return hash;
    }
  } catch {
    // ignore
  }
  return null;
}

export function saveSessionAdminPinHash(pinHash: string | null): void {
  try {
    if (pinHash) {
      sessionStorage.setItem(SESSION_ADMIN_HASH_KEY, pinHash);
    } else {
      sessionStorage.removeItem(SESSION_ADMIN_HASH_KEY);
    }
  } catch {
    // ignore
  }
}

export async function verifyAdminPin(pin: string): Promise<boolean> {
  const inputHash = await hashPinSha256(pin);

  try {
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'verify', pinHash: inputHash }),
    });
    if (res.ok) {
      saveSessionAdminPinHash(inputHash);
      return true;
    }
    if (res.status === 401) {
      return false;
    }
  } catch {
    // Fallback offline / dev tanpa API route
  }

  const localValid = inputHash === getStoredPinHash();
  if (localValid) {
    saveSessionAdminPinHash(inputHash);
  }
  return localValid;
}

export async function updateAdminPin(
  currentPin: string,
  newPin: string
): Promise<{ ok: boolean; error?: string }> {
  if (!/^\d{4,8}$/.test(newPin.trim())) {
    return { ok: false, error: 'PIN baru harus berupa 4 hingga 8 digit angka.' };
  }

  const currentHash = await hashPinSha256(currentPin);
  const newHash = await hashPinSha256(newPin);

  try {
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'change',
        currentPinHash: currentHash,
        newPinHash: newHash,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
    };

    if (!res.ok) {
      return { ok: false, error: data.error ?? 'PIN saat ini tidak sesuai.' };
    }

    localStorage.setItem(PIN_HASH_STORAGE_KEY, newHash);
    saveSessionAdminPinHash(newHash);
    return { ok: true };
  } catch {
    // Fallback offline / dev lokal
    if (currentHash !== getStoredPinHash()) {
      return { ok: false, error: 'PIN saat ini tidak sesuai.' };
    }
    localStorage.setItem(PIN_HASH_STORAGE_KEY, newHash);
    saveSessionAdminPinHash(newHash);
    return { ok: true };
  }
}

export function getInitialSessionRole(): UserRole {
  try {
    const saved = sessionStorage.getItem(SESSION_ROLE_KEY);
    if (saved === 'ADMIN' && getSessionAdminPinHash()) {
      return 'ADMIN';
    }
    if (saved === 'VIEWER') {
      return 'VIEWER';
    }
  } catch {
    // ignore
  }
  return 'VIEWER';
}

export function saveSessionRole(role: UserRole): void {
  try {
    sessionStorage.setItem(SESSION_ROLE_KEY, role);
    sessionStorage.setItem(SESSION_GATE_SEEN_KEY, '1');
    if (role !== 'ADMIN') {
      sessionStorage.removeItem(SESSION_ADMIN_HASH_KEY);
    }
  } catch {
    // ignore
  }
}

export function hasSeenAuthGate(): boolean {
  try {
    return sessionStorage.getItem(SESSION_GATE_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markAuthGateSeen(): void {
  try {
    sessionStorage.setItem(SESSION_GATE_SEEN_KEY, '1');
  } catch {
    // ignore
  }
}
