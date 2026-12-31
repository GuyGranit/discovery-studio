import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import packageJson from "../package.json";

/**
 * Fable's R57 build-identity ask: GET /version must report the version and
 * short commit id of the actual deployed build, not a hard-coded constant.
 * This asks git directly for HEAD's own short id and requires the route to
 * match it exactly -- a hard-coded string only passes this by luck (and
 * fails the moment HEAD moves, which it already has many times in this
 * repo's history).
 */
describe("GET /version", () => {
  it("reports the real package version and the real short commit id of HEAD", async () => {
    const expectedCommit = execFileSync("git", ["rev-parse", "--short", "HEAD"], {
      encoding: "utf8",
    }).trim();

    const route = await import("@/app/version/route");
    const res = await route.GET();
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.version).toBe(packageJson.version);
    expect(body.commit).toBe(expectedCommit);
    expect(body.commit).not.toBe("unknown");
  });

  it("shows the same version and commit in the page footer", async () => {
    const { Footer } = await import("@/components/Footer");
    const { buildInfo } = await import("@/lib/build-info");
    const { renderToStaticMarkup } = await import("react-dom/server");

    const html = renderToStaticMarkup(Footer());
    expect(html).toContain(buildInfo.version);
    expect(html).toContain(buildInfo.commit);
  });
});
