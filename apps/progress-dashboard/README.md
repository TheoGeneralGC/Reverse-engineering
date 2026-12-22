# Reconstruction progress dashboard

A local shadcn/ui dashboard for every reconstruction project in this monorepo.
It discovers `apps/*/research/parity.csv`, starting with Superhuman, and refreshes
project records every 15 seconds while the page is visible.

## Run

From the repository root:

```sh
npm run build:dashboard
npm run start:dashboard
```

Open http://127.0.0.1:4310. For editing with hot reload, use `npm run dev:dashboard`.
Production and development share port 4310; run only one at a time.
`DASHBOARD_PORT` overrides the production port. The server binds only to 127.0.0.1.
`npm run test:dashboard` runs the isolated data/API checks.

With the dashboard running, `npm run test:browser --workspace @re/progress-dashboard`
executes bounded desktop/mobile REA scenarios in isolated Chrome windows. The
runner stops after a failed scenario and retains its evidence privately. See
[the validation record](VERIFICATION.md) for the completed checks and their limits.

## What you can explore

- **All projects:** automatically discovered inventories and project summaries.
- **Overview:** verified-family counts, actual recorded phases, latest browser
  results, evidence IDs, discovery gaps and documented API/frontend test counts.
- **Feature inventory:** search names/IDs/remaining work, filter status and sort.
  Open a feature for its gaps, proposed acceptance scenarios, original references
  and replica references. Feature/document/run URLs support bookmarks and Back.
- **Evidence & checks:** passing and failed browser runs, per-workflow assertions,
  incomplete captures, coverage limits, a public Markdown research reader and
  proposed acceptance definitions.
- **Activity:** recorded runs, research file modification times and feature status
  snapshots from the dashboard's first observation onward.
- Light/dark themes, keyboard-accessible shadcn/Radix drawers and controls, `/` to
  search features, mobile navigation and reduced-motion support.

## Progress semantics

The dashboard reads the inventory; it does not mark features complete. It preserves
`candidate`, `observed`, `specified`, `in progress`, `implemented`, `verified` and
`blocked`, and flags unrecognized statuses. `candidate` is displayed as Discovery.
Verified claims missing original/replica/acceptance references are flagged for
review rather than counted as verified. An in-progress family gets no invented
completion percentage, effort estimate, projected completion date or fake trend.

Linked research/source paths are **references**, not proof that all the family's
behavior matches. Proposed acceptance rows always remain individually unverified:
the current acceptance Markdown does not encode scenario result states. Browser
workflow passes are not automatically mapped to those proposed requirements.
Even a fully verified inventory is not a deployment-readiness certification.

The latest browser run means the latest readable `report.json` by its recorded
`checked_at`. Failed runs remain visible. Unreadable/unfinished reports create a
source warning. Source stability means stability **during that run**, not that
the report necessarily describes the latest edited code. API/frontend test counts
are labelled documented counts, parsed from `research/status.md`; no test process
is launched by the dashboard. Historical filesystem mtimes identify file updates,
not verified completion times or actual work sessions.

## Add a project

Create a normal application with a README and this public CSV:

```csv
id,family,status,original_evidence,acceptance_scenario,replica_evidence,gaps
APP-001,Inbox,in progress,research/observations.md,research/acceptance.md,research/checks.md,Full original comparison remains open
```

Use unique `PREFIX-number` IDs. Semicolon-separated evidence references can point
to public Markdown or source files; source files are listed by path but not served.
Add proposed acceptance table rows like:

```md
| A01 / APP-001 P | Given / action | Expected result |
```

`P` indicates provider access, `T` approved test participants and `E` original
entitlements. Shorthand like `APP-001,002` links both families. Projects without
private browser reports still have useful inventory/research/acceptance views.
The dashboard itself has no parity inventory and is not counted as a target.

## Data boundaries

The dashboard reads public README/research Markdown and the parity inventory. It
also reads bounded `evidence/private/replica-e2e/<timestamp>/report.json` files,
returning only an explicit allowlist of outcome/count/evidence metadata. It never
serves arbitrary private reports, screenshots, bodies, URLs, traces or error text.
It does not read `.env`, OAuth data, mail databases, browser profiles or the main
app's live API. Markdown HTML is not executed, embedded images are not loaded,
and only public research records can be opened by internal links. Symlink/path
escapes, foreign API origins/hosts and non-GET API requests are rejected.

The only persisted dashboard state is aggregate inventory snapshots under ignored
`.local/progress-dashboard/history.json` (0600, parent directory 0700), plus local
browser theme preferences. Snapshot writes are atomic and deduplicate unchanged
records. No historical percentages are fabricated. Keep this local dashboard off
the public Internet; hosted access and authentication are outside this task.

## UI provenance

The UI uses MIT-licensed shadcn/ui components copied from the official
`new-york-v4` registry, with Radix primitives and Tailwind CSS 4. The source is in
`src/components/ui/`; `components.json` records its configuration. Local changes
replace broad transition declarations and provide application theme tokens.
`scripts/install-ui.mjs` documents registry acquisition; it is not run at startup
or during builds. Dependencies are pinned. Inter is bundled locally through
Fontsource; no reference Superhuman fonts/assets are redistributed.

Tests use temporary synthetic fixtures, never the real application database.
