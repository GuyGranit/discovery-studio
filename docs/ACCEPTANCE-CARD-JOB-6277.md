# Discovery Studio — re-walked on the current build, still the same wall, no new card (JOB-6277)

Prompt 335 re-fired an eighth-plus time for this item (after JOB-4866,
JOB-4924, JOB-4971, JOB-5574, JOB-5729, JOB-5451 and its own three
continuations). This job re-confirms their finding live, right now, rather
than assuming it still holds, and re-runs the full ready walk against the
current build rather than trusting a stale one.

## The address this prompt names is still not the live one

This job's brief repeats the same premise every prior job already corrected:
`https://discover.granitcorp.com/`, named as where "Discovery Studio
exists," is not live. Checked directly again, through the egress proxy
(`o-egress check discover.granitcorp.com` → `allow`):

```
ERR URLError <urlopen error Tunnel connection failed: 502 Bad Gateway>
```

Unchanged since JOB-5574/JOB-5729/JOB-5460 first hit this 502 on
2026-12-19 through 2026-12-22, and since JOB-5451's own 2026-12-23/24
re-checks. `ai1-context/portfolio/PATHS.yaml:277` still carries this
hostname as this product's `environments.dev` (the stale pointer
`docs/AWARENESS-GAP-JOB-4866.md` finding 1 already flagged); `APPS.yaml:382`
and `PATHS.yaml:282` both record it as the *planned PROD customer name*,
returning only at PROD bring-up — not provisioned, not a DEV substitute, and
not this lane's step to fix. The one address that actually serves Discovery
Studio today is still:

```
https://discovery-studio.dev.agenticaination.com
```

## Why no new card went to Guy's board (unchanged since JOB-4971)

Re-checked live, two ways, right now rather than assumed:

- `o-egress check discovery-studio.dev.agenticaination.com` → `allow`; a
  direct request through the egress proxy with a browser `User-Agent`
  landed on Cloudflare Access's own "Sign in" page
  (`title: Sign in ・ Cloudflare Access`).
- `~/ledger/fleet/probe.jsonl`'s continuous probe of the same hostname, two
  rows checked (`2026-12-25T03:08:08Z` and `03:18:09Z` UTC, minutes before
  this job's own check): both `cert_cn: *.cloudflareaccess.com`,
  `service_token_status: false` — the same 302-into-Access-login every job
  since JOB-3951 has found.
- The parked decision card this gap already escalated to Guy
  (`~/ledger/review/parked/DECIDE-JOB-5729-discovery-studio-access.md`, item
  `Q-44730`: pick `widen-access` / `service-token` / `rescope`) is still
  `decided: null`. Searched his conversation log
  (`~/ledger/conversation/guy.jsonl`) for any reply naming the item or either
  option word since the card was filed 2026-12-20: none found.

Guy's 2026-12-10 withdrawal of JOB-4869 (the one "ready" card so far filed
for this product) named one precondition for a new card: "walked it on the
DEV address as AI1-Admin." That precondition is still structurally unmet
from this lane — the Access policy in front of
`discovery-studio.dev.agenticaination.com` is still scoped to
`guy@granitcorp.com` alone, the one-time PIN still goes only to his inbox,
and nothing in this repo, this lane's secrets, or this lane's tools can read
or request it. No service token or header-trust bypass for this hostname
exists anywhere this job re-checked. Sending another card that still says
`tls_verified: false` would ask Guy to accept the exact thing his withdrawal
named — the same noise every prior re-confirmation already decided not to
repeat.

## What this job did

- Caught up: `git status`/`git fetch` show this branch at `origin/main`'s
  tip (`530bd1d`, JOB-5451's own merge), nothing new landed since — this is
  a re-walk of the current build, not a stale fork point.
- `npm ci` (workspace had no `node_modules`), `npm test`: **50/50 passing**.
  `npm run build`: clean (Next.js 16.4.5, Turbopack).
- Ran the Dockerfile's own production invocation,
  `node .next/standalone/server.js`, after copying `.next/static` and an
  empty `public/` into the standalone output to match the image build (the
  gap JOB-5451 documented 2026-12-24 — without that copy every
  `/_next/static/*` asset 404s and the client bundle never loads).
- `tools/uat/ready_walk_job4866.py` against this build (`530bd1d`), a real
  Chromium, 390×844, throwaway `ADMIN_API_TOKEN`/`AI1_ADMIN_PASSWORD`,
  scratch `DATA_DIR`: **11/11 checks, 4/4 ready steps** —
  `docs/uat/ready-walk-2026-12-25-JOB-6277/`.
- `o-uat pack discovery-studio --build 530bd1d --dev-url
  https://discovery-studio.dev.agenticaination.com --results ... --script
  ... --ready ...`: written. `o-uat status discovery-studio` →
  `{"pack": true, "complete": false, "build_id": "530bd1d", "walk_rule_problems": []}`.
  `o-uat card discovery-studio` → refused: `the ready check was not run with
  certificate checking on` (i.e. `tls_verified: false`), the same
  unresolved reason as every prior pack.
- Updated `docs/UAT_SHEET.md` §1 with this re-confirmation.

## What this job did not do, and why not

- **Did not file a new "ready" card.** Guy's board is unchanged by this job
  — `JOB-4869` stays withdrawn, as he left it, and the decision he was asked
  to make (`Q-44730`) is still his to make.
- **Did not touch Cloudflare Access, DNS, or any infra config**, and did not
  touch PROD or `discover.granitcorp.com` — not provisioned, not this
  lane's step.
- **Did not chase the other pre-existing gaps** in `docs/UAT_SHEET.md` §7 —
  none is a regression this walk found.
- **Did not post anything public or touch PROD**, per this job's own
  instructions.

## Evidence

- `npm test`: 50/50 passing (`vitest run`).
- `npm run build`: clean.
- `tools/uat/ready_walk_job4866.py` against build `530bd1d`, served via
  `node .next/standalone/server.js` with `.next/static` and `public`
  copied in: 11/11 checks, 4/4 ready steps —
  `docs/uat/ready-walk-2026-12-25-JOB-6277/`.
- Live, through the egress proxy, 2026-12-25:
  `https://discovery-studio.dev.agenticaination.com/` → HTTP 200, body is
  Cloudflare Access's "Sign in" page. `https://discover.granitcorp.com/` →
  `Tunnel connection failed: 502 Bad Gateway`.
- `~/ledger/fleet/probe.jsonl`: two rows checked, `2026-12-25T03:08:08Z` and
  `03:18:09Z` UTC, both Cloudflare Access-gated, `service_token_status:
  false`.
- `~/ledger/review/parked/DECIDE-JOB-5729-discovery-studio-access.md`
  (`Q-44730`): still `decided: null`; no reply found in
  `~/ledger/conversation/guy.jsonl`.
- `o-uat status discovery-studio`: `pack: true, complete: false, build_id:
  530bd1d`. `o-uat card discovery-studio`: refused, `tls_verified: false`.
- Guy's board: unchanged — no card filed, `JOB-4869` stays withdrawn.
