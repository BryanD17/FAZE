/** Join class names, skipping falsy values: `cx('a', on && 'b', undefined)`. */
export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}
