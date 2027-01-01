import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { interpretMessageResponse } from "@/lib/session-client";

const repoRoot = path.resolve(import.meta.dirname, "..");

/**
 * Prompt 564: every list/detail screen must show a plain-language message
 * (no stack trace, no raw JSON, no "undefined") for the empty-list and
 * server-error cases. A jsdom render can't exercise /center (a Server
 * Component that reads cookies()) or a real fetch failure in
 * components/SessionClient.tsx, so this follows the same source-check
 * approach as tests/customer-link.test.ts and tests/phone-ui.test.ts for the
 * parts that can't be rendered, plus direct checks for the parts that can.
 */
describe("/center: empty customers list (Prompt 564)", () => {
  const centerPage = readFileSync(path.join(repoRoot, "app/center/page.tsx"), "utf8");

  it("shows a plain-language message instead of a bare table when there are no customers yet", () => {
    expect(centerPage).toMatch(/overviews\.length === 0/);
    expect(centerPage).toMatch(/No customers yet\./);
  });

  it("never lets the zero-customers case fall through to an empty <tbody> with no message", () => {
    // The ternary's "no customers" branch must render before the table,
    // not alongside it -- otherwise both a message and a headers-only,
    // row-less table would show at once.
    const section = centerPage.match(/<h2>Customers<\/h2>[\s\S]*?<\/section>/)?.[0] ?? "";
    expect(section).toMatch(/overviews\.length === 0 \? \(\s*<p>No customers yet\./);
  });
});

describe("components/SessionClient.tsx: plain-language errors on fetch/parse failure (Prompt 564)", () => {
  const sessionClient = readFileSync(path.join(repoRoot, "components/SessionClient.tsx"), "utf8");

  it("catches a failed session-start fetch (network drop or a non-JSON 500) instead of leaving the customer stuck on 'Starting your session…' forever", () => {
    const startEffect = sessionClient.match(/useEffect\(\(\) => \{[\s\S]*?\}, \[token\]\);/)?.[0] ?? "";
    expect(startEffect).toMatch(/\.catch\(/);
    expect(sessionClient).toMatch(/STARTUP_ERROR_MESSAGE\s*=\s*"[^"]+"/);
  });

  it("catches a failed send (network drop or a non-JSON error) and shows a plain message instead of silently dropping the turn", () => {
    const sendMessage = sessionClient.match(/async function sendMessage\(\)[\s\S]*?\n  \}/)?.[0] ?? "";
    expect(sendMessage).toMatch(/try \{/);
    expect(sendMessage).toMatch(/catch[\s\S]*SEND_ERROR_MESSAGE/);
  });

  it("catches a failed end-session call and validates the response shape before rendering it, instead of crashing on ended.costUsd.toFixed when costUsd is undefined", () => {
    const endSession = sessionClient.match(/async function endSession\(\)[\s\S]*?\n  \}/)?.[0] ?? "";
    expect(endSession).toMatch(/try \{/);
    expect(endSession).toMatch(/typeof body\.tokensUsed !== "number"/);
    expect(endSession).toMatch(/typeof body\.costUsd !== "number"/);
    expect(endSession).toMatch(/catch[\s\S]*END_ERROR_MESSAGE/);
  });

  it("every error path sets a plain string, never forwarding a raw error object or leaving the message undefined", () => {
    expect(sessionClient).not.toMatch(/setBlocked\(err/);
    expect(sessionClient).not.toMatch(/setSendError\(err/);
  });
});

/**
 * The pure function interpretMessageResponse already covers the
 * server-returned-an-error-body case (JOB-3405); this guards the same
 * plain-language guarantee the rest of this file checks at the source
 * level for the fetch-itself-failed case.
 */
describe("interpretMessageResponse: plain-language guarantee (Prompt 564)", () => {
  it("never produces an 'ok' result with an undefined reply when the server sent an error", () => {
    const result = interpretMessageResponse({ error: "session already ended" });
    expect(result.ok).toBe(false);
    expect(result.error).toBe("session already ended");
    expect(result.error).not.toMatch(/undefined|\[object Object\]/);
  });
});
