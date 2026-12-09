# Discovery Studio — a real ready card actually reaches Guy (JOB-4866)

Prompt 335 (Guy: "delivered is not done"). JOB-4134 (2026-11-29) re-confirmed
the DEV address serves and wrote `docs/ACCEPTANCE-CARD-JOB-4134.md` — a
document in this repo, never a card on Guy's board. The last real card for
this product, JOB-3654 ("Discovery Studio · DEV · ready — UAT sheet",
board item 6310), was withdrawn on 2026-11-25 after Guy's own UAT found the
address did not open (INT-0106), and no replacement was ever filed, even
after INT-0106's goal 5 ("a fresh ready card is sent") and the address fix
(JOB-3948) both landed. `o-uat status discovery-studio` confirmed this
cold: no pack had ever been written for this item. This job runs the real
walk, writes the real pack, and files the real card.

## What was run

1. **A clean-user walk, as a new user, on a fresh local build of the
   current code** (`npm install`, `npm test` — 33/33 — `npm run build`,
   then `npm start` on loopback with throwaway local secrets never read
   from any protected store). `tools/uat/ready_walk_job4866.py` (real
   Chromium, 390×844, through the actual rendered screens, not the admin
   API except to resolve the one-time pass token — the same pre-existing
   gap JOB-3951/JOB-4134 already noted: `/center` has no "copy link"
   button): signed in as AI1-Admin, activated a pass for this item's one
   fixed UAT account (`uat-discovery-studio@uat.invalid`, not a throwaway
   address — the account-hygiene rule, JOB-3953), opened the one-time
   session link, answered two discovery questions, ended the session, then
   signed out of `/center` and back in and found the same customer and
   pass still listed. **Result: 11/11 checks passed, 0 failures; all four
   of `o_uat.READY_STEPS["discovery-studio"]` passed** ("signed in",
   "created the first discovery", "saw the result", "signed out and back
   in and found it"), each with a screenshot:
   `docs/uat/ready-walk-2026-12-09-JOB-4866/`.

2. **`o-uat pack discovery-studio --build 899c0b0 --dev-url
   https://discovery-studio.dev.agenticaination.com --results ... --script
   ... --ready ...`** — written for real this time (confirmed via
   `o-uat status discovery-studio`: `"pack": true`). The only walk-rule
   problem it reports: **"the ready check was not run with certificate
   checking on"** — honest, because the walk above ran on loopback HTTP,
   not through the public HTTPS address. That address was re-probed the
   same day (see `docs/UAT_SHEET.md` §1's 2026-12-09 addendum): still
   answers 200, still redirects straight to Cloudflare Access's own login
   for *every* path, `/` included — the same known gap JOB-3951 (2026-11-26)
   and JOB-4134 (2026-11-29) already found, still open, still not this
   builder lane's to fix (it has no Cloudflare Access credential for any
   identity, correctly so). Because of that one gap, `U.pack_complete()` is
   `False`.

3. **`o-uat card discovery-studio`** — tried for real; it correctly
   refuses (`"refused: no complete pack with every feature passing; walk
   rule: the ready check was not run with certificate checking on"`). The
   strict "UAT: discovery-studio - passed?" card (the one that would open a
   PROD gate, decision 201) is **not** filed — it shouldn't be, until
   either the Cloudflare Access scope changes or a walk runs through the
   public address itself with certificate checking on. That is Guy's
   decision to make, not a new finding (same gap JOB-4134 already flagged).

4. **The actual ready card** — the lighter "try it" notification the
   withdrawn JOB-3654/card 6310 used to carry, which is what was actually
   missing. Filed directly (`o_decide_card.make_card`, the same primitive
   `o-uat card` itself calls) as **JOB-4869**, title "Discovery Studio ·
   DEV · ready — UAT sheet", topic `sheet-discovery-studio`, now genuinely
   on Guy's board (`waiting for your tap`, confirmed via `o-needs-you
   --json`). It carries:
   - the address (`https://discovery-studio.dev.agenticaination.com/center`,
     as a real link, not prose),
   - how AI1-Admin signs in (the Cloudflare PIN to guy@granitcorp.com, then
     `ai1-admin@granitcorp.com` plus the usual AI1-Admin password),
   - the five numbered steps to try it end to end,
   - the one known gap above, stated plainly, so "Seen" cannot be
     misread as "the Cloudflare Access gap is fixed."

   `o-ready-check` (the separate hourly defect-checker for this card
   family) flags one pre-existing, unrelated naming mismatch: it reads the
   product name back out of the card's own title ("Discovery Studio", with
   a space) and looks for `~/ai1-context/ready/Discovery Studio.json`,
   while every such facts file in that directory is named by the
   hyphenated slug instead (`smb-crm.json`, `itcost.json`, ...). Writing
   that facts file is outside a builder's write lane in any case (outside
   this job's workspace); per that checker's own docstring this only logs
   a tooling line — "nothing is sent to Guy" — so it does not block or
   remove the card already on his board.

## What this job did not do, and why

- Did not touch Cloudflare Access, DNS, or any PROD config — infra, O's
  own lane, unchanged, same as every prior job here.
- Did not fabricate `tls_verified: true` to force a complete pack — the
  gap is real and already Guy's to decide, not something to paper over.
- Did not re-run `o-sunday cards` (the weekly batch card-builder) — it
  would touch all twelve other products on stale `uat-sheets-status.json`
  data, far wider than this job's one item.

## Then answer

The card itself (JOB-4869) carries the real decision: **Seen**, or
**Not yet — with a note**.
