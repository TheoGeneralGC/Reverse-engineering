# Hosting audit — 2026-11-04

The user requested checking current Google Cloud spending and shutting down
Superhuman hosting so it no longer incurs charges. This is an operational
checkpoint, not original-product behavior or feature-parity evidence.

## Current observations

- Both existing Google Cloud CLI accounts require reauthentication. Explicit
  project-list calls and billing-info reads for `re-superhuman-20261027` failed
  before returning project or billing state. This is not evidence of zero cost.
- The existing Google Cloud browser session also requires password verification.
  Its verification page was opened in Safari for the user. No credentials were
  read or submitted, and no Google Cloud resources or billing settings changed.
- Vercel project reads identify the same two Superhuman projects in workspace
  `generalgc` as the November 2 checkpoint. Independent production HTTP checks
  at approximately 18:21 UTC returned `503` with
  `x-vercel-error: DEPLOYMENT_PAUSED` for both
  `rea-superhuman-generalgc.vercel.app` and
  `rea-superhuman-tracking.vercel.app`.
- Current storage metadata for `rea-sh-control-prod`, `rea-sh-mail-prod`, and
  `rea-sh-tracking-prod` reports the installation-level Starter plan at
  `$0/month`, with no quota-exceeded flag. The private Blob store
  `rea-superhuman-mail-files` reports zero bytes and zero objects.

## Limits and remaining action

Current Google Cloud billing, spend and resource inventory remain unknown until
the owning account can access the recorded project. The November 2 audit also
found that neither checked work account could access this project after login;
reauthentication alone may therefore be insufficient. The user was asked to
complete verification using the owning account and identify a different account
or project ID if appropriate. Project-specific shutdown remains authorized.

Production pause is verified today; the mail-worker status was last observed
as Stopped on November 2 and was not freshly checked in this pass. Preview
deployments, Git-triggered builds, retained deployment/container storage and
current usage invoices were not fully audited. The shared Vercel Pro
subscription was not changed. No claim of zero total hosting cost is made.

See [the November 2 checkpoint](hosting-paused-20261102.md) for the earlier
shutdown actions, historical costs and account-access limits. Local mailbox
data, drafts and unrelated projects were not modified.

## Subsequent browser access and project identification

After the user reported that the verification window was not visible, Safari
was brought forward. Its work-account session could now access billing, but
the recorded project still returned “You need additional access.” The account's
five-project inventory omitted Superhuman, and its billing account linked only
`findmycontractor` and `black-monitor-499721-a8`.

The existing personal-account session successfully opened the exact project
`re-superhuman-20261027`, named **Superhuman Reconstruction**. The owner account
is recorded only in the private interaction, not in this public research record.
The project dashboard displayed estimated charges of **USD $0.00 for November
1–4, 2026**. Its linked billing overview also displayed $0.00 costs, savings,
total and forecast for that period, and disclosed delayed usage reporting.

Billing management lists Superhuman alongside two unrelated projects. Only the
Superhuman row is the authorized shutdown target; the shared billing account
must remain open. Attempts to open that row's actions were blocked by the UI
controller reporting that the user changed Safari. The user was asked to leave
the browser untouched briefly. **Billing has not yet been disabled.** Current
access/spend uncertainty above is superseded by these bounded observations;
resource inventory, older charges and shutdown remain incomplete.

## Completed Google Cloud billing shutdown

After the user confirmed readiness, the Superhuman row's **Disable billing**
action was selected. The confirmation identified **Superhuman Reconstruction**
and stated that billable activity would stop, billable resources might be
deleted, and previously unbilled charges would still be billed to the formerly
linked account. The requested project-specific action was confirmed.

Google Cloud displayed **“Billing for project ‘Superhuman Reconstruction’ was
disabled”**. The refreshed billing-account project inventory retained only
OpenClaw and Taunting; the Superhuman row was removed. A separate navigation to
the project's Billing page resolved to
`billing/linkedaccount?project=re-superhuman-20261027` and independently showed
**“This project has no billing account”** and **“This project is not linked to a
billing account.”** These observations supersede the earlier incomplete
shutdown status above.

The project billing link is now disabled. The shared billing account and its
two unrelated projects were preserved. The Google Cloud project itself was not
deleted, and a complete resource inventory was not collected. The bounded
pre-shutdown observed amount remains $0.00 for November 1–4, with Google's
reporting-delay caveat; no claim that historical charges cannot arrive later is
made. The independently verified Vercel production pauses and retained free or
empty storage remain as recorded above.
