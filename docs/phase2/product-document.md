---
title: 'FAZE: Final Database Product Document'
subtitle: 'CS 514 Database Theory and Implementation, Fall 2026, Phase 2'
author: 'Bryan Djenabia, Alvin Hoang, nickayvy'
date: 'December 2026'
---

# 1. Overview

**FAZE helps a gamer find a group of real people to play with.** A person saves
the games they play, their platform, their region and their weekly free time.
FAZE then ranks the open groups for that person with one SQL query, and lets
them join a group, chat with its members, schedule a session and rate their
teammates afterwards.

**The problem.** Finding people to play with is still guesswork: Reddit
threads, a huge "looking for group" channel on Discord, or a game's random
matchmaking. None of these look at the three things that decide whether a
group sticks together: playing the same game, being in the same region, and
being free at the same times. Those are facts about people, games and
schedules, which is exactly what a relational database answers well.

**The company.** For this course we present FAZE as a small software company,
FAZE Labs. Its mission is to help every player find a group they actually stick
with.

| Person         | Role                                                                 |
| -------------- | -------------------------------------------------------------------- |
| Bryan Djenabia | Project lead, database design, the match query, experiments          |
| Alvin Hoang    | Profiles and time zones, messaging, sessions and ratings, statistics |
| nickayvy       | Groups API, the website and its look, demo data, tests, hosting      |

**Input and output.** The input is a person's profile (games, region,
platform, weekly availability). The output is a ranked list of groups, each with
a score out of 100 and the reasons for it, plus the group pages, chat, sessions
and ratings.

**How we measure success.** (1) The ranking is exactly what the scoring rule
says, checked by automated tests. (2) Joining stays correct when many people
press Join at once. (3) The main queries stay fast as the data grows to 100,000
users, measured with `EXPLAIN ANALYZE`. (4) Our design beats the simpler designs
we did not choose.

## 1.1 What is new since Phase 1

- **Features:** play sessions and ratings, owner editing and closing of groups,
  a database statistics page, a visual weekly availability grid, a score
  breakdown on every match, and a new look.
- **Evidence:** three baselines, a scaling experiment from 1,000 to 100,000
  users, a concurrency experiment with up to 200 simultaneous joins, a
  literature review and an error analysis.
- **Performance:** the scaling experiment exposed a slow match query; the fix
  made it 4.5 times faster (section 8.2).
- **Quality:** 118 automated tests (103 server, 15 client), a security check,
  and two concurrency bugs found in review and fixed.

# 2. Database design

## 2.1 The schema at a glance

| Item                | Count                                                |
| ------------------- | ---------------------------------------------------- |
| Application tables  | 29                                                   |
| Foreign keys        | 41, each with a deliberately chosen `ON DELETE` rule |
| `CHECK` constraints | 21                                                   |
| Views               | 6                                                    |
| Stored procedures   | 6                                                    |
| Triggers            | 7                                                    |
| Migrations          | 12, numbered, each with a tested rollback            |

The database is MySQL 8 (InnoDB, `utf8mb4`). All SQL is written by hand with
bound parameters; there is no ORM. The Phase 2 features needed no new tables:
sessions, ratings and their rules were already in the schema.

## 2.2 ER diagram

The diagram is split into three pictures so the text stays readable. The first
shows people: users, profiles, weekly availability, platforms and play styles.

![ER diagram, part 1: people, profiles and availability](../img/er-profiles.png){.er}

The second shows games: the games people own, and each game's genres and
platforms.

![ER diagram, part 2: games, genres and platforms](../img/er-games.png){.er}

The third shows groups: the group itself, its members, messages, sessions and
ratings.

![ER diagram, part 3: groups, members, messages and sessions](../img/er-groups.png){.er}

## 2.3 Normalisation

We started from one "everything in a spreadsheet" table and took it step by
step to 1NF (no lists inside a cell), 2NF (no column depends on only part of a
key) and 3NF (no column depends on another non-key column). The full walk-through
is in `docs/normalization.md`. Every table is in BCNF except one deliberate
exception, and section 7 measures what normalisation buys us.

**The one deliberate denormalisation.** `lfg_group.member_count` repeats a
number the database could count. The browse and match queries read it for every
group, so counting each time would be slow (section 7.3 measures how slow). Only
triggers may change it, and the view `v_member_count_reconciliation` shows any
difference between the stored count and the real count. That difference was 0
on the 100,000-user data set and after every concurrency run.

## 2.4 Storing availability

Weekly free time is stored as UTC minutes since midnight (for example Monday
18:00 to 20:00 UTC is day 1, minutes 1080 to 1200). People enter times in their
own time zone and the server converts them to UTC before saving, splitting a
slot that runs past midnight into two days. "Do two people overlap?" is then
plain integer arithmetic in SQL. Section 9.1 explains the one weakness of this
choice.

# 3. Implementation

## 3.1 Architecture

| Layer        | Technology                   | Notes                                                    |
| ------------ | ---------------------------- | -------------------------------------------------------- |
| Database     | MySQL 8                      | Schema changes only through migration files              |
| Server       | Node 20, Express, TypeScript | Routes, services, repositories; SQL only in repositories |
| Website      | React, Vite, Tailwind        | Profile, groups, matches, group page, chat, stats        |
| Shared types | zod schemas                  | The server and website check the same shapes             |
| Checks       | GitHub Actions               | Lint, type check, build, and tests on a real MySQL       |
| Hosting      | Vercel, Render, Aiven        | Website, API and MySQL; see `docs/hosting.md`            |

The API has 38 routes, all listed in `docs/api.md`.

## 3.2 Real data

The game catalog comes from a public Steam dataset. It is loaded into a staging
table first, then cleaned, and every rejected row is logged with a reason.

| Step                | Rows                                                            |
| ------------------- | --------------------------------------------------------------- |
| Staged              | 140,082 apps                                                    |
| **Loaded as games** | **118,001**                                                     |
| Rejected and logged | 22,081 (17,891 demos, 2,282 duplicates, 1,908 non-Latin titles) |
| Flagged multiplayer | 22,821                                                          |
| Genre links         | 326,743 across 63 genres                                        |

## 3.3 Key SQL 1: a trigger keeps the stored count right

```sql
CREATE TRIGGER trg_group_member_ai
AFTER INSERT ON group_member
FOR EACH ROW
BEGIN
  IF NEW.state = 'active' THEN
    UPDATE lfg_group SET member_count = member_count + 1
     WHERE group_id = NEW.group_id;
    UPDATE lfg_group SET status = 'full'
     WHERE group_id = NEW.group_id AND status = 'recruiting'
       AND member_count >= max_members;
  END IF;
END;
```

## 3.4 Key SQL 2: joining a group safely (the transaction)

`sp_join_group` starts a transaction and locks the group's row before it checks
for a free seat, so two people can never both take the last one.

```sql
START TRANSACTION;
SELECT max_members, member_count, visibility
  INTO v_max_members, v_member_count, v_visibility
  FROM lfg_group WHERE group_id = p_group_id
  FOR UPDATE;                         -- the row lock
-- refuse with FULL, ALREADY_MEMBER or a requirement code
INSERT INTO group_member (group_id, user_id, role, state)
VALUES (p_group_id, p_user_id, 'member', 'active')
ON DUPLICATE KEY UPDATE role = 'member', state = 'active', left_at = NULL;
SET p_result = 'JOINED';
COMMIT;
```

Section 8.3 tests this with up to 200 simultaneous joins.

## 3.5 Key SQL 3: the match score

For each open group the score is **50** (same game) **+ 20** (same region)
**+ up to 30** (shared weekly free time). A group has no schedule of its own,
so we use the average number of weekly hours the person shares with each
member; 10 hours or more earns the full 30 points. The Phase 2 version starts
from the person's own slots and builds the full group card only for the top 20
(section 8.2):

```sql
WITH shared AS (
  SELECT STRAIGHT_JOIN gm.group_id,
         SUM(LEAST(mine.end_minute, theirs.end_minute)
             - GREATEST(mine.start_minute, theirs.start_minute)) AS shared_minutes
    FROM v_user_availability_minutes mine
    JOIN v_user_availability_minutes theirs
      ON theirs.day_of_week = mine.day_of_week
     AND theirs.start_minute < mine.end_minute
     AND mine.start_minute < theirs.end_minute
    JOIN group_member gm ON gm.user_id = theirs.user_id AND gm.state = 'active'
   WHERE mine.user_id = :userId
   GROUP BY gm.group_id
)
-- candidate: open groups with a free seat, scored 50 / 20 / up to 30
-- top_scored: the best 20, then joined to the group card view
```

## 3.6 Key SQL 4: sessions and ratings (new in Phase 2)

A member schedules a `play_session`. The group owner marks it played by calling
`sp_record_session_played`, which flips the state and returns who may rate whom.
Ratings go straight into the `rating` table, and two database rules decide:

- the trigger `trg_rating_bi` refuses a rating unless the session was played
  and both people are active members of the group;
- a `CHECK` constraint refuses rating yourself, and the primary key allows one
  rating per pair per session.

The API turns the trigger's error into a clear `409` message. No rating rule
lives in application code.

# 4. Course concepts applied

| Concept                     | Where it appears in FAZE                                                           |
| --------------------------- | ---------------------------------------------------------------------------------- |
| ER modelling                | Three-part ER diagram (section 2.2)                                                |
| Keys and constraints        | Primary keys, 41 foreign keys with `ON DELETE` rules, 21 `CHECK` constraints       |
| Normalisation (1NF to BCNF) | `docs/normalization.md`; one defended exception; measured in section 7.1           |
| Joins and aggregation       | The match query joins availability, members and groups and sums overlap minutes    |
| Views                       | `v_group_card`, `v_member_count_reconciliation`, `v_game_popularity` and others    |
| Stored procedures           | Create, join and leave a group; record a played session                            |
| Triggers                    | Keep `member_count` correct; refuse unfair ratings; audit changes                  |
| Transactions and locking    | `SELECT ... FOR UPDATE` in `sp_join_group`; tested with 200 simultaneous joins     |
| Indexing and query plans    | Composite, availability and `FULLTEXT` indexes; `EXPLAIN ANALYZE` found a 4.5× win |
| ETL and data cleaning       | Steam import with a staging table and a reject log                                 |
| Security                    | argon2id password hashes, bound parameters, members-only and owner-only routes     |

# 5. New features in Phase 2

- **Play sessions and ratings** (section 3.6): schedule, mark played, rate
  teammates 1 to 5, with the rules enforced by a trigger and a constraint.
- **Owner controls:** the owner can edit a group's title, description and
  member limit, or close it. A limit below the live member count is refused,
  even if someone joins at that same moment.
- **Database statistics page:** live counts, the most popular games (from a
  view) and the member-count check, which must read 0.
- **Weekly availability grid:** click or drag to mark the hours you can play,
  in your own time zone; it works with the keyboard too.
- **Score breakdown:** every match shows how its score splits into game,
  region and free time.
- **Polish:** loading, empty and error states on every page, a layout that
  works on a phone, and one navy-and-violet look shared with our slides.

# 6. Literature review

**Skill-based matchmaking.** Most online games match players by skill. The Elo
system [1] gives each player a number that rises after a win and falls after a
loss. TrueSkill [2] extends the idea to teams and keeps an uncertainty value per
player, and TrueSkill 2 [3] adds signals such as quitting. These systems answer
"who is a fair opponent right now?" for one match; they do not build a group
that keeps playing together, and they ignore when people are free.

**What players experience.** Véron, Marin and Monnet [4] studied real
matchmaking traces and found that waiting time and match quality pull against
each other: the stricter the rules, the longer players wait. This supports
FAZE's simple, explainable score, and ranking groups rather than refusing to
show any until a perfect match exists.

**Looking-for-group tools.** Discord servers, Steam groups and LFG forums let
people post and browse, but the facts FAZE uses (game, region, play times) are
free text in a post, so they cannot be queried, compared or ranked.

**The database side.** FAZE is a relational design in the sense of Codd [5],
normalised so each fact is stored once [6]. Weekly free time is stored as
intervals, and the overlap test is the one from Allen's interval algebra [7]:
two intervals overlap when each starts before the other ends.

**How FAZE differs.** It matches on shared free time and region as well as the
game, not on skill, and it computes the score inside the database. It gives up
any notion of skill; a real product would combine FAZE's schedule matching with
a skill rating.

# 7. Baselines

Each baseline is the simpler design we did not choose, measured on a test
database with 100,000 users, 25,000 groups and the full 118,001-game catalog.
Timings are the median of 5 runs. The script is `db/perf/experiments.js`.

## 7.1 One flat table instead of a normalised schema

| Change                     | Rows updated, flat table | Rows updated, normalised |
| -------------------------- | -----------------------: | -----------------------: |
| Rename the most-owned game |                      600 |                        1 |
| Rename a region            |                   37,500 |                        1 |

In the flat table every copy must be found and changed, and a missed copy leaves
two different names for one game. It also cannot store a game nobody owns yet.

## 7.2 Ranking in application code instead of in SQL

| Match ranking           | Time (ms) | Rows sent to Node | Same top 20 |
| ----------------------- | --------: | ----------------: | :---------: |
| In SQL (what FAZE runs) |       214 |                20 |     yes     |
| In app code             |       637 |           387,504 |             |

Both give the same top 20, but the SQL version is three times faster and sends
20 rows instead of 387,504.

## 7.3 Stored member count instead of `COUNT(*)`

| Method                                       | Time (ms) | Answer |
| -------------------------------------------- | --------: | -----: |
| Stored `member_count` (kept by triggers)     |       8.9 | 25,000 |
| `COUNT(*)` of active members for every group |      80.2 |   same |

The deliberate denormalisation is nine times faster for the same answer.

# 8. Experiments

## 8.1 Scaling

The two queries a user waits for, at four sizes, with and without their indexes
(milliseconds, median of 5):

|   Users | Browse, no index | Browse, indexed | Match, no index | Match, indexed |
| ------: | ---------------: | --------------: | --------------: | -------------: |
|   1,000 |             0.58 |            0.43 |            3.93 |           3.60 |
|  10,000 |             1.39 |            0.21 |           26.43 |          21.08 |
|  50,000 |             4.81 |            0.45 |          134.43 |         107.56 |
| 100,000 |            15.15 |            0.60 |          273.23 |         209.27 |

![Match query time as the data grows](../img/scaling-match.svg){.chart}

Browsing with the composite index stays under one millisecond at every size;
without it the time grows with the table. The match query grows roughly in line
with the data, because it scores every open group: about 0.2 seconds at
100,000 users.

## 8.2 A surprising finding, and the fix

The first run measured the Phase 1 match query at **941 ms** at 100,000 users,
slower even than the application-code baseline. `EXPLAIN ANALYZE` showed two
causes:

1. MySQL started from all 62,500 active members and probed each one's schedule
   against the person's three slots: 187,500 lookups. Starting from the
   person's slots lets the availability index find only the overlapping slots
   (380 ms down to 105 ms for that part).
2. The group card view was built for all 25,000 open groups, then 20 were
   looked up in it: about 280 ms.

The fix fixes the join order with `STRAIGHT_JOIN`, scores from the base table,
and joins the card view only to the top 20. The results are identical, and the
time fell from **941 ms to 209 ms**, 4.5 times faster. The lesson: measure the
plan before guessing.

## 8.3 Concurrency

`db/perf/join-load.js` sends 50, 100 and 200 simultaneous join requests from
different users, through the real API, to a group with nine free seats. Each
size ran three times.

| Requests | Joined | Told "full" | Over the limit | Median ms (3 runs) |
| -------: | -----: | ----------: | :------------: | -----------------: |
|       50 |      9 |          41 |       no       |          66 to 158 |
|      100 |      9 |          91 |       no       |         101 to 124 |
|      200 |      9 |         191 |       no       |         179 to 233 |

![Response time for simultaneous joins](../img/concurrency-response-time.png){.chart}

Every run let exactly nine people in, and the stored member count matched the
real membership rows afterwards. The row lock in `sp_join_group` makes
concurrent joins queue behind each other around the capacity check.

# 9. Error analysis: weak spots

## 9.1 Time zones and daylight saving

Availability is converted to UTC when it is saved, using that day's offset.
"Monday 18:00 to 20:00" in New York becomes 23:00 to 01:00 UTC when saved in
January, but 22:00 to 00:00 UTC when saved in July. A slot saved in winter is an
hour off in summer until the person saves again. **Fix:** store local times plus
the time zone, and convert when matching.

## 9.2 Weak matches still count

Any group scoring above 0 is offered. At 100,000 users our test person has
14,225 matching groups but only 17 distinct scores, and 4,788 of them score just
1 out of 100. The top of the list is fine; lower down, the order is decided
mostly by the tie-breaker. **Fix:** a minimum score, and a finer tie-breaker.

## 9.3 Fixed weights

The 50 / 20 / 30 split is a design choice, not learned. A group in your region
where you share ten hours a week (50 points) ties with a group for a game you
own where you share no time at all (50 points). **Fix:** let people weight what
matters, or learn the weights from which groups people join and stay in.

## 9.4 The free hosting sleeps

The hosted API runs on Render's free plan, which stops the server after about
15 minutes without requests; the next request waits while it starts again.
**Fix:** a paid plan, or a scheduled request every 10 minutes.

# 10. Security and testing

- Passwords are hashed with argon2id; the hash is never logged or returned.
- Every SQL value is a bound parameter, and only repository files contain SQL.
  `docs/security.md` records a search of the code for SQL built from strings.
- Protected routes need a signed-in user; group messages and sessions are
  members only, and editing a group or marking a session played is owner only.
  `docs/security.md` checks a "who can do what" table with `curl`.
- **118 automated tests** run on every pull request against a real MySQL
  database (103 server, 15 client): sign-in, profiles, the match query, groups
  (including the eight-people-one-seat race), messages, sessions and ratings,
  group editing, and key database rules (foreign keys, unique keys, `CHECK`
  constraints and the member-count trigger).
- Code review caught two concurrency bugs before the final hand-in: a played
  session could be played again, and a join racing a member-limit change could
  overfill a group. Both are fixed and tested.

# 11. User guide

## 11.1 Run FAZE on your computer

You need Node 20 or newer and either Docker or MySQL 8.

```bash
git clone https://github.com/BryanD17/FAZE.git
cd FAZE
npm install
docker compose up -d      # starts MySQL
cp .env.example .env      # then replace the two "replace-me" secrets
npm run db:migrate        # creates the tables
npm run etl:all           # loads the game list (a few minutes, once)
npm run db:seed           # 40 demo users, 15 groups, 200 messages
npm run dev               # website at http://localhost:5173
```

Every demo login is `<first name>@demo.faze` with the password `DemoPass123`.
The main demo user is `maya@demo.faze`. `docs/deployment.md` has the full guide.
A hosted copy is set up at `https://faze-alpha.vercel.app` (see
`docs/hosting.md`); the free server can take a minute to wake up.

## 11.2 Using FAZE

**Step 1. Register or log in.**

![Home page](../screenshots/home.png)

**Step 2. Fill in your profile.** Choose your region, platform and play styles,
add your favourite games, and paint the hours you are free on the weekly grid,
in your own time zone. Press **Save profile**.

![Profile with the weekly availability grid](../screenshots/profile.png)

**Step 3. See your matches.** The Matches page ranks open groups for you. Each
card shows the score out of 100 and a bar splitting it into game, region and
free time.

![Matches with the score breakdown](../screenshots/matches.png)

**Step 4. Browse groups.** The Groups page lists every group, with filters for
game, platform and region. A full group shows its count and cannot be joined.

![Groups page](../screenshots/groups.png)

**Step 5. Join, chat and play.** Open a group to see its members, press **Join
group**, and use the chat. Schedule a session; after the owner marks it played,
rate your teammates. The owner also sees **Edit group** to change or close it.

![Group page as its owner sees it](../screenshots/group-detail.png)

**Step 6. Database statistics.** The Stats page shows live counts from the
database, the most popular games and the member-count check.

![Database statistics page](../screenshots/stats.png)

# 12. Who did what

**Bryan Djenabia.** Set up the project, the automatic checks and the review
process, and designed the database (29 tables, the migration runner, 6 views, 6
stored procedures, 7 triggers). Loaded the 118,001 games, built sign-in and
wrote the match query. In Phase 2: planned and split the work, reviewed and
merged the team's pull requests and fixed the two concurrency bugs found in
review, ran the baselines and the scaling experiment, made the match query 4.5
times faster, and wrote the literature review, the error analysis, the final
document and the deck.

**Alvin Hoang.** Built the profile API with the time-zone conversion, the lookup
lists and the members-only messages API. In Phase 2: play sessions and ratings
(API, screens and tests), owner editing and closing of groups, the database
statistics page, the concurrency experiment and the demo environment guide.

**nickayvy.** Built the groups API, the whole website including the live chat,
the demo data script and the screenshots. In Phase 2: the weekly availability
grid, the score breakdown, loading and error states and the phone layout, the
FAZE look, the key database tests, the security check, the data write-up, and
the hosted copy on Vercel, Render and Aiven.

# 13. Limitations and lessons learned

**Limitations.** Accounts are active as soon as they register; email sending is
not built. Game cover art is not loaded. The weak spots in section 9 are real:
daylight saving, weak matches, fixed weights and the sleeping free server.

**Lessons learned.**

1. **Measure before optimising.** We expected the Phase 1 indexes to keep the
   match query fast. The scaling experiment showed otherwise, and one query plan
   pointed straight at a 4.5× fix.
2. **Let the database enforce the rules.** The row lock, the triggers and the
   constraints kept the data correct under 200 simultaneous joins, and the
   rating rules needed no application code.
3. **Keep the scope small.** One user flow, built well, tested, and measured,
   was worth more than a long list of half-finished features.

# References

1. A. E. Elo. _The Rating of Chessplayers, Past and Present._ Arco, 1978.
2. R. Herbrich, T. Minka and T. Graepel. "TrueSkill: A Bayesian Skill Rating
   System." _Advances in Neural Information Processing Systems 19 (NIPS 2006)_, 2007.
3. T. Minka, R. Cleven and Y. Zaykov. "TrueSkill 2: An improved Bayesian skill
   rating system." Microsoft Research Technical Report MSR-TR-2018-8, 2018.
4. M. Véron, O. Marin and S. Monnet. "Matchmaking in multi-player on-line games:
   studying user traces to improve the user experience." _Proceedings of ACM
   NOSSDAV_, 2014.
5. E. F. Codd. "A Relational Model of Data for Large Shared Data Banks."
   _Communications of the ACM_ 13(6), 1970.
6. W. Kent. "A Simple Guide to Five Normal Forms in Relational Database Theory."
   _Communications of the ACM_ 26(2), 1983.
7. J. F. Allen. "Maintaining Knowledge about Temporal Intervals."
   _Communications of the ACM_ 26(11), 1983.
