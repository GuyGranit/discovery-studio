#!/usr/bin/env python3
"""JOB-4866: a clean-user "ready" walk of discovery-studio (Prompt 259 B1 / o_uat.READY_STEPS).

Builds on tools/uat/phone_walk.py's same selectors but (a) starts its results
with a "First use: ..." step, (b) times every page load (`load_s`), and (c)
produces the four named ready steps o_uat.READY_STEPS["discovery-studio"]
needs: "signed in", "created the first discovery", "saw the result",
"signed out and back in and found it" -- each with a pass/fail result and a
screenshot file. Writes results.json, ready.json, accounts.json beside the
screenshots in --out-dir, the shape o-uat pack/--ready expects.

The one customer record this walk creates uses the item's fixed UAT account
address (uat-discovery-studio@uat.invalid, o_uat.fixed_uat_account) rather
than a throwaway address, per the account-hygiene walk rule (JOB-3953).
"""
from __future__ import annotations

import argparse
import json
import os
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

PHONE_VIEWPORT = {"width": 390, "height": 844}
FIXED_EMAIL = "uat-discovery-studio@uat.invalid"
FIXED_NAME = "UAT Discovery Studio Walker"


class Walk:
    def __init__(self, page, out: Path):
        self.page = page
        self.out = out
        self.results: list[dict] = []
        self.ready_steps: list[dict] = []
        self.step_no = 0

    def shot(self, name: str) -> str:
        self.step_no += 1
        fname = f"{self.step_no:02d}-{name}.png"
        path = self.out / fname
        self.page.screenshot(path=str(path), full_page=True)
        # o_uat.ready_problems resolves a ready step's screenshot as a plain
        # path from the CALLER's cwd (typically the repo root, not --out-dir)
        # -- an absolute path here is the only form that resolves either way.
        return str(path.resolve())

    def add(self, feature: str, ok: bool, note: str = "", screenshot: str = "", load_s: float | None = None) -> None:
        r = {"feature": feature, "result": "pass" if ok else "fail", "note": str(note)[:300], "screenshot": screenshot}
        if load_s is not None:
            r["load_s"] = round(load_s, 3)
        self.results.append(r)

    def ready(self, name: str, ok: bool, screenshot: str, note: str = "") -> None:
        self.ready_steps.append({"name": name, "result": "pass" if ok else "fail", "screenshot": screenshot, "note": str(note)[:300]})

    def goto(self, url: str):
        t0 = time.time()
        r = self.page.goto(url)
        return r, time.time() - t0


def run(base_url: str, out_dir: str, admin_token: str, admin_password: str) -> dict:
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    base = base_url.rstrip("/")

    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            ctx = browser.new_context(viewport=PHONE_VIEWPORT, is_mobile=True, has_touch=True)
            page = ctx.new_page()
            w = Walk(page, out)

            # ---- First use: an empty account, the landing page ----
            r, dt = w.goto(base + "/")
            shot = w.shot("landing")
            w.add("First use: the landing page opens on a clean account", r.status == 200, f"status {r.status}", shot, dt)

            # ---- /center: AI1-Admin sign-in form ----
            r, dt = w.goto(base + "/center")
            shot = w.shot("center-signin")
            w.add("Step: /center shows the AI1-Admin sign-in form", r.status == 200, f"status {r.status}", shot, dt)

            page.fill('input[name="email"]', "ai1-admin@granitcorp.com")
            page.fill('input[name="password"]', admin_password)
            t0 = time.time()
            with page.expect_navigation():
                page.click('button:has-text("Sign in")')
            dt = time.time() - t0
            shot = w.shot("center-signed-in")
            signed_in_ok = "error=1" not in page.url
            w.add("Step: AI1-Admin sign-in succeeds, no error shown", signed_in_ok, page.url, shot, dt)
            w.ready("signed in", signed_in_ok, shot, page.url)

            # ---- Payment received -- activate pass, for the fixed UAT account ----
            page.fill('input[name="name"]', FIXED_NAME)
            page.fill('input[name="email"]', FIXED_EMAIL)
            t0 = time.time()
            with page.expect_navigation():
                page.click('button:has-text("Payment received")')
            dt = time.time() - t0
            shot = w.shot("center-after-activate")
            body = page.content()
            activate_ok = "/center" in page.url and FIXED_NAME in body
            w.add("Step: activating a pass for the fixed UAT account succeeds", activate_ok, page.url, shot, dt)

            # /center has no "copy the one-time link" button yet (a pre-existing
            # gap, not introduced here) -- resolve the token the same way a real
            # backend script would, purely to continue onto the customer screens.
            customers_resp = page.request.get(
                base + "/api/admin/customers",
                headers={"authorization": f"Bearer {admin_token}"},
            ).json()
            overview = next((o for o in customers_resp["customers"] if o["customer"]["name"] == FIXED_NAME), None)
            token = overview["passes"][0]["token"] if overview else None
            w.add("Step: the issued pass's one-time token is resolvable via the admin API", token is not None, "")

            discovery_ok = False
            result_ok = False
            session_shot = ""
            ended_shot = ""
            if token:
                # ---- The customer opens the one-time link: the first discovery starts ----
                r, dt = w.goto(f"{base}/session/{token}")
                page.wait_for_timeout(300)
                session_shot = w.shot("session-start")
                w.add("Step: /session/<token> opens, the first discovery session starts", r.status == 200, f"status {r.status}", session_shot, dt)

                page.fill(
                    "textarea",
                    "Our goal is to let customers book a repair appointment online "
                    "instead of calling, so front-desk staff spend less time on the phone.",
                )
                page.click('button:has-text("Send")')
                page.wait_for_timeout(500)
                w.shot("session-turn-1")

                page.fill(
                    "textarea",
                    "The users are our front-desk staff and walk-in customers, "
                    "about 10 staff and a few hundred customers a month.",
                )
                page.click('button:has-text("Send")')
                page.wait_for_timeout(500)
                turn2_shot = w.shot("session-turn-2")
                body2 = page.content()
                import re as _re
                _m = _re.search(r"Spec coverage:\s*(\d+)%", body2)
                discovery_ok = bool(_m) and int(_m.group(1)) > 0
                w.add("Step: the discovery conversation records two answered turns", discovery_ok, "", turn2_shot)
                w.ready("created the first discovery", discovery_ok, turn2_shot)

                # ---- End session: see the result ----
                with page.expect_response(lambda resp: "/api/session/end" in resp.url):
                    page.click('button:has-text("End session")')
                page.wait_for_timeout(300)
                ended_shot = w.shot("session-ended")
                ended_body = page.content()
                result_ok = "Session ended" in ended_body and "Tokens used" in ended_body
                w.add("Step: ending the session shows a token/cost result", result_ok, "", ended_shot)
                w.ready("saw the result", result_ok, ended_shot, ended_body[:200])

            # ---- Back to /center: sign out, sign back in, find the pass again ----
            r, dt = w.goto(base + "/center")
            w.add("Step: /center reachable again before sign-out", r.status == 200, f"status {r.status}", "", dt)

            t0 = time.time()
            with page.expect_navigation():
                page.click('button:has-text("Sign out")')
            dt = time.time() - t0
            signout_shot = w.shot("center-signed-out")
            signed_out_ok = "AI1-Admin sign-in" in page.content()
            w.add("Step: signing out returns to the AI1-Admin sign-in form", signed_out_ok, "", signout_shot, dt)

            page.fill('input[name="email"]', "ai1-admin@granitcorp.com")
            page.fill('input[name="password"]', admin_password)
            t0 = time.time()
            with page.expect_navigation():
                page.click('button:has-text("Sign in")')
            dt = time.time() - t0
            resignin_shot = w.shot("center-signed-in-again")
            final_body = page.content()
            found_again_ok = FIXED_NAME in final_body and "active" in final_body
            w.add("Step: signing back in shows the console again, no error", "error=1" not in page.url, page.url, resignin_shot, dt)
            w.ready("signed out and back in and found it", found_again_ok, resignin_shot, "pass state shown: " + ("active" if "active" in final_body else "not found"))

            (out / "results.json").write_text(json.dumps(w.results, ensure_ascii=False, indent=1))
            ready_doc = {
                "clean_account": True,   # the one customer created uses this item's fixed UAT address, never a throwaway one (see accounts.json)
                "tls_verified": False,   # honest: this walk ran on a local build on loopback (plain HTTP), not through the public HTTPS address -- see the job's writeup for why
                "via_screens": True,     # every step above is a real click/fill through the rendered screens; only the one-time token fetch uses the admin API, a pre-existing gap (no "copy link" button) also noted by JOB-3951/JOB-4134
                "steps": w.ready_steps,
            }
            (out / "ready.json").write_text(json.dumps(ready_doc, ensure_ascii=False, indent=1))
            (out / "accounts.json").write_text(json.dumps([{"email": FIXED_EMAIL, "fixed": True}], ensure_ascii=False, indent=1))
            return {"results": w.results, "ready": ready_doc}
        finally:
            browser.close()


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base-url", required=True)
    ap.add_argument("--out-dir", required=True)
    ap.add_argument("--admin-token", default=os.environ.get("ADMIN_API_TOKEN", ""))
    ap.add_argument("--admin-password", default=os.environ.get("AI1_ADMIN_PASSWORD", ""))
    a = ap.parse_args()
    if not a.admin_token or not a.admin_password:
        print("needs --admin-token/ADMIN_API_TOKEN and --admin-password/AI1_ADMIN_PASSWORD")
        return 3
    out = run(a.base_url, a.out_dir, a.admin_token, a.admin_password)
    n_fail = sum(1 for r in out["results"] if r["result"] == "fail")
    n_ready_fail = sum(1 for r in out["ready"]["steps"] if r["result"] == "fail")
    print(f"ready walk: {len(out['results']) - n_fail} pass, {n_fail} fail of {len(out['results'])} results; "
          f"{len(out['ready']['steps']) - n_ready_fail} / {len(out['ready']['steps'])} ready steps passed")
    return 0 if not n_fail and not n_ready_fail else 1


if __name__ == "__main__":
    raise SystemExit(main())
