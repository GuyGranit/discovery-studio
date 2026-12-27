import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { customerSessionUrl } from "@/lib/pass";

const repoRoot = path.resolve(import.meta.dirname, "..");

describe("lib/pass: customerSessionUrl (JOB-4925)", () => {
  const prevHost = process.env.APP_HOSTNAME;

  afterEach(() => {
    process.env.APP_HOSTNAME = prevHost;
  });

  it("builds the full https DEV address from APP_HOSTNAME and the pass token", () => {
    process.env.APP_HOSTNAME = "discovery-studio.dev.agenticaination.com";
    expect(customerSessionUrl("tok_123")).toBe(
      "https://discovery-studio.dev.agenticaination.com/session/tok_123",
    );
  });

  it("returns null instead of a broken link when APP_HOSTNAME isn't configured", () => {
    delete process.env.APP_HOSTNAME;
    expect(customerSessionUrl("tok_123")).toBeNull();
  });
});

/**
 * /center never rendered the customer's own address, so Guy had no way to
 * hand a customer their /session/<token> link (JOB-4866's awareness gap --
 * docs/AWARENESS-GAP-JOB-4866.md). Same source-check approach as
 * tests/phone-ui.test.ts: a jsdom render can't exercise a Server Component
 * page that reads cookies(), so this checks the page/column wiring instead.
 */
describe("/center: Customer link column (JOB-4925)", () => {
  const centerPage = readFileSync(path.join(repoRoot, "app/center/page.tsx"), "utf8");
  const customerLink = readFileSync(path.join(repoRoot, "app/center/CustomerLink.tsx"), "utf8");

  it("adds a Customer link column backed by customerSessionUrl(pass.token)", () => {
    expect(centerPage).toMatch(/<th>Customer link<\/th>/);
    expect(centerPage).toMatch(/customerSessionUrl\(pass\.token\)/);
  });

  it("falls back to a visible message instead of a dead link when APP_HOSTNAME is unset", () => {
    expect(centerPage).toMatch(/APP_HOSTNAME not set/);
  });

  it("gives the customer link a copy button and an optional mailto e-mail action", () => {
    expect(customerLink).toMatch(/navigator\.clipboard\.writeText/);
    expect(customerLink).toMatch(/mailto:/);
    expect(customerLink).toMatch(/email\s*&&/);
  });
});
