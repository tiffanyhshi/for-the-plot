/**
 * Normalize and validate device tokens from Capacitor Push (APNs hex or FCM-style opaque).
 */

export function normalizePushDeviceToken(raw: string): string | null {
  const t = raw.trim();
  if (!t) return null;

  const hexOnly = t.replace(/\s/g, "");
  if (/^[0-9a-fA-F]{64}$/.test(hexOnly)) {
    return hexOnly.toLowerCase();
  }

  if (/^[A-Za-z0-9_:-]{80,4096}$/.test(t)) {
    return t;
  }

  return null;
}
