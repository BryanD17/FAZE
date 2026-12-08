/** "Skip to content" link, visible only when focused. Targets `#content`. */
export function SkipLink() {
  return (
    <a
      href="#content"
      className="sr-only rounded-sm bg-accent font-medium text-content-on-accent focus:not-sr-only focus:px-4 focus:py-2.5 focus:fixed focus:left-3 focus:top-3 focus:z-[60]"
    >
      Skip to content
    </a>
  );
}
