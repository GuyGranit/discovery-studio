# Discovery Studio — re-walked again, still no new card (JOB-5436)

Prompt 335 re-fired with the same ask JOB-4866 (2026-12-09), JOB-4924
(2026-12-10), JOB-4971 (2026-12-11), JOB-5574 (2026-12-19, merged
`b3fc8c4`) and JOB-5729 (2026-12-20, merged `71ffd2e`) already carried
out. This job's own branch forked at `a59c139` (JOB-4928), three commits
behind `origin/main`; before doing anything else it fast-forwarded onto
`origin/main` (`71ffd2e`) rather than re-deriving JOB-5574/JOB-5729's
already-merged work from a stale base. JOB-5574's own doc names this very
job (`JOB-5436`) among eight earlier dispatch attempts that never got far
enough to re-run the check — a tooling/dispatch gap, not the Cloudflare
one. This dispatch is the one that got far enough.

## Why no new card went to Guy's board, again

Guy withdrew JOB-4869 (the card JOB-4866 filed) on 2026-12-10, naming one
precondition for a new card: **walk it on the DEV address, as
AI1-Admin.** JOB-4924, JOB-4971, JOB-5574 and JOB-5729 all found that
precondition structurally unmet from this lane and said so instead of
sending another card with the same caveat. Re-checked independently
before doing anything else, not assumed from their record:

- A fresh, direct, read-only probe of
  `discovery-studio.dev.agenticaination.com` (`o-fleet-probe`'s own
  `probe_one`, called directly — same code path the continuous 10-minute
  timer uses) at 2026-12-22 ~02:45 UTC: still a 302 straight into
  Cloudflare Access's own login (`cert_cn: *.cloudflareaccess.com`,
  `service_token_status: false`, title `"Sign in ・ Cloudflare Access"`).
  `~/ledger/fleet/probe.jsonl`'s own continuous probe shows the identical
  result at 02:35:36 UTC, minutes earlier. Unchanged since JOB-3951
  (2026-11-26).
- `https://discover.granitcorp.com` — the address this job's own brief
  names as where "Discovery Studio exists" — is a different hostname from
  the one above. A fresh direct probe today got the same result JOB-5471/
  JOB-5729 already logged: the egress proxy itself answers `502 Bad
  Gateway` for it (a tunnel/infra failure, `infra: true` — not a verdict
  on the app, and not Cloudflare Access). Neither hostname is walkable
  from this lane right now, for two unrelated, already-logged reasons.
  `docs/AWARENESS-GAP-JOB-4866.md` finding 1 already explains why the
  prompt's brief keeps naming this dead address: Tiles still links to it
  (`ai1-context/portfolio/PATHS.yaml:277`, unchanged — see below).
- The Access policy in front of `discovery-studio.dev.agenticaination.com`
  is still scoped to `guy@granitcorp.com` alone; the one-time PIN still
  goes only to his inbox. No service token, header-trust bypass, or any
  other non-interactive credential for this hostname exists anywhere this
  lane can reach — same null result every prior job already recorded.

So sending another card that still says "walked on a local build,
`tls_verified: false`" would ask Guy to accept the exact thing his
2026-12-10 withdrawal asked O to stop sending — now for a sixth time. Not
actioned here, for the same reasons JOB-4924/JOB-4971/JOB-5574/JOB-5729
already recorded: narrowing the Access scope and requesting a Cloudflare
service token are both dashboard/infra work outside this repo and this
lane. No new card is filed asking Guy to pick one of those; they stay
named in `docs/UAT_SHEET.md` §7.

`o-needs-you` confirms Guy's board carries no Discovery Studio entry at
all right now (JOB-4869 stays withdrawn, no replacement ever filed), and
`o-ready-check` reports no Discovery Studio defect — consistent with that.

## What this job did instead

A fresh ready walk, on this branch's own build (after the fast-forward),
to confirm nothing regressed since JOB-5729 and to keep the pack current:

- `npm install`, `npm test` — **50/50** passing (`vitest run`).
- `npm run build` — clean.
- `tools/uat/ready_walk_job4866.py` against a fresh `next start` on
  loopback (throwaway `ADMIN_API_TOKEN`/`AI1_ADMIN_PASSWORD`, scratch
  `DATA_DIR` under `$O_JOB_TMP`, the shared Playwright venv
  `/home/o/tools/pw-venv`, real Chromium, 390×844): **11/11 checks, 4/4
  ready steps** passed — `docs/uat/ready-walk-2026-12-22-JOB-5436/`.
- `o-uat pack discovery-studio --build 71ffd2e ...`: `o-uat status
  discovery-studio` → `pack: true, complete: false, walk_rule_problems:
  []`. `complete` is `false` for the one honest, expected reason every
  prior pack for this item has had: `tls_verified: false`, because this
  walk ran on loopback HTTP, not through the gated public address.

## The standing rule (INT-0123 goal 2), re-checked, not assumed

- **(a) Tile with a true status dot:** still gray/dead, for the same
  reason `docs/AWARENESS-GAP-JOB-4866.md` finding 1 recorded —
  `ai1-context/portfolio/PATHS.yaml:277` still points Tiles at
  `https://discover.granitcorp.com/` (no DNS/502, never probed), while
  the hostname that actually serves,
  `discovery-studio.dev.agenticaination.com`, is probed and green but
  isn't what Tiles links to. Unchanged; the one-line fix is outside this
  repo, still spelled out in that doc.
- **(b) O's awareness:** `docs/awareness/ready/discovery-studio.json`
  (written by JOB-4866, validated by `tests/awareness.test.ts`) is still
  present in this repo and still not copied to
  `~/ai1-context/ready/discovery-studio.json` — confirmed by checking the
  real path, not by reading the old doc. Finding 3 of
  `docs/AWARENESS-GAP-JOB-4866.md` is why it was never installed alone:
  installing it flips `is_ui_product` true, which would pull JOB-4869 off
  Guy's board — moot now, since that card is already withdrawn, but the
  honest-goal-walk-spec blocker (Cloudflare Access + no per-customer
  tenant isolation + no "copy link" UI for the customer half) still holds
  exactly as that doc described. Not re-litigated here; no new finding.

## What this job did not do, and why not

- **Did not file a new "ready" card.** Reasoned above; Guy's board is
  unchanged by this job (JOB-4869 stays withdrawn, no new card).
- **Did not touch Cloudflare Access, DNS, or any infra config**, and did
  not touch PROD. Posted nothing public.
- **Did not try to make `https://discover.granitcorp.com/` serve.** Its
  `502` is a tunnel/infra gap already logged by other jobs, separate from
  the Access gap this doc is about, and not something this lane's commits
  can fix.
- **Did not re-run `o-uat card discovery-studio`** — the refusal
  (incomplete pack, `tls_verified: false`) is already known and
  unchanged.
- **Did not install the Finding 2 awareness record to `~/ai1-context`**
  — outside this builder's write lane, and the install-alone side effect
  Finding 3 named still applies.
- **Did not chase the other pre-existing gaps** in `docs/UAT_SHEET.md` §7
  — each is a new feature or product decision, not a regression this walk
  broke.

## Evidence

- `npm test`: 50/50 passing (`vitest run`, 2026-12-22, this branch,
  `71ffd2e`).
- `npm run build`: clean.
- `tools/uat/ready_walk_job4866.py` against this branch's build
  (`71ffd2e`) on loopback: 11/11 checks, 4/4 ready steps —
  `docs/uat/ready-walk-2026-12-22-JOB-5436/`.
- `~/ledger/fleet/probe.jsonl` plus a direct ad-hoc re-probe (same
  `probe_one` code `o-fleet-probe` runs every 10 minutes): both at
  ~2026-12-22T02:35–02:45 UTC, both still Cloudflare Access-gated,
  `service_token_status: false`.
- A fresh, direct, read-only check of `https://discover.granitcorp.com/`
  (the address named in this job's own brief): egress-proxy `502 Bad
  Gateway`, today.
- `o-needs-you` / `o-ready-check`: no Discovery Studio card, no Discovery
  Studio defect — Guy's board unchanged by this job.
