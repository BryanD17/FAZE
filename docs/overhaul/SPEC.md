# FAZE website overhaul: product spec

Owner: nickayvy (PM). Branch: `overhaul`. One pull request to `main` at the end.

## 1. Goal

Give FAZE a new look that reads like a modern gaming data product. The
reference is [blitz.gg](https://blitz.gg): dark charcoal, dense, scannable,
numbers first. We borrow the _principles_, not the brand. FAZE keeps its own
name, wordmark and violet accent, and no Blitz asset, logo or copy is used.

The overhaul is **client only**. The API, the database, `shared/`,
`vercel.json` and `render.yaml` do not change. Every screen must keep calling
exactly the endpoints it calls today, with the same methods and bodies.

## 2. What we take from the reference

| Blitz pattern                                          | How FAZE uses it                                                         |
| ------------------------------------------------------ | ------------------------------------------------------------------------ |
| Near-black charcoal surfaces, 1px hairline borders     | New neutral palette; depth comes from surface steps, not shadows         |
| One hot accent reserved for the primary action         | Violet stays the only accent; one primary button per view                |
| Persistent top bar with tabs and an underline          | App shell: sticky top bar, icon + label tabs, active underline           |
| Page header: breadcrumb, icon, title, one-line summary | `PageHeader` on every app page                                           |
| Tier list (S / A / B ...) with tinted colour rows      | **Match tiers**: every match score gets an S/A/B/C/D badge and tint      |
| Big number + small label stat blocks                   | `StatTile` on Matches, Stats, Group detail and the home page             |
| Segmented controls and pill filters                    | Filter bar on Groups; toggle chips for platforms and play style          |
| Tall game art cards                                    | `GameTile`: cover image when the API has one, generated gradient tile if |
|                                                        | not (the catalog has no covers today)                                    |
| Dense rows, tabular numbers, muted secondary text      | Inter everywhere, `tabular-nums` on every number                         |

## 3. UX rules (apply on every screen)

1. **Hierarchy.** One `h1` per page, one primary action per view. Secondary
   actions are quiet (ghost or outline).
2. **States.** Every data view has four states that look the same everywhere:
   loading (skeleton, not text), empty (icon, one sentence, one action), error
   (message + "Try again"), and content.
3. **Feedback.** Every button that calls the API shows a busy state and is
   disabled while it runs. Success is confirmed in place. Errors appear next
   to the thing that failed.
4. **Destructive actions confirm first.** "Close group" and "Leave group" open
   a confirm dialog that names the consequence.
5. **Accessibility (WCAG 2.1 AA).** Text contrast at least 4.5 : 1 (3 : 1 for
   large text and UI shapes). Visible focus ring on everything interactive.
   Colour is never the only signal (tiers have letters, bars have labels).
   Dialogs trap focus, close on Escape and return focus. Honour
   `prefers-reduced-motion`. Keep the availability grid's keyboard model.
6. **Touch.** Targets at least 40 px tall. Nothing scrolls sideways at 360 px
   except the availability grid inside its own box.
7. **Responsive.** Phone 360–639: one column, bottom tab bar for the app
   pages. Tablet 640–1023: one column, wider cards. Desktop 1024+: content
   max width 1152 px, two-column layouts with a right rail where specified.
8. **Motion.** 120–180 ms ease-out on hover, press and dialog entry. No
   looping animation except skeleton shimmer.
9. **Copy.** Plain sentences. Keep the existing wording of error and empty
   messages unless a screen spec below changes it.

## 4. Design system

### 4.1 Tokens (Tailwind semantic names; no raw hex in feature files)

| Token               | Value     | Use                                        |
| ------------------- | --------- | ------------------------------------------ |
| `surface`           | `#0D0F14` | Page background                            |
| `surface-sunken`    | `#08090D` | Top bar, wells, inputs, chat log           |
| `surface-raised`    | `#161920` | Cards, menus, dialogs                      |
| `surface-overlay`   | `#1F232C` | Hover and pressed on raised                |
| `subtle`            | `#262B36` | Hairline borders and dividers              |
| `strong`            | `#3A4150` | Input borders, emphasised dividers         |
| `content-primary`   | `#ECEDF1` | Main text                                  |
| `content-muted`     | `#A3A8B3` | Secondary text                             |
| `content-faint`     | `#868C98` | Hints, timestamps (still at least 4.5 : 1) |
| `accent` (fill)     | `#6D4AFF` | Primary button, selected fills             |
| `accent-hover`      | `#7C5CFF` | Hover on fills                             |
| `accent` (text)     | `#A794FF` | Links, active tab, thin lines              |
| `accent-soft`       | 15% fill  | Selected chip and active nav background    |
| `success`           | `#3DD68C` |                                            |
| `warn`              | `#F5B93F` |                                            |
| `danger`            | `#FF6B6B` |                                            |
| `tier-s` … `tier-d` | see below | Match tiers, each with a 15% tint for rows |

Tiers: S `#F5B93F` (gold), A `#3FD0C9` (teal), B `#5B9DFF` (blue),
C `#9AA1AD` (slate), D `#C98A93` (dusty rose).

Score parts keep three distinct colours with labels: Game = violet
(`#8B74FF`), Region = teal, Free time = gold.

The foundation engineer may adjust a value by a few points to pass contrast,
and records the measured ratios in the `tailwind.config.js` header comment.

Radius: 6 (controls), 8 (cards), 12 (dialogs, hero cards). Type: Inter
400/500/600/700 for everything; Space Grotesk 700 only for the FAZE wordmark.
Scale: 12 / 13 / 14 (base for dense UI) / 16 / 20 / 24 / 32 / 44.

### 4.2 Match tiers (new, client only)

`client/src/lib/tier.ts` maps a 0–100 score to a tier, with a unit test:
S 90–100, A 70–89, B 50–69, C 25–49, D 0–24.

### 4.3 Components (`client/src/components/ui/`)

`Button` (primary / secondary / ghost / danger, sizes sm / md, `busy`),
`LinkButton`, `Card`, `Badge`, `Chip` (toggle, `aria-pressed`), `Input`,
`Select`, `Textarea`, `Field` (label, hint, error), `Skeleton`, `EmptyState`,
`ErrorNotice`, `Dialog` + `ConfirmDialog`, `Icon` (inline SVG set, no new
dependency), `Avatar` (initials, deterministic colour), `GameTile`,
`TierBadge`, `ScoreRing`, `ScoreBreakdown`, `SlotMeter` (members / max),
`StatTile`, `PageHeader`, `Tabs` (`keepMounted` keeps every panel mounted
and hides the others, so an unsaved form survives a tab switch).

`GameTile` art falls back in order: `coverUrl`, Steam's library cover, Steam's
store header (both built in the browser from `steamAppId`, never stored), then
the generated letter tile. `Avatar` also takes an image `src` (initials when
it is missing or broken) and a `ringColor` for the profile card.

Profile display (`client/src/components/profile/`): `ProfileCard` (banner,
avatar with accent ring, name, pronouns, region, chips, about, main game,
member since, connections) is the live preview and the left of
`ProfileModal`. A connection row links out when the service has public
pages, otherwise it has a Copy button. Handles are shown as typed and the
card says they are not verified. `ProfileModal` is a `Dialog` with the card
and `Tabs` for "Games" and "Groups in common". Service colours are brand
data on the service tile only; player colours never become UI colours.

App shell: `TopBar` (wordmark, tabs, user menu: a disclosure, not an ARIA
menu, with Your profile, Edit how others see you, Database stats and Log out;
log out returns to `/`), `MobileTabBar`
(signed-in phones), `Footer`, styled 404.

## 5. Screens

**Home (`/`).** Hero with a soft violet radial wash: eyebrow, headline,
summary, primary + secondary call to action (same targets as today, by auth
state), a stat strip (118,001 Steam games · score out of 100 · 3 signals), and
a sample match card that uses the real `TierBadge`, `ScoreRing` and
`ScoreBreakdown`. Then "How it works" (3 steps), a "How the score works"
explainer (50 / 20 / 30 with the three colours), the tier legend, and a
closing call to action.

**Log in / Register.** Centred card on the washed background, wordmark above,
the same fields, schemas, error mapping, notices and redirects as today.
Password field gets a show/hide toggle. Register keeps the password hint.

**Matches (`/matches`).** `PageHeader`; stat tiles (matches found, best score,
S and A tier count); a ranked list where each row has rank number, `GameTile`,
game, title, region, `SlotMeter`, `TierBadge`, `ScoreRing`, the reason text
and `ScoreBreakdown`. Rows carry the tier tint on the left edge. Right rail
on desktop: "How the score works" and a link to the profile. Empty state
links to the profile.

**Groups (`/groups`).** `PageHeader` with the "Create group" primary action;
sticky filter bar (Game, Platform, Region, plus "Clear filters" when any is
set, still stored in the URL query exactly as today); responsive card grid
(1 / 2 columns); each card shows `GameTile`, game, title, region, platforms,
owner, `SlotMeter` and an "Open" / "Full" badge. Pagination as today. Create
group opens in a `Dialog` with the same fields, validation and submit.

**Group detail (`/groups/:id`).** Header band: breadcrumb, `GameTile`, title,
game, chips (region, language, platforms), `SlotMeter`, and the actions
(Join / Leave / Edit) on the right. Desktop two columns: main = Chat then
Sessions (members only; non-members see a "Join to chat and schedule" card);
rail = About (description, owner, created) and Members (avatar, name, role
badge, joined date). Edit opens a `Dialog`. Close group and Leave confirm.
Chat: bubbles grouped by sender, own messages aligned right, auto-scroll to
newest when already at the bottom, same 5 s poll. Sessions: schedule form,
state badges, "Mark played" for the owner, 1–5 star rating control (still
posts the same `score`).

**Profile (`/profile`).** Two columns on desktop. Main: cards for Identity
(display name, region), Platforms (chips), Play style (chips, max 5, with a
counter), Weekly availability (timezone + grid, restyled, same behaviour and
keyboard model). Sticky save bar with a "Saved" confirmation. Rail: Profile
strength meter (region, a game, a platform, free time: computed on the
client, each linked to its section) and Favourite games (list with tiles,
remove, search to add; saved right away as today). A second tab, Display
(`/profile?tab=display`), edits how others see the player: avatar address,
banner and accent colours (named swatches plus hex), pronouns, about me with
a counter, main game, mic, and connections, with its own sticky save bar and
a live `ProfileCard` preview. Display fields never change match scores.

Signed-in visitors to `/` go to `/matches`; Log in also lands on Matches.
Member rows on a group page open that player's `ProfileModal`. Opening a
group from Matches keeps its score, reason and breakdown above the page;
joining shows a focused "You're in." status.

**Stats (`/stats`).** `PageHeader`; five `StatTile`s; data-health card for
member count drift (green "In sync" or amber "Needs attention" with the
number); Popular games as a ranked table with inline bars for active groups
and searching users.

## 6. Out of scope

Server, schema, new endpoints, password reset screens, light theme, i18n.

## 7. Engineering rules

- No new runtime dependency without PM sign-off.
- Do not edit `client/src/lib/api.ts`, `auth.tsx`, `useApi.ts`,
  `availabilityGrid.ts`, `score.ts` or anything outside `client/` (docs are
  the PM's).
- `npm run lint`, `npm run format:check`, `npm run typecheck`,
  `npm run build` and `npm test --workspace=@faze/client` must pass.
- Keep accessible names stable where they exist (`aria-label`s, button text).
- Engineers do not commit. Work goes up to the PM, who reviews, tests every
  flow in a browser and commits.

## 8. Acceptance (PM sign-off)

1. All five gates above are green and CI is green on the PR.
2. Every flow passes in a real browser at 1440 px and 390 px against the
   local stack: register → profile setup → matches → open group → join →
   chat → schedule session → mark played → rate → leave; create / edit /
   close group; filters and pagination; log out and session restore on
   reload; 404; error and empty states.
3. No horizontal scroll at 360 px. No console errors.
4. The network calls of each flow match the pre-overhaul client.
5. The Vercel preview of `overhaul` works against the live Render API (log in
   as the demo user, matches load, health is `db: up`).
