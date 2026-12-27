# Discovery Studio — re-walked again, still no new card (JOB-5729)

Prompt 335 re-fired with the same ask JOB-4866 (2026-12-09), JOB-4924
(2026-12-10), JOB-4971 (2026-12-11) and JOB-5574 (2026-12-20, merged
`b3fc8c4`) already carried out. This job's own gap from the last one is
small: JOB-5574 merged at 13:30 IST **today**; this job was dispatched at
18:02, about 4.5 hours later, as the same automated `programme:p335-discovery-studio`
re-fire — the ask, the product, and the structural blocker have not
changed in that window. Task, same as JOB-5574's: verify the finding
still holds with fresh, right-now evidence rather than assume it does,
and decide the card question again on that evidence.

## Why no new card went to Guy's board, again

Guy withdrew JOB-4869 (the card JOB-4866 filed) on 2026-12-10, naming one
precondition for a new card: **walk it on the DEV address, as
AI1-Admin.** JOB-4924, JOB-4971 and JOB-5574 all found that precondition
structurally unmet from this lane and said so instead of sending another
card with the same caveat. Re-checked independently before doing anything
else:

- `~/ledger/fleet/probe.jsonl`'s continuous probe of
  `discovery-studio.dev.agenticaination.com` — the real, serving DEV
  address — latest rows through **2026-12-20T16:04:24 UTC**, minutes
  before this job's own walk: still a 302 straight into Cloudflare
  Access's own login (`cert_cn: *.cloudflareaccess.com`,
  `service_token_status: false`, `title: "Sign in ・ Cloudflare
  Access"`). Unchanged since JOB-3951 (2026-11-26).
- This job's own direct request to the same address (not read from the
  log — a fresh `GET` through the egress proxy at ~18:06 UTC today) got
  the identical result: HTTP 200 whose body is Cloudflare Access's own
  "Sign in" page, not the app.
- `https://discover.granitcorp.com` — the address this job's own brief
  names as where "Discovery Studio exists" — is a **different** hostname
  from the one above, and is not up either: a fresh request today got
  `Tunnel connection failed: 502 Bad Gateway` (a tunnel/infra failure,
  not Cloudflare Access), consistent with what JOB-5471/JOB-5436/JOB-5492
  already found and logged as `blocked_on: tooling` earlier the same day.
  Neither hostname is walkable from this lane right now, for two
  unrelated reasons.
- The Access policy in front of `discovery-studio.dev.agenticaination.com`
  is still scoped to `guy@granitcorp.com` alone; the one-time PIN still
  goes only to his inbox. No service token, header-trust bypass, or any
  other non-interactive credential for this hostname exists anywhere
  this lane can reach — same null result every prior job already
  recorded.

So sending another card that still says "walked on a local build,
`tls_verified: false`" would ask Guy to accept the exact thing his
2026-12-10 withdrawal asked O to stop sending — now for a fifth time, and
for a second time on the same calendar day. Not actioned here, for the
same reasons JOB-4924/JOB-4971/JOB-5574 already recorded: narrowing the
Access scope and requesting a Cloudflare service token are both
dashboard/infra work outside this repo and this lane. No new card is
filed asking Guy to pick one of those; they stay named in
`docs/UAT_SHEET.md` §7.

## What this job did instead

A fresh ready walk, on this branch's own build, to confirm nothing
regressed since JOB-5574 and to keep the pack current:

- `npm install`, `npm test` — **50/50** passing (`vitest run`).
- `npm run build` — clean.
- `tools/uat/ready_walk_job4866.py` against a fresh `next start` on
  loopback (throwaway `ADMIN_API_TOKEN`/`AI1_ADMIN_PASSWORD`, scratch
  `DATA_DIR` under `$O_JOB_TMP`, real Chromium, 390×844): **11/11
  checks, 4/4 ready steps** passed — `docs/uat/ready-walk-2026-12-20-JOB-5729/`.
  The JOB-4971 table-word-break fix still holds in substance (auto
  layout + the `.table-scroll` floor; the narrow-viewport screenshot
  still shows some header wrapping inside the scrollable table at
  390px, worth a closer look next time this area is touched, but no
  single-letter-per-line breaks like the original bug).
- `o-uat pack discovery-studio --build 1325f01 ...`: `o-uat status
  discovery-studio` → `pack: true, complete: false, walk_rule_problems:
  []`. `complete` is `false` for the one honest, expected reason every
  prior pack for this item has had: `tls_verified: false`, because this
  walk ran on loopback HTTP, not through the gated public address.

## What this job did not do, and why not

- **Did not file a new "ready" card.** Reasoned above; Guy's board is
  unchanged by this job (JOB-4869 stays withdrawn, no new card).
- **Did not touch Cloudflare Access, DNS, or any infra config**, and did
  not touch PROD. Posted nothing public.
- **Did not try to make `https://discover.granitcorp.com/` serve.** Its
  `502` is a tunnel/infra gap already logged by other jobs today, separate
  from the Access gap this doc is about, and not something this lane's
  commits can fix.
- **Did not re-run `o-uat card discovery-studio`** — the refusal
  (incomplete pack, `tls_verified: false`) is already known and unchanged.
- **Did not chase the other pre-existing gaps** in `docs/UAT_SHEET.md` §7
  — each is a new feature or product decision, not a regression this walk
  broke.

## One thing worth a tooling look, not fixed here

This is the fifth job to re-run this exact, structurally-unmet check since
2026-12-09, including two in one day (JOB-5574 then this one). Nothing
about the product or the blocker changed between them — only wall-clock
time did. If `programme:p335-discovery-studio` keeps re-firing on a short
cadence regardless of whether the underlying Cloudflare Access gap has
moved, each re-fire will keep reaching this same conclusion at the cost of
a full npm install/build/walk cycle. Worth the programme layer either
slowing this one down or gating its re-fire on a change to the Access
policy (a fact this lane could watch for via the existing fleet probe)
rather than on elapsed time — not something this job's own commit scope
covers.

## Evidence

- `npm test`: 50/50 passing (`vitest run`, 2026-12-20, this branch,
  `1325f01`).
- `npm run build`: clean.
- `tools/uat/ready_walk_job4866.py` against this branch's build
  (`1325f01`) on loopback: 11/11 checks, 4/4 ready steps —
  `docs/uat/ready-walk-2026-12-20-JOB-5729/`.
- `~/ledger/fleet/probe.jsonl`: continuous read-only probe of the real DEV
  hostname, latest checked row 2026-12-20T16:04:24 UTC, still Cloudflare
  Access-gated, `service_token_status: false`; re-confirmed again directly
  by this job at ~18:06 UTC the same day.
- A fresh, direct, read-only check of `https://discover.granitcorp.com/`
  (the address named in this job's own brief): `Tunnel connection failed:
  502 Bad Gateway`, today.
- Guy's board: unchanged by this job — no card filed, JOB-4869 stays
  withdrawn.
