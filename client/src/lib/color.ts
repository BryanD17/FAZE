/**
 * Deterministic colours for generated art (avatars, game tiles). The same
 * string always gives the same hue. Saturation / lightness are capped so a
 * white letter on top stays at least 4.5 : 1 for every hue (worst case, the
 * yellow hue 60, measured 5.0 : 1 at 50% / 30%).
 */

/** 32-bit FNV-1a hash of a string. */
export function hashString(value: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** A hue 0–359 for a string. */
export function hueOf(value: string): number {
  return hashString(value.trim().toLowerCase()) % 360;
}

/** Solid background for an avatar: white initials stay >= 5 : 1. */
export function avatarBackground(name: string): string {
  return `hsl(${hueOf(name)} 50% 30%)`;
}

/** Two-stop gradient for a game tile; both stops keep white text >= 5 : 1. */
export function tileGradient(title: string): string {
  const hue = hueOf(title);
  const second = (hue + 40) % 360;
  return `linear-gradient(150deg, hsl(${hue} 60% 28%) 0%, hsl(${second} 55% 14%) 100%)`;
}

/** First letter or digit of a string, upper-cased; "?" when there is none. */
export function initialOf(value: string): string {
  const match = value.match(/[\p{L}\p{N}]/u);
  return match ? match[0].toUpperCase() : '?';
}

/** Up to two initials from a display name ("Maya Chen" -> "MC"). */
export function initialsOf(name: string): string {
  const words = name
    .trim()
    .split(/[\s._-]+/)
    .map((w) => w.match(/[\p{L}\p{N}]/u)?.[0] ?? '')
    .filter(Boolean);
  if (words.length === 0) return '?';
  const first = words[0] ?? '';
  const last = words.length > 1 ? (words[words.length - 1] ?? '') : '';
  return (first + last).toUpperCase();
}
