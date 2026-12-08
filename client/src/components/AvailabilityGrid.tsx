import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Button, cx } from './ui/index.ts';
import {
  cellLabel,
  countHours,
  DAY_NAMES,
  DISPLAY_DAYS,
  emptyCells,
  HOURS,
  setCell,
  type Cells,
} from '../lib/availabilityGrid.ts';

const HOUR_LIST = Array.from({ length: HOURS }, (_, h) => h);

type Focus = { col: number; hour: number };

/**
 * A Monday-to-Sunday grid, one cell per hour, in the person's own time zone.
 *
 * - Click a cell to turn it on or off; press and drag to paint several (the
 *   first cell decides whether the drag paints "on" or "off").
 * - Keyboard: Tab into the grid, arrow keys move, Space or Enter toggles.
 *   Only one cell is in the tab order at a time (a "roving" tab index).
 * - On a phone the grid scrolls inside its own box, not the whole page.
 */
export function AvailabilityGrid({
  cells,
  onChange,
  timezone,
}: {
  cells: Cells;
  onChange: (cells: Cells) => void;
  timezone: string;
}) {
  const [focus, setFocus] = useState<Focus>({ col: 0, hour: 18 });
  const paint = useRef<boolean | null>(null);
  // Set when a mouse press already toggled the cell, so the click after it is ignored.
  const pressed = useRef(false);
  // Keep the newest cells for pointer events that fire between renders.
  const latest = useRef(cells);
  latest.current = cells;
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const scrollBox = useRef<HTMLDivElement>(null);
  const scrolled = useRef(false);

  // Open the grid at the person's earliest free hour (or 18:00 when there is
  // none), not at midnight, so saved evenings are visible without scrolling.
  // Only once: later changes (the first hour painted on an empty grid) must not
  // move the grid under the person's pointer.
  useEffect(() => {
    if (scrolled.current) return;
    const hours = cells.flatMap((row) => row.flatMap((on, hour) => (on ? [hour] : [])));
    const first = hours.length > 0 ? Math.min(...hours) : 18;
    const cell = buttons.current.get(`0:${first}`);
    const box = scrollBox.current;
    if (!box || !cell) return;
    const offset = cell.getBoundingClientRect().top - box.getBoundingClientRect().top;
    box.scrollTop = Math.max(0, box.scrollTop + offset - 40);
    scrolled.current = true;
  }, [cells]);

  // A drag that ends outside the grid still has to stop painting.
  useEffect(() => {
    const stop = () => {
      paint.current = null;
      // A drag that ends on another cell gets no click, so clear the flag
      // after any click from this press has had its turn.
      setTimeout(() => {
        pressed.current = false;
      }, 0);
    };
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    return () => {
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
  }, []);

  function apply(day: number, hour: number, value: boolean) {
    const next = setCell(latest.current, day, hour, value);
    if (next !== latest.current) {
      latest.current = next;
      onChange(next);
    }
  }

  function toggle(col: number, hour: number) {
    const day = DISPLAY_DAYS[col] ?? 0;
    apply(day, hour, !latest.current[day]?.[hour]);
  }

  // Mouse and pen paint from the moment the button goes down. Touch is left to
  // the click below, so swiping to scroll the grid on a phone changes nothing.
  function onPointerDown(event: PointerEvent<HTMLButtonElement>, col: number, hour: number) {
    if (event.button !== 0 || event.pointerType === 'touch') return;
    event.preventDefault(); // no text selection while dragging
    event.currentTarget.focus();
    const day = DISPLAY_DAYS[col] ?? 0;
    const value = !latest.current[day]?.[hour];
    paint.current = value;
    pressed.current = true;
    apply(day, hour, value);
  }

  // Taps, Space, Enter and screen-reader activation all arrive as a click.
  function onClick(col: number, hour: number) {
    if (pressed.current) {
      pressed.current = false;
      return;
    }
    toggle(col, hour);
  }

  function onPointerEnter(event: PointerEvent<HTMLButtonElement>, col: number, hour: number) {
    if (paint.current === null) return;
    // The button was released outside the window, so this is not a drag any more.
    if (event.buttons === 0) {
      paint.current = null;
      return;
    }
    apply(DISPLAY_DAYS[col] ?? 0, hour, paint.current);
  }

  function clearAll() {
    const next = emptyCells();
    latest.current = next;
    onChange(next);
  }

  function moveFocus(next: Focus) {
    const col = Math.min(6, Math.max(0, next.col));
    const hour = Math.min(HOURS - 1, Math.max(0, next.hour));
    setFocus({ col, hour });
    buttons.current.get(`${col}:${hour}`)?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, col: number, hour: number) {
    const moves: Record<string, Focus> = {
      ArrowLeft: { col: col - 1, hour },
      ArrowRight: { col: col + 1, hour },
      ArrowUp: { col, hour: hour - 1 },
      ArrowDown: { col, hour: hour + 1 },
      Home: { col, hour: 0 },
      End: { col, hour: HOURS - 1 },
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      moveFocus(move);
    }
  }

  const total = countHours(cells);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-content-muted">
        Times are in <span className="font-medium text-content-primary">{timezone}</span>. Click (or
        drag with a mouse) to mark the hours you can play; arrow keys and Space work too.
      </p>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-sm text-content-primary">
          <span className="text-lg font-bold tabular-nums">{total}</span>{' '}
          <span className="text-content-muted">
            {total === 1 ? 'hour' : 'hours'} a week selected.
          </span>
        </p>
        <div className="flex items-center gap-4">
          <ul aria-hidden className="flex items-center gap-3 text-xs text-content-muted">
            <li className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-xs border border-accent bg-accent" />
              Free
            </li>
            <li className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-xs border border-strong/40 bg-surface-raised" />
              Not free
            </li>
          </ul>
          <Button
            variant="ghost"
            size="sm"
            leadingIcon="x"
            disabled={total === 0}
            onClick={clearAll}
          >
            Clear all
          </Button>
        </div>
      </div>
      <div
        ref={scrollBox}
        className="max-h-[28rem] overflow-auto rounded border border-subtle bg-surface-sunken"
      >
        <table
          role="grid"
          aria-label="Weekly availability"
          className="w-full min-w-[34rem] table-fixed border-separate border-spacing-[3px] select-none text-xs"
        >
          <thead className="sticky top-0 z-10 bg-surface-sunken shadow-[0_1px_0_0_theme(colors.subtle)]">
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-10 w-14 bg-surface-sunken px-1 py-2 text-left font-medium"
              >
                <span className="sr-only">Hour</span>
              </th>
              {DISPLAY_DAYS.map((day) => (
                <th
                  key={day}
                  scope="col"
                  className="px-1 py-2 text-xs font-semibold uppercase tracking-wide text-content-muted"
                >
                  <span aria-hidden>{DAY_NAMES[day].slice(0, 3)}</span>
                  <span className="sr-only">{DAY_NAMES[day]}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {HOUR_LIST.map((hour) => (
              <tr key={hour}>
                <th
                  scope="row"
                  className={cx(
                    'sticky left-0 z-[1] bg-surface-sunken px-1 pr-2 text-right font-normal tabular-nums',
                    hour % 6 === 0 ? 'text-content-primary' : 'text-content-muted',
                  )}
                >
                  {String(hour).padStart(2, '0')}:00
                </th>
                {DISPLAY_DAYS.map((day, col) => {
                  const on = cells[day]?.[hour] === true;
                  const focused = focus.col === col && focus.hour === hour;
                  return (
                    <td key={day} role="gridcell" className="p-0">
                      <button
                        type="button"
                        ref={(el) => {
                          const key = `${col}:${hour}`;
                          if (el) buttons.current.set(key, el);
                          else buttons.current.delete(key);
                        }}
                        tabIndex={focused ? 0 : -1}
                        aria-pressed={on}
                        aria-label={cellLabel(day, hour)}
                        onPointerDown={(e) => onPointerDown(e, col, hour)}
                        onPointerEnter={(e) => onPointerEnter(e, col, hour)}
                        onClick={() => onClick(col, hour)}
                        onKeyDown={(e) => onKeyDown(e, col, hour)}
                        onFocus={() => setFocus({ col, hour })}
                        className={cx(
                          'block h-7 w-full rounded-xs border transition-colors duration-75 focus-visible:ring-offset-surface-sunken',
                          on
                            ? 'border-accent/80 bg-accent hover:bg-accent-hover'
                            : 'border-strong/40 bg-surface-raised hover:border-accent/60 hover:bg-accent/20',
                        )}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
