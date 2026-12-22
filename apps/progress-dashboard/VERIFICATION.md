# Dashboard validation — 2026-10-27 America/Los_Angeles

This record covers the new dashboard. It does not change any Superhuman feature
status, establish original-product parity or retest the mail application.

## Data/API and build

- `npm run test:dashboard`: 14/14 isolated checks passed.
- `npm run build:dashboard`: strict TypeScript checking and production build passed.
- Data checks cover quoted/multiline CSV, shorthand acceptance IDs, incomplete
  verification claims, duplicate IDs, unknown statuses, exact evidence IDs,
  allowlisted private-report projection, automatic project discovery, documented
  counts, private/traversal/symlink rejection, incomplete reports, isolation of a
  malformed project, snapshot deduplication/transitions and GET/origin/host guards.
- Tests use temporary synthetic projects. No mailbox database, provider credentials
  or original application session was opened by this dashboard work.

## Browser paths

The repository's pinned REA 6.8.0 CLI launched owned Chrome instances against only
http://127.0.0.1:4310. Locale en-US, timezone America/Los_Angeles, light initial
theme, reduced motion, service workers blocked, device scale 1.

| Path | Viewport | Result | Evidence |
| --- | --- | --- | --- |
| Desktop | 1440 × 1000 | 38/38 captured steps; no page errors | `ev_f0d484390983ec23f8520f44babb087638b62d9aa2794ff5b99c026dbff4f7c1` |
| Mobile | 390 × 844 | 15/15 captured steps; no page errors | `ev_ea6395de0f2273bb1d84db8cab37a13f657851b7f86354eda77b50c767946f9c` |

Desktop checks cover inventory display, search, feature drawers, acceptance
disclosure, original/replica references, public Markdown loading, Back, close/focus
restoration, discovery filtering, browser-run details, incomplete reply-all capture
limits, activity/snapshots, all-project navigation and both themes. Mobile checks
cover navigation opening/closing, search, a full-width feature drawer, restored
focus and return to the overview.

Both results report complete capture coverage within their declared scope and
`terminated-owned-process` cleanup. A digest across the dashboard source,
configuration, scripts and documentation was unchanged during each run:
`4879ba747c3c9d0eac4c71d07c0106a0f989a9d53fe5fae81d4410abc010cd3b`.
The browser entry point and this validation record were documented afterward;
runtime implementation was unchanged. Raw evidence and screenshots remain ignored
under `evidence/private/20261028T060433Z/`.

Two earlier runner failures remain retained: a rejected selector schema (no browser
steps ran), then an ambiguous run-list selector. Those runner selectors were
corrected before the successful complete desktop/mobile run.

The in-app browser also confirmed zero console errors, no page-width overflow at
1280 × 720, working feature/evidence drill-downs and the persisted first snapshot.
Screenshots of both tested viewports were visually reviewed.

## Limits

This is a local dashboard, not a public hosted service. Automated checks do not
constitute a full screen-reader/contrast audit or exhaustive browser compatibility
testing. Historical file mtimes are not work-session timestamps. Existing private
browser reports can be incomplete and are labelled accordingly. Data can change
as the reconstruction continues; new projects still need a valid inventory and
sanitized research records. The dashboard does not infer an overall completion
percentage, estimate remaining effort, run provider tests or certify deployment.
