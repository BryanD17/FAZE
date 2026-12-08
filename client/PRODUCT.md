# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Gamers who want other real people to play with regularly. They know which games
they play, which platform and region they are on, and roughly when they are free
each week, and they are tired of finding teammates through Reddit threads, large
Discord "looking for group" channels or random in-game matchmaking.

Design decisions serve these players first. Every screen must also stay easy to
demo: FAZE is presented to CS 514 (Database Theory and Implementation, Fall 2026)
graders, who watch the main flow and need to see the database doing the work.

## Product Purpose

FAZE helps a gamer find a group that will actually stick together. The player
describes their games, platform, region, play style and weekly availability;
FAZE ranks the open groups for them and lets them join one and talk to its
members.

Success: a player goes from sign-up to a group that shares their game, region and
free time, and can see why that group was recommended.

## Positioning

The match score is one SQL query, not application code. It scores each open group
out of 100: same game 50, same region 20, shared free time up to 30 (10 or more
overlapping hours a week earns the full 30). Availability is compared against the
schedules of the group's actual members, stored as UTC minutes, so "overlapping
free time" is computed, not guessed. Only open groups with a free seat that the
player is not already in are offered. Details: `docs/matchmaking.md`.

## Operating Context

The one user flow:

1. Register and log in.
2. Fill in a profile: display name, region, platform, favourite games, play-style
   tags, time zone and weekly availability (an hour grid).
3. See the ranked match list with a score breakdown, and browse all groups.
4. Open a group: join or leave, see members, schedule sessions, and chat.

Live demo: website on Vercel, API on Render, MySQL on Aiven (`docs/hosting.md`).
Demo walkthrough: `docs/demo.md`.

## Capabilities and Constraints

- Built: accounts, profiles with time zones, game search over 118,001 Steam games,
  groups (create, list, view, join, leave, edit), ranked matches with score
  breakdown, group chat (polling, not live sockets), sessions and ratings, and a
  read-only database stats page.
- Stack: React, Vite, TypeScript and Tailwind in `client/`; Express API and
  hand-written SQL (no ORM) in `server/`; shared request types in `shared/`.
- Scope is fixed by `docs/SCOPE.md`: if a feature does not help show the database
  design, the SQL or the main user flow, it is not built. No admin console, no
  moderation, no new API routes without the project lead's OK.
- FAZE ends with the class (Phase 2, presented 1 Dec, due 7 Dec 2026). Integration
  with Nevu (usenevu.com) appears only as a "what's next" idea in the deck and is
  not planned work.
- Game cover art is empty in the dataset; the UI uses a placeholder.

## Brand Commitments

- Name: FAZE, tagline "find your group". The name nods to FaZe, which started as a
  gaming group; FAZE has no affiliation with it.
- Team: Bryan Djenabia (lead), Alvin Hoang, nickayvy.

## Evidence on Hand

- Screenshots of every screen: `docs/screenshots/`.
- Seeded demo data: 40 users, 15 groups (one full), 200 messages (`npm run db:seed`).
- Performance evidence with `EXPLAIN ANALYZE` before and after indexes:
  `docs/performance.md`.
- Concurrency proof: 8 people race for one seat in a group, exactly 1 wins.
- There are no real users, testimonials, usage numbers or press. Do not invent
  any.

## Product Principles

1. Show the why: a match is only useful if the player can see which parts of the
   score it earned.
2. Real data over decoration: real games, real schedules, real members.
3. Small and solid: finish the one user flow well before adding anything.
4. Every screen demos cleanly with the seeded data.

## Accessibility & Inclusion

WCAG 2.2 AA is the floor: AA contrast, full keyboard use (including the
availability grid, which supports arrow keys and Space), visible focus and
screen-reader labels on every control.
