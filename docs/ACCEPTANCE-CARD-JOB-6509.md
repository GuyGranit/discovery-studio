# Discovery Studio — re-walked on the current build, still the same wall, no new card (JOB-6509)

Prompt 335 re-fired a ninth-plus time for this item (after JOB-4866, JOB-4924,
JOB-4971, JOB-5574, JOB-5729, JOB-5451 and its three continuations, and
JOB-6277). This job re-confirms their finding live, right now, rather than
assuming it still holds, and re-runs the full ready walk against the current
build rather than trusting a stale one.

## The address this prompt names is still not the live one

This job's brief repeats the same premise every prior job already corrected:
`https://discover.granitcorp.com/`, named as where "Discovery Studio
exists," is not live. `ai1-context/portfolio/PATHS.yaml:277` still carries
that hostname as this product's `environments.dev` — the stale pointer
`docs/AWARENESS-GAP-JOB-4866.md` finding 1 flagged on 2026-12-09, still
unfixed, still outside a builder's write lane. The one address that actually
serves Discovery Studio today is still:

```
https://discovery-studio.dev.agenticaination.com
```

## Why no new card went to Guy's board (unchanged since JOB-4971)

Re-checked live, right now, rather than assumed:

- `~/ledger/fleet/probe.jsonl`'s latest row for this hostname
  (`2026-12-26T22:49:35.520Z`, the file's own mtime essentially the same
  instant as this check) still 302s into Cloudflare Access's own "Sign in"
  page (`cert_cn: *.cloudflareaccess.com`, `service_token_status: false`) —
  the same gate every job since JOB-3951 has found.
- The parked decision this gap already escalated to Guy
  (`~/ledger/review/parked/DECIDE-JOB-5729-discovery-studio-access.md`, item
  `Q-44730`: pick `widen-access` / `service-token` / `rescope`) is still
  `decided: null`. `~/ledger/decided/log.jsonl` has no `Q-44730` entry, and
  `~/ledger/conversation/guy.jsonl` — live and current, last row
  `2026-12-26T22:47:17Z` — has no mention of the item or either option word
  anywhere. No reply has landed since it was filed 2026-12-20.

Guy's 2026-12-10 withdrawal of JOB-4869 (the one "ready" card so far filed
for this product) named one precondition for a new card: "walked it on the
DEV address as AI1-Admin." That precondition is still structurally unmet
from this lane — the Access policy in front of
`discovery-studio.dev.agenticaination.com` is still scoped to
`guy@granitcorp.com` alone, the one-time PIN still goes only to his inbox,
and nothing in this repo, this lane's secrets, or this lane's tools can read
or request it. Sending another card that still says `tls_verified: false`
would ask Guy to accept the exact thing his withdrawal named — the same
noise every prior re-confirmation already decided not to repeat.

## What this job did

- Caught up: `git status` shows this branch at `origin/main`'s tip
  (`1d18893`, JOB-6277's own merge), nothing new landed since — this is a
  re-walk of the current build, not a stale fork point.
- `npm ci` (workspace had no `node_modules`), `npm test`: **50/50 passing**
  (including `tests/awareness.test.ts`'s 6). `npm run build`: clean
  (Next.js 16.4.5, Turbopack).
- Ran the Dockerfile's own production invocation,
  `node .next/standalone/server.js`, after copying `.next/static` into the
  standalone output to match the image build (this repo has no `public/`
  directory, so nothing to copy there).
- `tools/uat/ready_walk_job4866.py` against this build (`1d18893`), a real
  Chromium (installed fresh into a job-local `.venv`, not committed),
  390×844, throwaway `ADMIN_API_TOKEN`/`AI1_ADMIN_PASSWORD`: **11/11
  checks, 4/4 ready steps** — `docs/uat/ready-walk-2026-12-27-JOB-6509/`.
- `o-uat pack discovery-studio --build 1d18893 --dev-url
  https://discovery-studio.dev.agenticaination.com --results ... --script
  ... --ready ...`: written. `o-uat status discovery-studio` →
  `{"pack": true, "complete": false, "build_id": "1d18893", "walk_rule_problems": []}`.
  `o-uat card discovery-studio` → refused: `the ready check was not run with
  certificate checking on` (`tls_verified: false`), the same unresolved
  reason as every prior pack.
- Updated `docs/UAT_SHEET.md` §1 with this re-confirmation.
- Re-checked the standing-rule awareness gaps `docs/AWARENESS-GAP-JOB-4866.md`
  already found (the Tiles status dot and the `~/ai1-context/ready` record):
  both still open, unchanged, both still outside a builder's write lane —
  see that document for the full finding; nothing new to add here.

## What this job did not do, and why not

- **Did not file a new "ready" card.** Guy's board is unchanged by this job
  — `JOB-4869` stays withdrawn, as he left it, and the decision he was asked
  to make (`Q-44730`) is still his to make.
- **Did not touch Cloudflare Access, DNS, or any infra config**, and did not
  touch PROD or `discover.granitcorp.com` — not provisioned, not this
  lane's step.
- **Did not chase the other pre-existing gaps** in `docs/UAT_SHEET.md` §7 or
  the awareness/Tiles gaps in `docs/AWARENESS-GAP-JOB-4866.md` — neither is
  a regression this walk found, and both are outside this repo's write lane.
- **Did not post anything public or touch PROD**, per this job's own
  instructions.

## Evidence

- `npm test`: 50/50 passing (`vitest run`).
- `npm run build`: clean.
- `tools/uat/ready_walk_job4866.py` against build `1d18893`, served via
  `node .next/standalone/server.js` with `.next/static` copied in: 11/11
  checks, 4/4 ready steps — `docs/uat/ready-walk-2026-12-27-JOB-6509/`.
- `~/ledger/fleet/probe.jsonl`: latest row, `2026-12-26T22:49:35.520Z`,
  Cloudflare Access-gated, `service_token_status: false`.
- `~/ledger/review/parked/DECIDE-JOB-5729-discovery-studio-access.md`
  (`Q-44730`): still `decided: null`; no reply found in
  `~/ledger/decided/log.jsonl` or `~/ledger/conversation/guy.jsonl`.
- `o-uat status discovery-studio`: `pack: true, complete: false, build_id:
  1d18893`. `o-uat card discovery-studio`: refused, `tls_verified: false`.
- Guy's board: unchanged — no card filed, `JOB-4869` stays withdrawn.
