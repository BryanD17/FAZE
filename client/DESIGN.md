---
name: FAZE
description: Find your group. Ranked game groups for real players, on a dark navy lobby with one violet signal.
colors:
  midnight-navy: '#12162B'
  raised-navy: '#1B2040'
  overlay-navy: '#262C52'
  hairline: '#2E3458'
  bone-white: '#F4F3EE'
  mist: '#BFC4DA'
  dusk: '#8A90AD'
  signal-violet: '#5B3FE0'
  signal-violet-pressed: '#4E33D1'
  violet-shadow: '#2A2366'
  violet-glow: '#A996FF'
  violet-glow-hover: '#C9BDFF'
  region-green: '#3FBF7F'
  free-time-amber: '#E0A33E'
  alert-coral: '#F0686C'
typography:
  display:
    fontFamily: 'Space Grotesk, DM Sans, system-ui, sans-serif'
    fontSize: '6rem'
    fontWeight: 700
    lineHeight: 1
    letterSpacing: '-0.025em'
  headline:
    fontFamily: 'Space Grotesk, DM Sans, system-ui, sans-serif'
    fontSize: '1.875rem'
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: '-0.025em'
  title:
    fontFamily: 'DM Sans, system-ui, sans-serif'
    fontSize: '1.125rem'
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: 'DM Sans, system-ui, sans-serif'
    fontSize: '1rem'
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: 'DM Sans, system-ui, sans-serif'
    fontSize: '0.875rem'
    fontWeight: 500
    lineHeight: 1.4
  caption:
    fontFamily: 'DM Sans, system-ui, sans-serif'
    fontSize: '0.75rem'
    fontWeight: 400
    lineHeight: 1.3
rounded:
  sm: '8px'
  md: '12px'
  lg: '16px'
  full: '9999px'
spacing:
  '1': '4px'
  '2': '8px'
  '3': '12px'
  '4': '16px'
  '6': '24px'
  '10': '40px'
components:
  button-primary:
    backgroundColor: '{colors.signal-violet}'
    textColor: '{colors.bone-white}'
    rounded: '{rounded.sm}'
    padding: '10px 20px'
  button-primary-hover:
    backgroundColor: '{colors.signal-violet-pressed}'
    textColor: '{colors.bone-white}'
  button-secondary:
    backgroundColor: 'transparent'
    textColor: '{colors.mist}'
    rounded: '{rounded.sm}'
    padding: '6px 12px'
    height: '40px'
  button-secondary-hover:
    backgroundColor: '{colors.overlay-navy}'
    textColor: '{colors.bone-white}'
  input:
    backgroundColor: '{colors.raised-navy}'
    textColor: '{colors.bone-white}'
    rounded: '{rounded.sm}'
    padding: '8px 12px'
  card-group:
    backgroundColor: '{colors.raised-navy}'
    textColor: '{colors.bone-white}'
    rounded: '{rounded.md}'
    padding: '16px'
  card-group-hover:
    backgroundColor: '{colors.overlay-navy}'
  nav-link:
    textColor: '{colors.mist}'
    rounded: '{rounded.sm}'
    padding: '8px'
  nav-link-active:
    textColor: '{colors.violet-glow}'
  availability-cell:
    backgroundColor: '{colors.midnight-navy}'
    rounded: '{rounded.sm}'
    height: '28px'
  availability-cell-on:
    backgroundColor: '{colors.signal-violet}'
---

# Design System: FAZE

## Overview

**Creative North Star: "The Late-Night Lobby"**

FAZE is a calm, dark room where players gather after work or school. The walls are midnight navy, the furniture is a step lighter, and there is one light in the room: signal violet, which always means "this is where you act" (join, save, schedule, browse). Everything else stays quiet, so the violet never has to compete.

The system is flat and tonal. Depth comes from navy surfaces stepping lighter, not from shadows. Type does the structural work: Space Grotesk headings are tight and confident; DM Sans carries everything a player reads or types. Numbers that matter (match scores, member counts, hours in common) are tabular and line up, because FAZE's promise is that every match shows its working.

Density is moderate and readable: single-column pages around 768px wide, generous vertical gaps between cards, nothing crammed. The same tokens drive the website and the presentation deck, so the two look like one product.

**Key Characteristics:**

- Dark only (`color-scheme: dark`), navy, never pure black.
- One violet accent for actions; a lighter violet for violet text and lines.
- Flat surfaces separated by tone and hairline borders.
- Space Grotesk headings, DM Sans text, tabular numbers.
- A visible focus ring on every interactive element.

## Colors

A night-time palette: three navy steps, warm off-white text, and a single violet signal, with three supporting colours reserved for meaning.

### Primary

- **Signal Violet** (#5B3FE0): fills for the one main action on a screen (primary buttons, the "Browse Groups" call to action), selected availability hours, and the game part of the score bar. It is only 2.8:1 on navy, so it is never used for text or thin lines.
- **Signal Violet, pressed** (#4E33D1): hover and pressed state of filled violet buttons (bone-white text on it is 6.9:1).
- **Violet Glow** (#A996FF): the violet whenever it is text, a border or a focus ring on navy (7.2:1): the active nav link, links, match scores, the "Z" in the FAZE wordmark. **Violet Glow, hover** (#C9BDFF) is its hover state.
- **Violet Shadow** (#2A2366): a muted violet tint for quiet violet backgrounds.

### Secondary

- **Region Green** (#3FBF7F): the region part of the score breakdown, and success messages.
- **Free-Time Amber** (#E0A33E): the free-time part of the score breakdown, and warnings.
- **Alert Coral** (#F0686C): errors and destructive states (5.9:1 on navy).

### Neutral

- **Midnight Navy** (#12162B): the page background and browser theme colour.
- **Raised Navy** (#1B2040): cards, inputs, menus, the chat box and the availability grid.
- **Overlay Navy** (#262C52): hover and pressed states on raised surfaces; the game tile behind its art.
- **Hairline** (#2E3458): every border and divider.
- **Bone White** (#F4F3EE): primary text (16.1:1 on navy).
- **Mist** (#BFC4DA): secondary text, inactive nav links, descriptions (10.3:1).
- **Dusk** (#8A90AD): timestamps and hints only (5.7:1; 5.0:1 on raised).

### Named Rules

**The One Signal Rule.** A screen has one filled Signal Violet action. Secondary actions are outlined in Hairline with Mist text.

**The Glow-for-Lines Rule.** Violet as text, a border or a ring is always Violet Glow (#A996FF), never Signal Violet. Tailwind's `text-accent`, `border-accent` and `ring-accent` already resolve to it; `bg-accent` stays Signal Violet.

**The Semantic Token Rule.** Feature code uses the semantic token names only (`surface`, `content`, `accent`, `subtle`, `success`, `warn`, `danger`). A raw hex value in a feature file is a review rejection.

## Typography

**Display Font:** Space Grotesk (with DM Sans, system-ui)
**Body Font:** DM Sans (with system-ui, -apple-system, Segoe UI)

**Character:** Space Grotesk gives headings a squared-off, slightly technical edge that suits a gaming product without shouting; DM Sans is warm, round and very readable at small sizes on a dark background.

### Hierarchy

- **Display** (Space Grotesk 700, 4.5rem to 6rem, line-height 1, tight tracking): the FAZE wordmark on the home page only.
- **Headline** (Space Grotesk 600, 1.875rem): one page title per screen ("Matches", "Your profile").
- **Title** (DM Sans 600, 1.125rem): group names on cards; section headings inside a page.
- **Body** (DM Sans 400, 1rem, line-height 1.5): descriptions, chat messages, form values. The home tagline steps up to 1.25rem in Mist.
- **Label** (DM Sans 500, 0.875rem): form labels, nav links, card metadata, buttons in dense places.
- **Caption** (DM Sans 400, 0.75rem): score-breakdown legends, availability grid hours.

### Named Rules

**The Tabular Numbers Rule.** Scores, member counts, hours and dates use tabular figures so they do not jitter as digits change.

**The Heading Face Rule.** Only `h1`–`h3` and the wordmark use Space Grotesk. Everything a player reads or types is DM Sans.

**The No-Kicker Rule.** No small uppercase label above a heading. The heading carries its own weight. Headings use `text-wrap: balance` and running text `text-wrap: pretty`, so no line ends on one orphaned word.

## Layout

Single-column and centred. App pages sit in a container about 768px wide (`max-w-3xl`) with 16px side padding and 40px top and bottom padding; the profile form and auth forms are narrower. The home page is a full-height centred hero.

The header is a 64px bar with the wordmark on the left and text links on the right, separated from the page by a Hairline border; on phones the links wrap under the wordmark.

Spacing follows a 4px scale (4, 8, 12, 16, 24, 40px; the config adds 2, 6, 10 and 14px half-steps). Cards in a list are 12px apart; content inside a card is 16px from the edge. Anything off the scale is a design bug.

Breakpoints are Tailwind's defaults; `sm` (640px) widens header padding and `md` (768px) shows the home page's floating game tags.

## Elevation & Depth

FAZE is flat by default. Depth comes from tonal layering: Midnight Navy page, Raised Navy cards, Overlay Navy for hover. Borders in Hairline separate surfaces that sit side by side.

### Shadow Vocabulary

- **Raised** (`box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45)`): the only shadow in the system, used for the floating game tags on the home page.

### Named Rules

**The Tone-Not-Shadow Rule.** To lift something, move it one navy step lighter. Do not add new shadows.

## Shapes

Soft, consistent rounding and rectangular structure. Inputs, buttons, tiles and grid cells use small corners (8px); cards and panels use medium corners (12px); 16px is available for large panels. Fully round shapes are limited to the small legend dots in the score breakdown. Borders are 1px Hairline; focus is a 2px Violet Glow ring offset 2px from the navy background.

## Components

### Buttons

Quiet and confident: flat, softly rounded, no gradients or shadows.

- **Shape:** gently rounded (8px).
- **Primary:** Signal Violet fill, Bone White medium text, 10px × 20px padding. One per screen.
- **Hover / Focus:** fill darkens to the pressed violet; keyboard focus shows the Violet Glow ring. Disabled drops to 60% opacity.
- **Secondary:** transparent with a Hairline border and Mist 14px text, at least 40px tall; hover fills Overlay Navy and lifts text to Bone White. Used for "Leave group…", "Edit group", "Schedule session" and "Try again".
- **Danger:** transparent with a faint Alert Coral border and coral text, never a fill. Only for actions that cannot be undone ("Close group"), and only inside a confirm box that starts with focus on the safe choice ("Keep it").

### Chip Toggles

Platforms and play-style tags are real checkboxes drawn as 40px-tall chips: Hairline outline and Mist text when off; Violet Glow border, Violet Shadow fill and a check mark when on.

### Cards / Containers

- **Corner Style:** medium (12px).
- **Background:** Raised Navy with a Hairline border; the whole group card is a link and turns Overlay Navy on hover.
- **Shadow Strategy:** none (see Elevation & Depth).
- **Internal Padding:** 16px, with a 16px gap between the game tile and the text.

### Inputs / Fields

- **Style:** Raised Navy fill, Hairline border, 8px corners, 8px × 12px padding, Bone White text.
- **Label:** 14px medium text above the field, 6px gap.
- **Focus:** the global Violet Glow ring.
- **Error:** a 14px Alert Coral message under the field. Page-level errors sit in a Raised Navy box with a faint coral border and a "Try again" secondary button.

### Navigation

- **Style:** text links in DM Sans, Mist by default, Bone White on hover, Violet Glow when active. Each link has 8px padding so it is about 40px tall on a phone.
- **Wordmark:** "FA**Z**E" in Space Grotesk bold, with the Z in Violet Glow.

### Game Tile

A fixed square (40px in lists, 48px in the profile modal, 56px on group cards, 80px on a group page) with 8px corners, a Hairline border and an Overlay Navy background behind the art, so nothing shifts while images load. The art is the game's RAWG cover when the enrichment found one, otherwise Steam's tall library cover (`library_600x900.jpg`), then Steam's wide store header (`header.jpg`, which older games have when they lack the tall one), all built in the browser from the game's Steam app ID and cropped to the square. Nothing is stored: `game.cover_url` stays reserved for RAWG. If no image loads, the tile falls back to the game's first letter in Mist. The tile is decorative (`aria-hidden`); the game title is always shown as text beside it.

### Match Card and Score Breakdown

A group card plus the score line: "**94 / 100** · Same game, same region, 8 h in common", with the score in Violet Glow and tabular figures. Below it, one 8px bar split into Game (Signal Violet), Region (Region Green) and Free time (Free-Time Amber), with a text legend so colour is never the only way to read it.

### Availability Grid

A week-by-hour grid (Monday to Sunday) inside a Raised Navy scroll box with a sticky day header. Empty cells are Midnight Navy with a Hairline border and turn Overlay Navy on hover; selected hours are Signal Violet with a Violet Glow border. Cells work with click, drag, arrow keys and Space, and each has a spoken label.

### Tabs

An underline tab row on a Hairline bottom border: the active tab is Pale Ink with a 2px Signal Violet underline; the others are Muted Ink. Real `role="tab"` buttons with arrow-key movement. Used for Profile (Matching / Display) and inside the profile modal.

### Profile Card

The one place a player's own colours appear. A 112px banner in the player's banner colour, a 96px avatar that overlaps it by half with a 3px ring in their accent colour and a Raised Navy band between ring and picture, then name, pronouns · region, chips, and stacked sections (About me, Main game, Member since, Connections) under a Hairline rule. Players pick from eight named banner presets and eight named accent presets (each swatch has a spoken name), or type a hex code; the presets are tuned to sit behind white text on navy. Player colours never become UI colours: buttons, links and focus rings stay Signal Violet and Violet Glow.

### Connection Row

A 32px square tile in the service's own brand colour with a two-letter mark and a faint inset white ring (so dark brand colours like Steam's still show on navy), the service name in Faint Ink above the handle. Services with a public page link out with an arrow and "opens in a new tab" for screen readers; the rest get a Copy button. Handles are typed by the player and never verified, so nothing calls them "verified".

### Profile Modal

A native `<dialog>` (focus trap, Escape, focus return), Midnight Navy with a blurred Midnight Navy backdrop, never black. Profile Card on the left (22rem), tabs for Games and Groups in common on the right; stacks into one column on phones. Opened from member names in a group.

## Do's and Don'ts

### Do:

- **Do** keep one filled Signal Violet action per screen; make the rest secondary buttons or links.
- **Do** use Violet Glow (#A996FF) for any violet text, border or ring on navy.
- **Do** lift surfaces by stepping navy lighter (Midnight, Raised, Overlay) instead of adding shadows.
- **Do** pair every colour-coded signal with a text label (the score legend, error text).
- **Do** use tabular figures for scores, counts, hours and dates.
- **Do** keep the 2px Violet Glow focus ring on every interactive element.
- **Do** stay on the 4px spacing scale.

### Don't:

- **Don't** put Signal Violet (#5B3FE0) text or thin lines on navy; it is 2.8:1.
- **Don't** put Dusk or Alert Coral text on Overlay Navy (4.3 and 4.4:1).
- **Don't** rely on a violet fill alone on raised cards (2.4:1); add a light border or a label.
- **Don't** use raw hex values in feature code; use the semantic tokens.
- **Don't** add a light theme, pure black backgrounds or new shadows.
- **Don't** use Space Grotesk for body text, labels or form values.
