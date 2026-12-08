/**
 * Dates and times in the player's own browser locale, without seconds, so a
 * London player sees "17 Oct, 21:00" and a New York player "Oct 17, 9:00 PM".
 */
const dateFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });
const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
});
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

export function formatDate(iso: string) {
  return dateFormat.format(new Date(iso));
}

export function formatDateTime(iso: string) {
  return dateTimeFormat.format(new Date(iso));
}

/** Chat stamps: just the time for today, the date and time before that. */
export function formatMessageTime(iso: string, now = new Date()) {
  const date = new Date(iso);
  const sameDay = date.toDateString() === now.toDateString();
  return sameDay
    ? timeFormat.format(date)
    : `${dateFormat.format(date)}, ${timeFormat.format(date)}`;
}

const longDateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

/** "8 Dec 2026": for member-since dates. */
export function formatLongDate(iso: string) {
  return longDateFormat.format(new Date(iso));
}
