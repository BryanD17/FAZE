import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from './cx.ts';
import { Icon, type IconName } from './Icon.tsx';

export type TabItem<Id extends string = string> = {
  /** Stable id, also the value passed to `onChange`. */
  id: Id;
  /** Visible label. */
  label: ReactNode;
  /** Optional icon before the label. */
  icon?: IconName;
  /** Optional count after the label. */
  count?: number;
  /** The panel content shown while this tab is selected. */
  panel?: ReactNode;
  disabled?: boolean;
};

export type TabsProps<Id extends string = string> = {
  /** The tabs, in order. */
  items: TabItem<Id>[];
  /** Selected tab id. */
  value: Id;
  /** Called with the new id when the person picks a tab. */
  onChange: (id: Id) => void;
  /** Accessible name of the tab list, e.g. "Group sections". */
  label: string;
  /** `underline` (page sections, default) or `pill` (compact segmented look). */
  variant?: 'underline' | 'pill';
  className?: string;
  /** Classes for the panel wrapper. */
  panelClassName?: string;
  /**
   * Keep every panel mounted and hide the unselected ones, so state inside a
   * panel (an unsaved form) survives switching tabs. Default false.
   */
  keepMounted?: boolean;
};

/**
 * Accessible tabs (WAI-ARIA tabs pattern): `role="tablist"`, roving tab
 * index, Left/Right/Home/End move and select, and the selected tab's
 * `panel` is rendered as its `role="tabpanel"`. Controlled via `value`.
 */
export function Tabs<Id extends string = string>({
  items,
  value,
  onChange,
  label,
  variant = 'underline',
  className,
  panelClassName,
  keepMounted = false,
}: TabsProps<Id>) {
  const base = useId();
  const refs = useRef(new Map<Id, HTMLButtonElement>());
  const enabled = items.filter((t) => !t.disabled);
  const tabId = (id: Id) => `${base}-tab-${id}`;
  const panelId = (id: Id) => `${base}-panel-${id}`;
  const selected = items.find((t) => t.id === value);

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const index = enabled.findIndex((t) => t.id === value);
    let next: TabItem<Id> | undefined;
    if (event.key === 'ArrowRight') next = enabled[(index + 1) % enabled.length];
    else if (event.key === 'ArrowLeft')
      next = enabled[(index - 1 + enabled.length) % enabled.length];
    else if (event.key === 'Home') next = enabled[0];
    else if (event.key === 'End') next = enabled[enabled.length - 1];
    if (!next) return;
    event.preventDefault();
    onChange(next.id);
    refs.current.get(next.id)?.focus();
  }

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-label={label}
        className={cx(
          'flex max-w-full overflow-x-auto',
          variant === 'underline'
            ? 'gap-1 border-b border-subtle'
            : 'inline-flex gap-1 rounded border border-subtle bg-surface-sunken p-1',
        )}
      >
        {items.map((tab) => {
          const active = tab.id === value;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                if (el) refs.current.set(tab.id, el);
                else refs.current.delete(tab.id);
              }}
              type="button"
              role="tab"
              id={tabId(tab.id)}
              aria-selected={active}
              aria-controls={tab.panel !== undefined ? panelId(tab.id) : undefined}
              tabIndex={active ? 0 : -1}
              disabled={tab.disabled}
              onClick={() => onChange(tab.id)}
              onKeyDown={onKeyDown}
              className={cx(
                'inline-flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap px-3 text-sm font-medium transition-colors disabled:opacity-50',
                variant === 'underline'
                  ? cx(
                      'relative -mb-px border-b-2',
                      active
                        ? 'border-accent text-content-primary'
                        : 'border-transparent text-content-muted hover:text-content-primary',
                    )
                  : cx(
                      'rounded-sm sm:min-h-8',
                      active
                        ? 'bg-surface-overlay text-content-primary'
                        : 'text-content-muted hover:text-content-primary',
                    ),
              )}
            >
              {tab.icon ? (
                <Icon name={tab.icon} size={16} className={active ? 'text-accent' : undefined} />
              ) : null}
              {tab.label}
              {tab.count !== undefined ? (
                <span className="rounded-full bg-surface-overlay px-1.5 text-xs tabular-nums text-content-muted">
                  {tab.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      {items
        .filter((tab) => tab.panel !== undefined && (keepMounted || tab.id === selected?.id))
        .map((tab) => (
          <div
            key={tab.id}
            role="tabpanel"
            id={panelId(tab.id)}
            aria-labelledby={tabId(tab.id)}
            hidden={tab.id !== selected?.id}
            tabIndex={0}
            className={cx('pt-4 focus-visible:ring-offset-0', panelClassName)}
          >
            {tab.panel}
          </div>
        ))}
    </div>
  );
}
