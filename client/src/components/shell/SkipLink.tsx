/** "Skip to content" link, visible only when focused. Targets `#content`. */
export function SkipLink() {
  return (
    <a
      href="#content"
      className="sr-only rounded-sm bg-accent px-4 py-2.5 font-medium text-content-on-accent focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60]"
    >
      Skip to content
    </a>
  );
}
