const longDateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

/** "8 Dec 2026" in the player's own locale: for member-since dates. */
export function formatLongDate(iso: string) {
  return longDateFormat.format(new Date(iso));
}
