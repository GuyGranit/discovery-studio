# Discovery Studio — re-walked, a real bug fixed and pushed, still no third card (JOB-4971)

Prompt 335 re-fired with the same ask JOB-4866 (2026-12-09) and JOB-4924
(2026-12-10) already carried out: walk Discovery Studio as a user on DEV,
then file the ready card with the address, the AI1-Admin sign-in and the
numbered steps. Both of those jobs hit the same wall this one re-confirms
below. This job's own difference from JOB-4924 is permission, not premise
— JOB-4924 was told "commit on this job's branch only (no push, no
merge)"; this job's close-out says to commit and push so the Register can
open a PR. So this job's actual, in-scope work is: verify JOB-4924's
findings still hold, land its fix for real, and decide the card question
again with current evidence — not re-litigate it from scratch.

## Why no new card went to Guy's board

Guy withdrew JOB-4869 (the card JOB-4866 filed) on 2026-12-10, Prompt 393:

> not ready to show - card text was cut, no steps, walked on a local
> build, not on the DEV address; Discovery Studio is not a focus product.
> A new card only after O has walked it on the DEV address as AI1-Admin.

That precondition — walk it on the DEV address itself — is still not
something this lane can do, re-confirmed live and read-only, right now,
not assumed from an old record:

- `~/ledger/fleet/probe.jsonl`'s continuous probe of
  `discovery-studio.dev.agenticaination.com`, latest row checked
  2026-12-11T04:56:58 UTC (minutes before this job's own walk): still a
  302 straight into Cloudflare Access's own login
  (`cert_cn: *.cloudflareaccess.com`, `service_token_status: false`,
  `title: "Sign in ・ Cloudflare Access"`) — unchanged since JOB-3951
  (2026-11-26), and unchanged across every job that re-checked it since
  (JOB-4134, JOB-4866, JOB-4924, this one).
- The Access policy in front of that hostname is scoped to
  `guy@granitcorp.com` alone; the one-time PIN goes only to his inbox.
  Nothing in this repo, this lane's secrets, or this lane's tools can
  read or request it, and no non-interactive bypass (service token,
  header-trust) exists for this hostname — grepped again, same null
  result every prior job already recorded.
- This is an infra/Cloudflare-config fact, independent of which commit of
  this repo is checked out.

So sending a third card that still says "walked on a local build,
`tls_verified: false`" would ask Guy to accept the exact thing he just
told O not to send again — the "Discovery Studio is not a focus product"
noise his withdrawal was naming. JOB-4924 reached the same conclusion
first; this job re-confirms it with fresh evidence rather than assuming
it still holds. Not actioned here, for the same reasons JOB-4924 already
recorded and re-confirmed by this job: narrowing the Access scope (no
real per-customer tenant isolation exists yet — `docs/UAT_SHEET.md` §7)
and requesting a Cloudflare service token (dashboard work outside this
repo and this lane). No new card is filed asking Guy to pick one of
those; they stay named in `docs/UAT_SHEET.md` §7 for whenever this is
picked up again.

**What this job did instead of sending the card:** landed the one real,
verified fix sitting unpushed on JOB-4924's branch, so it stops being
"found but stuck" and becomes reviewable.

## The fix carried over from JOB-4924

`app/globals.css`'s `/center` customers table used `table-layout: fixed`,
which forced six equal columns into ~40px of content width each on a
390px screen. The existing `word-break: break-word` (written for one
specific case — a single long customer name with no spaces, JOB-3359) let
the browser satisfy that squeeze by breaking every word, not just an
unbreakable one — confirmed visible, unflagged, in JOB-4866's own
committed screenshot two days before JOB-4924 looked closely enough at a
screenshot to name it (`docs/uat/ready-walk-2026-12-09-JOB-4866/04-center-after-activate.png`).

Fix: `table-layout: auto` plus a `min-width: 560px` floor, so auto-layout
sizes columns from content before break-word is ever invoked, and the
pre-existing `.table-scroll` wrapper (`overflow-x: auto`) absorbs whatever
still doesn't fit at 390px. New regression test in
`tests/phone-ui.test.ts` (checks the `table` rule's source for both
properties — a jsdom render can't observe real CSS layout, same approach
`tests/deploy.test.ts` uses for `docker-compose.yml`).

This job re-ran the full ready walk against the fixed build fresh (not
reused from JOB-4924's run) to get its own evidence on its own branch:
`npm test` 42/42, `npm run build` clean, `tools/uat/ready_walk_job4866.py`
against a freshly built-and-served loopback instance (throwaway
`ADMIN_API_TOKEN`/`AI1_ADMIN_PASSWORD`, scratch `DATA_DIR`, real
Chromium, 390×844): 11/11 checks, 4/4 ready steps, table renders whole
words on one line (`04-center-after-activate.png`, byte-identical to
JOB-4924's own "after" screenshot — same fix, same result).
`o-uat pack discovery-studio --build afc0f97 ...`: `o-uat status
discovery-studio` → `pack: true, complete: false, walk_rule_problems: []`;
the pack's own `ready` block states `tls_verified: false` honestly, same
unresolved reason as every prior pack for this item.

## What this job did not do, and why not

- **Did not file a new "ready" card.** Reasoned above; Guy's board is
  unchanged by this job (JOB-4869 stays withdrawn as he left it, no new
  card, no second decision point — `NEED-0121` already lists plenty).
- **Did not touch Cloudflare Access, DNS, or any infra config.**
- **Did not re-run `o-uat card discovery-studio`** for the same reason
  JOB-4924 didn't — the refusal (incomplete pack, `tls_verified: false`)
  is already known.
- **Did not chase the other pre-existing gaps** re-confirmed in
  `docs/UAT_SHEET.md` §7 (no language picker, no internal/admin spec
  route, the change-of-mind contradiction gap) — each is a new feature or
  a product decision, not a bug this walk broke.

## Evidence

- `npm test`: 42/42 passing (`vitest run`, 2026-12-11, this branch).
- `npm run build`: clean.
- `tools/uat/ready_walk_job4866.py` against this branch's build
  (`afc0f97`) on loopback: 11/11 checks, 4/4 ready steps —
  `docs/uat/ready-walk-2026-12-11-JOB-4971/`.
- `~/ledger/fleet/probe.jsonl`: continuous read-only probe of the DEV
  hostname, latest checked row 2026-12-11T04:56:58 UTC, still Cloudflare
  Access-gated on every path.
- Guy's board: unchanged by this job — no card filed, JOB-4869 stays
  withdrawn.
