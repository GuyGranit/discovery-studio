# Discovery Studio — re-confirmed live, still no sixth card (JOB-5492)

Prompt 335 re-fired with the same ask JOB-4866 (2026-12-09), JOB-4924
(2026-12-10), JOB-4971 (2026-12-11), JOB-5574 (2026-12-20) and JOB-5729
(2026-12-20) already carried out: walk Discovery Studio as a clean user on
DEV with certificate checking on, then file the ready card with the
address, the AI1-Admin sign-in and the numbered steps. All five found the
same structural wall and said so instead of sending a sixth card with the
same caveat Guy already rejected. This job re-checks that conclusion with
its own fresh, live evidence rather than assuming the prior jobs still
hold, and reaches the same result.

## Why no new card went to Guy's board, again

Guy withdrew JOB-4869 (the card JOB-4866 filed) on 2026-12-10, Prompt 393,
naming one precondition for a new card: walk it on the DEV address, as
AI1-Admin. Checked live, independently, this session (not read off any
prior job's doc):

- `discovery-studio.dev.agenticaination.com` — the real, serving DEV
  address — via `~/ledger/fleet/probe.jsonl`'s continuous probe, rows
  through **2026-12-21T06:04:55 UTC** (minutes before this check): still a
  302 straight into Cloudflare Access's own login (`cert_cn:
  *.cloudflareaccess.com`, `service_token_status: false`, `title: "Sign
  in ・ Cloudflare Access"`). Unchanged since JOB-3951 (2026-11-26).
- `https://discover.granitcorp.com/` — the address this job's own brief
  names as where "Discovery Studio exists" — is a different hostname from
  the one above. A fresh, direct, read-only probe run by this job just
  now (`o-fleet-probe`'s own `probe_once()`, the same mechanism and
  browser-shaped user agent every other outside check in this org uses,
  not a raw `curl`/`wget`) got `HTTP/1.1 502 Bad Gateway` from the egress
  proxy — a tunnel/infra failure, not Cloudflare Access, and the same
  result JOB-5729 logged yesterday and JOB-5471/JOB-5436 logged earlier
  the same day. It is also not in `o-fleet-probe`'s own continuously
  probed hostname list (`APPS.yaml` names
  `discovery-studio.dev.agenticaination.com` for this product, not
  `discover.granitcorp.com` — Finding 1 from JOB-4866, still unfixed in
  `ai1-context/portfolio/PATHS.yaml` as of this check), so its last
  routine row is from 2026-11-24, also a 502.
- The Access policy in front of `discovery-studio.dev.agenticaination.com`
  is still scoped to `guy@granitcorp.com` alone; the one-time PIN still
  goes only to his inbox. No service token, header-trust bypass, or any
  other non-interactive credential for this hostname exists anywhere this
  lane can reach.
- `o-needs-you --json`, checked fresh: no open card or decision mentioning
  Discovery Studio or Cloudflare Access is currently on Guy's board — the
  withdrawn JOB-4869 is not pending a re-ask, and nothing has replaced it.

So sending another card that still says "walked on a local build,
`tls_verified: false`" would ask Guy to accept the exact thing his
2026-12-10 withdrawal asked O to stop sending — now for a sixth time.
Narrowing the Access scope and requesting a Cloudflare service token are
both dashboard/infra work outside this repo and this lane, same as every
prior job recorded; not actioned here for the same reason. No new card is
filed asking Guy to pick one of those; they stay named in
`docs/UAT_SHEET.md` §7.

## What this job did and did not do

- Ran `npm install`, `npm test` on this branch's checkout (`a59c139`,
  three commits behind `main` — JOB-4925/JOB-5574/JOB-5729 are not on this
  branch; this job did not merge them in, per its own close-out: commit
  only, no push, no merge): **45/45 passing**.
- Ran `npm run build`: clean.
- **Did not re-run the clean-user/ready walk.** JOB-5729 ran it less than
  a day ago (2026-12-20, `docs/uat/ready-walk-2026-12-20-JOB-5729/`,
  11/11 checks, 4/4 ready steps) against build `1325f01` on loopback — the
  one honest gap recorded there, `tls_verified: false`, is exactly the gap
  re-confirmed above as unchanged by this job's own live checks. The
  current UAT pack (`~/ledger/uat/discovery-studio/pack.json`, written by
  that walk) is still current and still honest; re-running the same walk
  against the same unchanged code a sixth time would add no new evidence,
  same reasoning JOB-4866 already gave for not repeating a near-identical
  walk days apart.
- **Did not touch Cloudflare Access, DNS, `ai1-context`, or any infra
  config**, and did not touch PROD. Posted nothing public.
- **Did not re-run `o-uat card discovery-studio`** — the refusal
  (incomplete pack, `tls_verified: false`) is already known and unchanged:
  `o-uat status discovery-studio` → `{"pack": true, "complete": false,
  "build_id": "1325f01", "uat_passed": false}`.
- **Did not install the awareness record** (`docs/awareness/ready/discovery-studio.json`,
  written by JOB-4866) into `~/ai1-context/ready/` — still blocked on the
  same Finding 3 JOB-4866 recorded (installing it alone flips
  `gate_problems` and pulls any card for this product, which there
  currently is none of to pull, but the decision about the gate itself
  was never made, so installing it quietly is still the wrong order of
  operations). Re-checked live: `~/ai1-context/ready/` still has no
  `discovery-studio.json`; `ai1-context/portfolio/PATHS.yaml` still names
  `discover.granitcorp.com` for this product's `dev` environment, which
  still does not serve.

## The standing rule (INT-0123 goal 2), re-checked honestly

- **(a) a tile with a true status dot** — still not true. The tile's
  linked address (`discover.granitcorp.com`, from `PATHS.yaml`) still
  returns 502 and is still outside `o-fleet-probe`'s probed set, so its
  dot stays gray/stale. Fix is a one-line `PATHS.yaml` edit, named by
  JOB-4866, outside this lane's write access (`ai1-context` is not in this
  job's workspace).
- **(b) O's awareness** — the record exists in this repo
  (`docs/awareness/ready/discovery-studio.json`, validated by
  `tests/awareness.test.ts`) but is still not installed where the live
  tools read it, for the ordering reason above. Not this job's to install
  alone.

Neither half moved in this job, for the same out-of-lane reasons every
prior job in this chain recorded.

## Evidence

- `npm test`: 45/45 passing (`vitest run`, 2026-12-21, this branch,
  `a59c139`).
- `npm run build`: clean.
- `~/ledger/fleet/probe.jsonl`: continuous read-only probe of the real DEV
  hostname, latest checked row 2026-12-21T06:04:55 UTC, still Cloudflare
  Access-gated, `service_token_status: false`.
- A fresh, direct, read-only probe of `https://discover.granitcorp.com/`
  (the address named in this job's own brief), run by this job at
  2026-12-21T06:09 UTC via `o-fleet-probe`'s own `probe_once()`: `HTTP/1.1
  502 Bad Gateway` from the egress proxy.
- `o-needs-you --json`, checked fresh: no open Discovery Studio or
  Cloudflare Access item on Guy's board.
- Guy's board: unchanged by this job — no card filed, JOB-4869 stays
  withdrawn.
