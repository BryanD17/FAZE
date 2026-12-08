const PLATFORM_NAMES: Record<string, string> = {
  pc: 'PC',
  playstation: 'PlayStation',
  xbox: 'Xbox',
  switch: 'Switch',
  mobile: 'Mobile',
};

/** Display name for a platform slug from the API ("pc" → "PC", "playstation" → "PlayStation"). */
export function platformName(slug: string) {
  return PLATFORM_NAMES[slug] ?? slug.charAt(0).toUpperCase() + slug.slice(1);
}
