# Hosting paused — 2026-11-02

The user requested hosting costs and stopping Superhuman hosting to save costs.
This is an operational hosting checkpoint, not original-product behavior or a
feature-parity verification. Earlier deployment records remain historical.

## Observed account state and actions

Vercel workspace `generalgc`, `team_jLr36BtWNJTPsp5X8UMwQLWN`:

- `rea-superhuman`, `prj_5VT0qF2SrSQWPuTN9Pk84POwAI8n`: project pause API
  succeeded. The signed-in General settings page subsequently stated that the
  project is paused and visitors receive `503 DEPLOYMENT_PAUSED`.
- `rea-superhuman-tracking`, `prj_d1Nq56FLAfhPXNHKOsFLjopSc55c`: project pause
  API succeeded. The signed-in team overview subsequently showed both projects
  as Paused.
- The team Daemons inventory reported one Superhuman daemon and zero active
  daemons. Its project page reported `mail-worker`, Production, Stopped.

Projects, deployments, databases and local mail were preserved. No mail was sent,
drafts changed, resources deleted, subscription changed or deployment created.

## Observed costs

Signed-in Vercel Usage, Current Billing Cycle October 21–November 21, read on
November 2:

| Scope | Displayed infrastructure subtotal |
| --- | ---: |
| `rea-superhuman` only | $10.91 |
| Both Superhuman projects | $10.94 |
| Whole workspace | $13.64 |

The whole-workspace view displayed $20.00 subscription licenses, $13.64 usage,
-$13.64 credits applied, and $20.00 total. These are accrued cycle-to-date
amounts, not a monthly forecast. The shared Pro subscription also serves other
projects, including `newtson-tesla`, and was not downgraded.

Project-filtered usage source:
<https://vercel.com/generalgc/~/usage?projectId=prj_5VT0qF2SrSQWPuTN9Pk84POwAI8n%2Cprj_d1Nq56FLAfhPXNHKOsFLjopSc55c>

The billing-charge connector returned workspace-wide summaries and bounded
samples rather than a complete project allocation. A one-day and a longer
query also returned differing credit allocation and shifted period bounds.
Those responses were not used as the project cost oracle; the explicit
project-filtered signed-in Usage view supplied the amounts above. Usage can lag
by up to an hour, as disclosed by the dashboard. Taxes and final invoice amounts
were not independently established.

## Retained storage and scope limits

Live storage metadata confirms three Turso resources on installation-level
Starter, explicitly `$0/month`, with no quota-exceeded flag:

- `rea-sh-control-prod`, `store_wOvCq1hJnueVsl5u`.
- `rea-sh-mail-prod`, `store_FHcLBHF5Ps9uw31w`.
- `rea-sh-tracking-prod`, `store_kprXMlQBSla5kx6o`.

Private Blob store `rea-superhuman-mail-files`, `store_Xhq1zCGSvpgfCQTp`,
reports size zero and count zero. The signed-in store page independently shows
0 B and no blobs. Its historical average storage and prior operations remain
billable history; no new stored-byte charge is expected while it stays empty.

Pausing production stops production serving and its metered usage according to
[Vercel's project management documentation](https://vercel.com/docs/projects/managing-projects#pausing-a-project).
This does not cancel the shared Pro subscription, remove retained deployment or
container storage, disable Git builds, or establish that every preview URL is
disabled. No claim of zero account-wide cost is made. The old $7.25/month Render
proposal was unapproved and was not an observed deployed service.

[Vercel Pro pricing](https://vercel.com/docs/plans/pro-plan) documents the
$20/month platform fee and included $20 usage credit.

## Google Cloud follow-up

The user subsequently requested inclusion of Google Cloud costs. Repository
records identify project `re-superhuman-20261027` for Google OAuth, Gmail and
Calendar APIs and historically state that no billing/free-trial payment setup
was submitted. That historical statement does not establish current costs or
exclude later hosting resources.

On November 2, both `gcloud projects list` and the explicit read-only
`gcloud billing projects describe re-superhuman-20261027` failed because the
configured `theo@generalgc.com` account requires reauthentication. The signed-in
browser route for that same account also requires password verification before
Google Cloud billing can be viewed. No credentials were retrieved or changed.
Current Google Cloud spend, linked billing account and hosted-resource inventory
therefore remain unknown. No Google Cloud hosting resource has been stopped by
this workflow. The sign-in page was left open for the user to complete.

### After CLI reauthentication

The user completed `gcloud auth login --brief`; it exited successfully and
read-only calls now authenticate as `theo@generalgc.com`. That account's project
inventory lists `black-monitor-499721-a8`, `findmycontractor`,
`gen-lang-client-0856537057`, `generalgc-outbound` and
`sunlit-vortex-497520-k6`. The recorded Superhuman project is absent, and its
explicit billing lookup returns permission denied or project not found. The
local OAuth client metadata independently confirms the recorded project ID;
credential values were not printed.

The visible billing account lists only `findmycontractor` and
`black-monitor-499721-a8` as billing-enabled projects. Enabled-service metadata
for the five accessible projects does not include Cloud Run or Compute Engine.
This does not prove absence of every billable resource or establish ownership
of a newer Superhuman deployment. No unrelated project or billing account was
changed. Google Cloud costs and shutdown remain blocked on identifying and
accessing the correct Superhuman project/account; the user was asked for that
information.

### Second account checked

The user next completed `gcloud auth login theo@newtson.com --brief`.
Explicit-account reads succeed, but the recorded Superhuman project again
returns permission denied or project not found. This account lists only
`newtson-crm` and `clear-coyote-513023-s2`; both explicit billing-info reads
report `billingEnabled: false` with an empty billing account name. Its billing
account list is empty. Neither visible project has Cloud Run or Compute Engine
in its enabled-service inventory. No Google Cloud resources were changed.

Both checked work accounts therefore fail to establish access to the recorded
Superhuman project. Its current billed amount remains unknown, rather than
zero. Correct project/account identification is still required before a scoped
shutdown; unrelated projects and shared billing remain untouched.
