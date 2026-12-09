import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { AI1_ADMIN_EMAIL } from "@/lib/admin";
import { PASS_VALIDITY_DAYS, SESSIONS_PER_PASS } from "@/lib/pricing";

const repoRoot = path.resolve(import.meta.dirname, "..");
const READY_DIR = path.join(repoRoot, "docs/awareness/ready");

/** The record ships under BOTH names its consumers look it up by — see the
 * "installs under both names" test below for why. The slug is the canonical
 * copy; the title-spelled one is what o-ready-check needs. */
const SLUG_NAME = "discovery-studio.json";
const TITLE_NAME = "Discovery Studio.json";
const FACTS = path.join(READY_DIR, TITLE_NAME);

/** The address recorded in APPS.yaml / probed green by o-fleet-probe (JOB-3948).
 * NOT discover.granitcorp.com, which has no DNS record — see
 * docs/AWARENESS-GAP-JOB-4866.md finding 1. */
const DEV_HOST = "discovery-studio.dev.agenticaination.com";

interface ReadyFacts {
  kind: string;
  address: string;
  signin: string;
  steps: string[];
  answer: string;
}

function facts(): ReadyFacts {
  return JSON.parse(readFileSync(FACTS, "utf8")) as ReadyFacts;
}

/**
 * docs/awareness/ready/ is this repo's copy of the ready facts record that
 * belongs in ~/ai1-context/ready/ — the record o_ready_card, o-ready-check,
 * o-uat-sheet and o_project_status all read to answer "where is this product,
 * how does Guy sign in, what are the steps". Discovery Studio is the one
 * product that has never had one (JOB-4866).
 *
 * The record lives outside this repo once installed, so nothing over there can
 * fail when this app changes. These tests are that missing link: they fail if
 * the record drifts from the shape o_ready_card.problems() requires, or from
 * what this app's own code actually does.
 */
describe("ready facts record (for ~/ai1-context/ready/)", () => {
  it("installs under both names its consumers look it up by", () => {
    // o_ready_card.facts() does an EXACT filename lookup, and its callers do
    // not agree on the key: o-ready-check derives the product from the card
    // title ("Discovery Studio", o-ready-check:22) while o_goal_walk.
    // product_key() and the rest of the directory use the slug. A record under
    // one name only is why `o-ready-check` reported
    //   DEFECT ... no ready facts for Discovery Studio
    // against Guy's live JOB-4869 card every hour.
    //
    // ~/ai1-context/ready/ already solves this by dual-naming: gna.json and
    // GNA-Invoices.json are byte-identical copies of one record, which is why
    // GNA-Invoices is not flagged. We follow that precedent instead of
    // patching the lookup, so installing is a plain copy of this directory.
    const slug = readFileSync(path.join(READY_DIR, SLUG_NAME));
    const title = readFileSync(path.join(READY_DIR, TITLE_NAME));
    expect(title.equals(slug)).toBe(true);
  });

  it("satisfies every rule o_ready_card.problems() enforces", () => {
    const f = facts();
    // o_ready_card.problems(): kind != "documents" -> needs an https address
    expect(f.address.startsWith("https://")).toBe(true);
    // ... a sign-in of real length that names how AI1-Admin gets in
    expect(f.signin.trim().length).toBeGreaterThanOrEqual(15);
    expect(f.signin.toLowerCase()).toContain("ai1-admin");
    // ... and at least two numbered steps
    expect(f.steps.length).toBeGreaterThanOrEqual(2);
    expect(f.answer.trim().length).toBeGreaterThan(0);
  });

  it("points at the DEV address that actually serves, not the unprovisioned PROD name", () => {
    const f = facts();
    expect(f.address).toContain(DEV_HOST);
    // discover.granitcorp.com is the intended customer name at PROD bring-up;
    // it has no DNS record today, so a ready card must never send Guy there.
    expect(f.address).not.toContain("discover.granitcorp.com");
  });

  it("names the same AI1-Admin account lib/admin.ts actually accepts", () => {
    // Decision 141: one shared master-admin identity, not a per-product login.
    // If lib/admin.ts ever changes the accepted e-mail, this record goes stale.
    expect(facts().signin).toContain(AI1_ADMIN_EMAIL);
  });

  it("only sends Guy to routes this app really serves", () => {
    const f = facts();
    const body = [f.address, ...f.steps].join("\n");
    // Every route named in the record must exist in app/.
    expect(body).toContain("/center");
    expect(body).toContain("/session/");
    // The steps must not promise screens docs/UAT_SHEET.md §7 records as never
    // built (no language picker, no served spec pack, no customer-facing terms).
    for (const absent of ["/api/spec", "/api/admin/spec", "/api/admin/internal-card"]) {
      expect(body).not.toContain(absent);
    }
  });

  it("warns that the one-time link must be copied by hand", () => {
    // /center has no copy-link button (the gap JOB-3951/JOB-4134/JOB-4866 all
    // re-found). A step that says "click copy" would strand Guy mid-walk.
    const steps = facts().steps.join("\n").toLowerCase();
    expect(steps).toContain("no copy-link button");
  });

  it("quotes the pass terms lib/pricing.ts actually issues", () => {
    // The record promises Guy "3 sessions and 30 days". Those are
    // SESSIONS_PER_PASS / PASS_VALIDITY_DAYS — if either constant moves, the
    // record is lying to him and this fails rather than drifting quietly.
    const steps = facts().steps.join("\n");
    expect(steps).toContain(`${SESSIONS_PER_PASS} sessions`);
    expect(steps).toContain(`${PASS_VALIDITY_DAYS} days`);
  });
});
