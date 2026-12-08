import type { ConnectionProvider } from '@faze/shared';

export type ProviderInfo = {
  label: string;
  /** Short mark drawn on the service's tile. */
  mark: string;
  /** The service's own colour: brand data, not a FAZE theme colour. */
  color: string;
  /** What the player should type, shown as the field's hint. */
  hint: string;
  placeholder: string;
  /** A public page for the handle, when the service has one. */
  url?: (handle: string) => string;
};

export const PROVIDERS: Record<ConnectionProvider, ProviderInfo> = {
  steam: {
    label: 'Steam',
    mark: 'St',
    color: '#1B2838',
    hint: 'Your custom URL name, or the 17-digit Steam ID from your profile address.',
    placeholder: 'nightowl or 7656119…',
    // A 17-digit SteamID64 never changes and lives under /profiles/; a custom name lives under /id/.
    url: (h) =>
      /^\d{17}$/.test(h)
        ? `https://steamcommunity.com/profiles/${h}`
        : `https://steamcommunity.com/id/${encodeURIComponent(h)}`,
  },
  discord: {
    label: 'Discord',
    mark: 'Dc',
    color: '#5865F2',
    hint: 'Your Discord username.',
    placeholder: 'nightowl',
  },
  riot: {
    label: 'Riot ID',
    mark: 'Ri',
    color: '#D13639',
    hint: 'Name and tagline, e.g. Night Owl#EUW.',
    placeholder: 'Night Owl#EUW',
  },
  battlenet: {
    label: 'Battle.net',
    mark: 'Bn',
    color: '#148EFF',
    hint: 'Your BattleTag, e.g. NightOwl#1234.',
    placeholder: 'NightOwl#1234',
  },
  epic: {
    label: 'Epic Games',
    mark: 'Ep',
    color: '#313131',
    hint: 'Your Epic display name.',
    placeholder: 'NightOwl',
  },
  xbox: {
    label: 'Xbox',
    mark: 'Xb',
    color: '#107C10',
    hint: 'Your gamertag.',
    placeholder: 'Night Owl',
  },
  playstation: {
    label: 'PlayStation',
    mark: 'PS',
    color: '#0070D1',
    hint: 'Your PSN online ID.',
    placeholder: 'NightOwl_99',
  },
  twitch: {
    label: 'Twitch',
    mark: 'Tw',
    color: '#9146FF',
    hint: 'Your Twitch channel name.',
    placeholder: 'nightowl',
    url: (h) => `https://www.twitch.tv/${encodeURIComponent(h)}`,
  },
};

/** Curated colours that all sit well behind FAZE's navy and white text; each has a name to read out. */
export type Swatch = { color: string; name: string };

export const BANNER_PRESETS: Swatch[] = [
  { color: '#2A2366', name: 'Midnight violet' },
  { color: '#5B3FE0', name: 'Signal violet' },
  { color: '#1F4E79', name: 'Deep blue' },
  { color: '#13665A', name: 'Teal' },
  { color: '#3A6B2E', name: 'Moss' },
  { color: '#8A5A12', name: 'Amber' },
  { color: '#8C2F39', name: 'Crimson' },
  { color: '#4A4E69', name: 'Slate' },
];

export const ACCENT_PRESETS: Swatch[] = [
  { color: '#A996FF', name: 'Violet glow' },
  { color: '#7CC4FF', name: 'Sky' },
  { color: '#5FD3B0', name: 'Mint' },
  { color: '#9BD46A', name: 'Lime' },
  { color: '#F2C14E', name: 'Gold' },
  { color: '#F29E6B', name: 'Peach' },
  { color: '#F0686C', name: 'Coral' },
  { color: '#E8E6F0', name: 'Bone' },
];

export const DEFAULT_BANNER = BANNER_PRESETS[0]!.color;
export const DEFAULT_ACCENT = ACCENT_PRESETS[0]!.color;
