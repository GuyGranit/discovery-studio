# Discovery Studio — the card reached Guy; the standing rule did not (JOB-4866)

Prompt 335 asked for three things: walk it as a clean user on DEV, write the
`o-uat pack --ready`, and file the ready card with the address, the AI1-Admin
sign-in and the numbered steps. **All three were already done** by this
branch's first commit (`1057a97`) and are re-verified live below.

What was *not* done is the standing rule (INT-0123 goal 2): a tile with a
**true status dot**, and **O's awareness**. This job checked both for real
instead of assuming them, and both fail. The checks also turned up why the
"Cloudflare Access gates everything" gap keeps coming back — it is not only an
Access-scope problem.

Everything below was verified by running the real tools, not by reading docs.

## Re-verified: the prompt's own three asks are done

| Ask | Check run | Result |
|---|---|---|
| The pack exists | `o-uat status discovery-studio` | `{"pack": true, "build_id": "899c0b0", "complete": false}` |
| …why not complete | `o_uat.ready_problems(pack)` | `['the ready check was not run with certificate checking on']` — `tls_verified: false`, because the walk ran on loopback. `rule_problems` is `[]`. Honest, unchanged. |
| The card is on Guy's board | `o-needs-you --json` | `JOB-4869`, section **`tap`**, number 11635, since 2026-12-09T11:10:21Z |
| The card carries address + AI1-Admin sign-in + numbered steps | read `~/ledger/review/JOB-4869-…md` | Yes — a real link to `/center`, the Cloudflare PIN then `ai1-admin@granitcorp.com`, and Steps 1–5 |

So "delivered is not done" is answered for the card itself. The rest of this
document is the part that is still not done.

## Finding 1 — the tile's status dot is gray, and its link is dead

Standing rule half (a) is "a tile on Tiles **with a true status dot**". The
tile exists, and the dot is not true.

```
$ python3 -c "import sys; sys.path.insert(0,'/home/o/apps/o-center'); \
              from app import tiles_adapter; ..."
discovery-studio | Discovery Studio | [('dev', 'discover.granitcorp.com', None)]
```

`live=None` renders **gray** — `templates/tiles.html:40`, legend "gray = no such
environment, or not checked". The chain:

1. Tiles builds its list from `ai1-context/portfolio/PORTFOLIO.yaml`, whose
   `environments` come verbatim from **`ai1-context/portfolio/PATHS.yaml:277`**:
   `{dev: "https://discover.granitcorp.com/", prod: "", …}`.
2. The dot is looked up by **hostname** against the last ~8 h of
   `~/ledger/fleet/probe.jsonl`.
3. `o-fleet-probe` only probes hostnames listed under `apps:` →
   `public_hostnames` in `APPS.yaml`. For this product that is
   **`discovery-studio.dev.agenticaination.com`** (`APPS.yaml:382`) — which
   probes **green** (302 → 200, "Sign in ・ Cloudflare Access").
4. `discover.granitcorp.com` is therefore never probed. Its last row is from
   **2026-11-24**, and it was a *failure* (`502`, no DNS record) — long outside
   the read window.

**JOB-3948 (INT-0106 goal 1) renamed the address in `APPS.yaml` but never
updated `PATHS.yaml`.** The result: the one address that works is not on the
Tiles page at all, and the address the tile *does* link to has no DNS record.

This is almost certainly where this job's own prompt got "Discovery Studio
exists at https://discover.granitcorp.com/" — the premise was read off the
stale tile.

**Fix (out of this lane — `ai1-context` is not a builder's to write):** one line.

```yaml
# ai1-context/portfolio/PATHS.yaml:277
  discovery-studio:
    environments: {dev: "https://discovery-studio.dev.agenticaination.com/", prod: "", expect_title: "Discovery Studio"}
```

then `o-portfolio refresh`. The Tiles app needs no change. While there,
`prod_definition` on line 282 still reads "its repository has no commit and its
address was never opened from outside" — both false since JOB-3948.

Same class, same cause, 7 other gray dots: `prebeta.daymory.app`, gna dev,
`granitcorp.com`, itcost prod, lianavale dev, smb-crm prod, tmo dev. Their
PATHS/PORTFOLIO hostnames are not among the 41 that `o-fleet-probe` probes.
Worth one sweep rather than seven one-line fixes.

## Finding 2 — Discovery Studio is the only product with no awareness record

Standing rule half (b) is "O's awareness: O knows what it is, where it stands,
its details, and can act on it". The structured form of that is
`~/ai1-context/ready/<product>.json` — address, sign-in, numbered steps. It is
what `o_ready_card`, `o-ready-check`, `o-uat-sheet`, `o_project_status` and
`o-ready-walk` all read.

**19 products have one. Discovery Studio has none.** So:

```
$ o-ready-check
DEFECT JOB-4869-discovery-studio-dev-ready-uat-sheet.md: no ready facts for Discovery Studio (address, sign-in, steps)
ready-check: 2 ready card(s), 1 defect(s)
```

The card now on Guy's board is flagged defective every hour by O's own hourly
checker, and `o_project_status` / `o-uat-sheet` have nothing to say about this
product.

**This repo now carries the record**, written and validated against the real
tool rather than by eye:

- `docs/awareness/ready/discovery-studio.json` and
  `docs/awareness/ready/Discovery Studio.json` — byte-identical copies, one per
  lookup key its consumers use (see the install note below)
- `tests/awareness.test.ts` — 7 tests that fail if it drifts from
  `lib/admin.ts`'s accepted AI1-Admin e-mail, from `lib/pricing.ts`'s
  3-sessions/30-days pass terms, or from the routes `app/` really serves
  (mutation-checked: corrupting the address, the sign-in e-mail or the session
  count fails 3 of them)

Re-verified against the real tool with the live address check on (no
`check_address=False`, no pytest short-circuit), under **both** lookup keys:

```
$ O_READY_DIR=$PWD/docs/awareness/ready python3 -c "… o_ready_card.problems(key)"
'Discovery Studio'     problems -> []
'discovery-studio'     problems -> []
$ … o_ready_card.address_ok('https://discovery-studio.dev.agenticaination.com/center')
True | answers 200
```

**Install (out of lane):** copy **both** files to `~/ai1-context/ready/` — but
read Finding 3 first, because installing them has a side effect.

Why both, and why no code change: `o_ready_card.facts()` does an **exact**
filename lookup, and its callers do not agree on the key. `o-ready-check`
derives the product from the **card title** (`o-ready-check:22`, stripped), so
for JOB-4869 it looks up `Discovery Studio.json`, with a space;
`o_goal_walk.product_key()` and most of the directory use the slug. An earlier
draft of this finding concluded the slug was "the right file name" and asked for
a slugify fallback in `o_ready_card.facts()`. That was wrong: the fleet has
already settled this question the other way. `~/ai1-context/ready/gna.json` and
`GNA-Invoices.json` are **byte-identical copies of one record** (sha256
`c7f27fdb41f3…` both) — which is exactly why GNA-Invoices is not flagged hourly
and Discovery Studio was. Dual-naming is the established pattern, so this needs
no change to `o_ready_card.py` at all: installing is a plain copy of the
directory. The duplication is held byte-identical by a test rather than by
discipline (`tests/awareness.test.ts`, "installs under both names its consumers
look it up by"; mutation-checked — corrupting one copy fails it).

## Finding 3 — the ready-card gate does not apply to this product, which is why the card got through

This is the one that matters most, and it is INT-0106 goal 2 recurring: *"find
out how the ready card could say 'walked and passed' when the address does not
open from outside."*

`o_board_rule.walked()` decides whether a ready card may sit on Guy's board:

```python
_gp = _gw.gate_problems(title.split("·", 1)[0]) if "·" in title else None
if _gp is not None:
    return not _gp           # Prompt 369: every goal, AI1-Admin, PC and phone
```

`gate_problems` returns `None` for "not a screen product, rule does not apply".
And it decides *screen product* by looking for a ready facts record or a
goal-walk spec — **the two things Finding 2 just showed are missing**:

```
gate_problems('Discovery Studio')  -> None     # rule does not apply
gate_problems('GNA-Invoices')      -> []       # rule applies, and passes
gate_problems('itcost')            -> []       # rule applies, and passes
```

With `None`, `walked()` falls through to a topic check and JOB-4869's topic
`sheet-discovery-studio` starts with `sheet-`, so `walked()` returns `True`.

**JOB-4869 is on Guy's board because Discovery Studio is invisible to the
Prompt 369 gate.** Not because it cleared it.

And the consequence runs the other way too. Install the Finding 2 record on its
own and `is_ui_product` becomes true, `gate_problems` starts returning real
problems, `walked()` flips to `False` — and **the card is pulled off Guy's
board**, undoing this job's deliverable. So the record must not be installed
quietly; it has to be installed together with a decision about the gate.

### Why no honest goal-walk spec can be written today

The gate wants `~/ai1-context/goalwalk/discovery-studio.json`: every goal of
the product's intake, checked on the running DEV site, signed in as AI1-Admin,
at PC and phone size. **This job deliberately did not write one**, because
every version of it available today would be dishonest:

- **The site cannot be reached.** Cloudflare Access gates the whole DEV
  hostname, scoped to `guy@granitcorp.com`. This lane holds no Access
  credential for any identity (correctly). A spec pointed at the real address
  fails at the PIN wall, every goal, every viewport.
- **The customer half cannot be expressed.** The walker's step vocabulary is
  `goto` / `click` / `fill` / `expect_*`. A customer session needs a one-time
  `/session/<token>` minted per run, and `/center` still has no copy-link
  button. Steps 3–4 of the card are unreachable to it.
- **Several goals are not in the shipped app.** `verify()` accepts `excluded`
  goals given a reason — so a spec could be made to "pass" by excluding most of
  INT-0037. That is precisely the defect INT-0106 goal 2 named, rebuilt on
  purpose. Not done.

### What the goals actually rest on

Checking INT-0037's six "met" goals against this repository (`git cat-file`,
`git merge-base --is-ancestor <sha> main`):

| Goal | Cited artifact | In `main`? |
|---|---|---|
| 1 Pass model and controls | `c051ffd` | **yes** |
| 2 Customer access and isolation (Access PIN per customer, one tenant each, Hebrew/English RTL, retention + delete) | `10de597` on `feature/JOB-2719` | **not in the repo at all** |
| 3 Interviewer agent | `eacf36d` | commit exists, **not an ancestor of `main`** — but its named files (`lib/interviewer*.ts`, `lib/spec.ts`) *are* in the tree, so this one landed under a squash merge |
| 4 Spec pack and Guy's card | `e9f8d9e` | **not in the repo at all** |
| 5 First-meeting notes / transcript | `961fdb34` | **not in the repo at all** |
| 6 Terms and UAT | `530c87c` | **yes** |

Goal 3 shows an unreachable SHA alone proves nothing — squash merges break
them. So the files were checked directly. Goal 2's entire named artifact —
`lib/access.ts`, `lib/tenant.ts`, `lib/session.ts`, `tests/isolation.test.ts`,
`tests/api.test.ts` — **is absent from the tree**, and nothing under `app/` or
`lib/` mentions tenants, retention or transcripts. That matches, independently,
`docs/UAT_SHEET.md` §7's long-standing gap list: no Hebrew/RTL picker, no spec
pack route, no customer-facing terms.

**This reframes the recurring gap.** JOB-3951, JOB-4134 and JOB-4866 have all
reported "Cloudflare Access gates the whole hostname" as an Access-scope
problem for O's infra lane to fix. It is also a missing-code problem: goal 2's
**per-customer** Access/PIN/tenant layer was never merged, so the blanket
Access application in front of the hostname is the *only* access control that
exists. Widening the Access scope would let a customer reach the app — and land
them in a product with no tenant isolation. The two have to be fixed in that
order.

## What this job changed, and what it did not

Changed, in this repo only:

- `docs/awareness/ready/discovery-studio.json` + `Discovery Studio.json` — the
  missing awareness record, under both keys its consumers look it up by
- `tests/awareness.test.ts` — 7 tests keeping it true to the code
- this document, and the `docs/UAT_SHEET.md` §1 correction

Not changed, and why:

- **Nothing in `~/ai1-context`, `~/ledger` or PROD.** Findings 1 and 2 both fix
  outside a builder's write lane. They are routed as tooling lines, with the
  exact edit written out above.
- **Guy's card was not touched.** It is on his board, it carries what Prompt 335
  asked for, and pulling or re-filing it to fix a gate mechanism would cost him
  a tap and tell him nothing.
- **No second card.** `o-needs-you` already shows 57 decisions that never
  reached him (NEED-0121). Findings 1–3 are O's and the lanes' work, not a
  decision he has to make — except the one he already holds: the Cloudflare
  Access scope, now with a second half attached to it.
- **No goal-walk spec**, for the three reasons above.
- **No re-run of the clean-user walk.** `1057a97` ran it 2026-12-09 on this
  exact code (11/11 checks, all four `READY_STEPS`, screenshots in
  `docs/uat/ready-walk-2026-12-09-JOB-4866/`) and the pack is current at build
  `899c0b0`. A second near-identical loopback walk would add no evidence; the
  walk that *is* missing is the one through the public address, which needs the
  Access decision.

## The standing rule, scored honestly

| | Required | Today |
|---|---|---|
| (a) | a tile on Tiles with a **true status dot** | tile exists; dot **gray/never checked**, link **dead** — Finding 1 |
| (b) | O's awareness: what it is, where it stands, its details, actionable | **no awareness record at all** — Finding 2; record now written here, install blocked on Finding 3 |

By the rule's own words — "a thing without both is not done" — Discovery Studio
is not done, and now it is visible *why*, with the fix for each half written
out.
