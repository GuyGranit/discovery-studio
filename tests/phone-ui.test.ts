import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(import.meta.dirname, "..");

/**
 * Guards the phone-size fixes from the JOB-3359 UAT walk: tap targets must
 * stay at least 44px tall, and the /center customers table must not be able
 * to blow out a 390px viewport. These are layout/CSS facts a jsdom-based
 * render can't observe (jsdom doesn't run real layout), so this checks the
 * stylesheet's source instead -- same approach as tests/deploy.test.ts for
 * docker-compose.yml. The actual visual/behavioral check is
 * tools/uat/phone_walk.py, a real-Chromium walk at 390x844.
 */
describe("phone-size CSS invariants (JOB-3359)", () => {
  const css = readFileSync(path.join(repoRoot, "app/globals.css"), "utf8");

  it("app/layout.tsx imports the global stylesheet", () => {
    const layout = readFileSync(path.join(repoRoot, "app/layout.tsx"), "utf8");
    expect(layout).toMatch(/import\s+["']\.\/globals\.css["']/);
  });

  it("gives every input/button/textarea a >=44px tap target", () => {
    expect(css).toMatch(/min-height:\s*44px/);
  });

  it("breaks long words in table cells instead of letting them force the table wide", () => {
    expect(css).toMatch(/word-break:\s*break-word/);
  });

  it("wraps the customers table in a locally-scrollable container", () => {
    expect(css).toMatch(/\.table-scroll\s*\{[^}]*overflow-x:\s*auto/);
    const centerPage = readFileSync(path.join(repoRoot, "app/center/page.tsx"), "utf8");
    expect(centerPage).toMatch(/className="table-scroll"/);
  });

  it("gives table columns a floor so auto-layout can't use word-break to shrink ordinary words to one letter per line (JOB-4924)", () => {
    // table-layout: auto alone is not enough: word-break: break-word lets a
    // column shrink to a single character's width, so auto-layout happily
    // satisfies width: 100% by breaking every word instead of widening the
    // table into .table-scroll's own overflow-x: auto, as confirmed by a
    // real 390px walk (docs/uat/ready-walk-2026-12-09-JOB-4866/
    // 04-center-after-activate.png broke "Discovery"/"Walker"/"Sessions"
    // one letter per line). A min-width floor forces auto-layout to size
    // columns from content first, so break-word only fires on a token that
    // truly can't fit a column on its own -- the one case JOB-3359 wrote it
    // for.
    const tableRule = css.match(/\btable\s*\{[^}]*\}/);
    expect(tableRule?.[0]).toMatch(/table-layout:\s*auto/);
    expect(tableRule?.[0]).toMatch(/min-width:\s*\d+px/);
  });
});
