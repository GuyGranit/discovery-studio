# Discovery Studio — re-walked again, still no new card (JOB-5574)

Prompt 335 re-fired with the same ask JOB-4866 (2026-12-09), JOB-4924
(2026-12-10) and JOB-4971 (2026-12-11) already carried out, and that eight
more dispatch attempts (JOB-4925, JOB-5079, JOB-5436, JOB-5451, JOB-5460,
and others seen only as "blocked on tooling" in `ai1-context/queue/QUEUE.md`)
never got far enough to re-run between 2026-12-11 and today — every one of
them hit a dispatch/build-wait tooling gap (empty kimi logs, no live
process, ledger not persisting the job), not the Cloudflare Access gap this
doc is about. JOB-5471 (2026-12-17) got further: it found
`https://discover.granitcorp.com/` answering `502` (DNS now resolves to
something, unlike every earlier job's "no DNS at all") with nothing
listening on the app port behind it, correctly refused to fake a ready
card from that, and left the job `blocked_on: tooling`.

This job is the first in that chain to actually run, in a normal
interactive session, since JOB-4971. Task: verify JOB-4971's findings
still hold with fresh, right-now evidence, and decide the card question
again on that evidence — not re-litigate it from a stale record.

## Why no new card went to Guy's board, again

Guy withdrew JOB-4869 (the card JOB-4866 filed) on 2026-12-10, naming one
precondition for a new card: **walk it on the DEV address, as
AI1-Admin.** JOB-4924 and JOB-4971 both found that precondition
structurally unmet from this lane and said so instead of sending a third
card with the same caveat. Re-checked today, live and read-only, before
doing anything else:

- `~/ledger/fleet/probe.jsonl`'s continuous probe of
  `discovery-studio.dev.agenticaination.com` — the real, serving DEV
  address — latest row **2026-12-19T02:13:03 UTC**, hours before this
  walk: still a 302 straight into Cloudflare Access's own login
  (`cert_cn: *.cloudflareaccess.com`, `service_token_status: false`,
  `title: "Sign in ・ Cloudflare Access"`). Unchanged since JOB-3951
  (2026-11-26), unchanged across every job that has re-checked it since
  (JOB-4134, JOB-4866, JOB-4924, JOB-4971, this one).
- The Access policy in front of that hostname is still scoped to
  `guy@granitcorp.com` alone; the one-time PIN still goes only to his
  inbox. No service token, header-trust bypass, or any other
  non-interactive credential for this hostname exists in this repo, this
  lane's secrets, or anywhere this lane can reach — same null result every
  prior job already recorded, re-checked again here.
- `https://discover.granitcorp.com` (the address this job's own prompt
  names) is the separate, not-yet-provisioned *customer* address
  (`docs/UAT_SHEET.md` §1) — JOB-5471 found it answering `502` two days
  ago, which is progress (DNS exists now) but still not a working app to
  walk, and still not the address Guy's withdrawal or `docs/UAT_SHEET.md`
  are about. Walking *that* address was never the ask; the real DEV
  address above is, and it's the one still gated.

So sending a fourth card that still says "walked on a local build,
`tls_verified: false`" would ask Guy to accept the exact thing his
2026-12-10 withdrawal asked O to stop sending. Not actioned here, for the
same reasons JOB-4924 and JOB-4971 already recorded: narrowing the Access
scope (no real per-customer tenant isolation exists yet —
`docs/UAT_SHEET.md` §7) and requesting a Cloudflare service token are both
dashboard/infra work outside this repo and this lane. No new card is
filed asking Guy to pick one of those; they stay named in
`docs/UAT_SHEET.md` §7.

## What this job did instead

A fresh ready walk, on this branch's own build, to confirm nothing
regressed since JOB-4971 and to keep the pack current:

- `npm install`, `npm test` — **45/45** passing (`vitest run`).
- `npm run build` — clean.
- `tools/uat/ready_walk_job4866.py` against a fresh `next start` on
  loopback (throwaway `ADMIN_API_TOKEN`/`AI1_ADMIN_PASSWORD`, scratch
  `DATA_DIR`, real Chromium, 390×844): **11/11 checks, 4/4 ready steps**
  passed — `docs/uat/ready-walk-2026-12-19-JOB-5574/`. The JOB-4971
  table-word-break fix still holds (`04-center-after-activate.png` renders
  whole words, no regression).
- `o-uat pack discovery-studio --build a59c139 ...`: `o-uat status
  discovery-studio` → `pack: true, complete: false`. `o-uat card
  discovery-studio` → `refused: no complete pack with every feature
  passing; walk rule: the ready check was not run with certificate
  checking on` — the same honest, expected refusal every prior pack for
  this item has gotten, because this walk still ran on loopback HTTP, not
  through the gated public address.

## What this job did not do, and why not

- **Did not file a new "ready" card.** Reasoned above; Guy's board is
  unchanged by this job (JOB-4869 stays withdrawn, no new card, no second
  decision point).
- **Did not touch Cloudflare Access, DNS, or any infra config**, and did
  not touch PROD.
- **Did not try to make `https://discover.granitcorp.com/` serve.** Its
  `502` is an infra/deploy gap (JOB-5471), separate from the Access gap
  this doc is about, and not something this lane's commits can fix (per
  `docs/DEPLOY-DEV.md`'s own "what this doc does not cover").
- **Did not chase the other pre-existing gaps** re-confirmed in
  `docs/UAT_SHEET.md` §7 (no language picker, no internal/admin spec
  route, the change-of-mind contradiction gap, the legal-terms
  not-reachable-from-the-app gap) — each is a new feature or product
  decision, not a regression this walk broke.

## Evidence

- `npm test`: 45/45 passing (`vitest run`, 2026-12-19, this branch,
  `a59c139`).
- `npm run build`: clean.
- `tools/uat/ready_walk_job4866.py` against this branch's build
  (`a59c139`) on loopback: 11/11 checks, 4/4 ready steps —
  `docs/uat/ready-walk-2026-12-19-JOB-5574/`.
- `~/ledger/fleet/probe.jsonl`: continuous read-only probe of the real DEV
  hostname, latest checked row 2026-12-19T02:13:03 UTC, still Cloudflare
  Access-gated on every path, `service_token_status: false`.
- Guy's board: unchanged by this job — no card filed, JOB-4869 stays
  withdrawn.
