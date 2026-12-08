/**
 * Steam serves store art at a fixed address built from the app ID. The URL is
 * built here, in the browser, and never stored: game.cover_url stays reserved
 * for art the RAWG enrichment fetched from a real API response.
 */
const STEAM_ASSETS = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps';

/** The tall 600x900 library cover, or null when the game has no app ID. */
export function steamCoverUrl(appId: number | null | undefined): string | null {
  return appId ? `${STEAM_ASSETS}/${appId}/library_600x900.jpg` : null;
}

/** The wide 460x215 store header. Older games often have this but no library cover. */
export function steamHeaderUrl(appId: number | null | undefined): string | null {
  return appId ? `${STEAM_ASSETS}/${appId}/header.jpg` : null;
}
