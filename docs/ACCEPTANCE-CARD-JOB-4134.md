# Discovery Studio — ready card for Guy (JOB-4134)

Closes two ledger lines that pointed at the same next step:

- AG-0643 (2026-11-09): new product, Discovery Studio, the paid
  requirements-discovery agent — delivered but never accepted.
- AG-0775 (2026-11-25): one correct DEV address by the standard DEV naming
  (`name.dev.agenticaination.com`), made to serve — JOB-3948's goal.

Both bottomed out at the same thing: a working DEV address with the
right name. That now exists and was re-checked today, not just read off
the ledger.

## The address

```
https://discovery-studio.dev.agenticaination.com
```

This is the address, by the standard naming every other product uses.
Re-probed today (2026-11-29) from outside AI1 through the egress proxy,
the same way JOB-3951 checked it three days ago: answers HTTP 200 and
redirects to Cloudflare Access's own login page — a live, DNS-resolved,
TLS-served app, not a dead name.
Evidence: `docs/uat/phone-walk-2026-11-29-JOB-4134-external/address-probe-results.json`.

`https://discover-dev.agenticaination.com` (the first address this app
answered on, 2026-11-24) still routes to the same app — either works, but
the address above is the one to use and share from now on.

`https://discover.granitcorp.com` still does not resolve at all
(`ERR_TUNNEL_CONNECTION_FAILED`). That is expected: it is the intended
**PROD** customer name (GranitCorp's own domain), reserved for PROD
bring-up on Namecheap, later — not a DEV gap, and not this card's job to
fix (a PROD step becomes its own card, per this job's own instructions).

## How to sign in

Two separate gates, in order:

1. **Cloudflare Access, in front of the whole address.** Opening the
   address prompts for a one-time PIN sent to **guy@granitcorp.com** —
   today, that is the only identity allowed through, org-wide, on this
   app. You will see "Log in to Discovery Studio DEV."
2. **AI1-Admin, for the operator console only (`/center`).** Once past
   Cloudflare Access, `/center` has its own sign-in form: e-mail
   `ai1-admin@granitcorp.com` and the one shared AI1-Admin password you
   already use on every other product (JOB-3950, decision 141) — no
   per-product password. The landing page (`/`) and a customer's
   `/session/<token>` link need only step 1, not this form.

## Steps to try it (first-use path)

As operator:

1. Open `https://discovery-studio.dev.agenticaination.com/center`, pass
   the Cloudflare one-time PIN, then sign in with AI1-Admin.
2. Fill in "Payment received — activate pass" with a customer's name and
   submit. This issues a 3-session, 30-day pass and returns a one-time
   link (`/session/<token>`).
3. Send that link to the customer (today: anyone you send it to must
   also clear the same Cloudflare gate as step 1, since it currently
   covers the whole hostname — see "known gap" below).

As the customer (opening that link):

4. The session starts automatically — no extra sign-in. Typing a
   requirement and sending it gets an answer back; "Spec coverage"
   climbs with each substantive answer.
5. "End session" when done — the only way a session ends. Shows tokens
   used, cost, and the pass's remaining sessions/budget.

Back to you:

6. `/center` now shows the updated pass: sessions remaining, budget
   remaining, cost to date.

## What was actually checked today (not just read off a doc)

- `npm test` — 33/33 passing on this branch (`HEAD` at `5af0ce3`,
  current `main`).
- `npm run build` — builds clean (`output: "standalone"`).
- Full phone-size (390×844) walk of the first-use path above, run
  against a local instance built from this exact code: **48/48 checks
  passed, 0 failures** (landing → AI1-Admin sign-in → activate pass →
  customer session, two interview turns → end session summary).
  `docs/uat/phone-walk-2026-11-29-JOB-4134/results.json` and screenshots.
- The public address itself, from outside AI1: answers and reaches the
  Cloudflare Access login (above). This job has no Cloudflare Access
  credential for guy@granitcorp.com — correctly so, that is yours — so it
  could not carry a session through the public address past that login
  screen; the walk above is the same code, run locally, to prove there is
  no regression behind the gate.

## Known gap — not fixed by this card, needs your decision

Cloudflare Access currently gates the **entire hostname**, including the
plain landing page and every `/session/<token>` link — not just
`/center` as the app's own code assumes (`lib/admin.ts`,
`docs/UAT_MANUAL.md`). Practically: today, only guy@granitcorp.com can
open this address at all, including a real customer's pass link. That is
fine for you accepting this card yourself, but it blocks a real customer
from ever reaching their session on DEV. JOB-3951 already raised this and
it needs a decision from you (widen the Access scope to exclude
`/session/*`, or something else) before a non-Guy customer can use a pass
link here — tracked separately, not part of closing out AG-0643 /
AG-0775.

## Then answer

Seen, or write what to change.
