import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium, type Browser, type Page } from "playwright";

/**
 * Prompt 564: a real-Chromium walk of discovery-studio's top-level screens
 * at 390x844 (phone width), wired into `npm test` so a regression fails the
 * golden loop instead of waiting for the next manual UAT walk
 * (tools/uat/phone_walk.py, which needs a live deploy and admin
 * credentials). Builds and starts a throwaway local instance against a temp
 * DATA_DIR, with its own disposable ADMIN_API_TOKEN/AI1_ADMIN_PASSWORD --
 * never real secrets, since this server only ever talks to itself.
 * DISCOVERY_AGENT_OLLAMA_URL is left unset, so the interview turn below
 * runs the deterministic offline engine (lib/interviewer.ts), not a live
 * model call.
 */

// Assigned in beforeAll via getFreePort() -- a PID-derived port can collide
// with another process already bound to it, which left `next start` dead
// on arrival with no visible error (stdio was "ignore"), so this test just
// spun for the full 30s of waitForServer before failing uninformatively.
let PORT: number;
let BASE: string;
const VIEWPORT = { width: 390, height: 844 };
const ADMIN_TOKEN = "phone-walk-test-admin-token";
const ADMIN_PASSWORD = "phone-walk-test-admin-password";
// Long enough, with no spaces, to force a table column wide if nothing
// constrains it -- the JOB-3359/JOB-6921 regression this walk guards.
const LONG_NAME = "GranitCorpIndustrialAutomationSolutionsLtd";

let server: ChildProcess;
let browser: Browser;
let dataDir: string;
let serverStderr = "";

/** Finds a currently-free TCP port by letting the OS assign one, rather
 * than guessing from process.pid (which isn't guaranteed unused). */
async function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.on("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      probe.close(() => {
        if (address && typeof address === "object") resolve(address.port);
        else reject(new Error("failed to acquire a free port"));
      });
    });
  });
}

async function waitForServer(proc: ChildProcess): Promise<void> {
  const deadline = Date.now() + 30_000;
  let lastError: unknown;
  while (Date.now() < deadline) {
    if (proc.exitCode !== null) {
      throw new Error(
        `discovery-studio server exited early (code ${proc.exitCode}) before answering ${BASE}/api/health:\n${serverStderr}`,
      );
    }
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return;
    } catch (err) {
      lastError = err;
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`discovery-studio did not become ready on ${BASE}: ${String(lastError)}\n${serverStderr}`);
}

beforeAll(async () => {
  dataDir = await mkdtemp(path.join(tmpdir(), "discovery-studio-phone-walk-"));
  const repoRoot = path.resolve(import.meta.dirname, "..");
  // Run the `next` binary directly, not through `npx`: npx spawns it as a
  // grandchild, so killing the process this test holds a handle to would
  // leave the actual server (and its bound port) running behind it.
  const nextBin = path.join(repoRoot, "node_modules", ".bin", "next");

  await new Promise<void>((resolve, reject) => {
    const build = spawn(nextBin, ["build"], { cwd: repoRoot, stdio: "inherit" });
    build.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`next build exited ${code}`))));
    build.on("error", reject);
  });

  PORT = await getFreePort();
  BASE = `http://127.0.0.1:${PORT}`;

  server = spawn(nextBin, ["start", "-p", String(PORT)], {
    cwd: repoRoot,
    env: {
      ...process.env,
      PORT: String(PORT),
      DATA_DIR: dataDir,
      ADMIN_API_TOKEN: ADMIN_TOKEN,
      AI1_ADMIN_PASSWORD: ADMIN_PASSWORD,
      DISCOVERY_AGENT_OLLAMA_URL: "",
    },
    stdio: ["ignore", "ignore", "pipe"],
  });
  server.stderr?.on("data", (chunk: Buffer) => {
    serverStderr += chunk.toString();
  });
  await waitForServer(server);

  browser = await chromium.launch();
}, 120_000);

afterAll(async () => {
  await browser?.close();
  if (server && server.pid) {
    server.kill();
  }
  if (dataDir) {
    await rm(dataDir, { recursive: true, force: true });
  }
}, 30_000);

/** The four JOB-3359 phone failure kinds, on whatever page is currently open. */
async function checkNoOverflow(page: Page, label: string): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, `${label}: page content is wider than the 390px viewport by ${overflow}px`).toBeLessThanOrEqual(1);

  const cutOffControls = await page.evaluate((vw) => {
    const bad: string[] = [];
    document.querySelectorAll("button, a").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      if (r.right > vw + 1 || r.left < -1) {
        bad.push(`${el.tagName}:${(el.textContent || "").trim().slice(0, 30)}`);
      }
    });
    return bad;
  }, VIEWPORT.width);
  expect(cutOffControls, `${label}: a button/link falls outside the 390px viewport`).toEqual([]);

  const cutOffText = await page.evaluate(() => {
    const bad: string[] = [];
    document.querySelectorAll("button, h1, h2, p, label, td, th, li").forEach((el) => {
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).whiteSpace !== "normal") {
        bad.push(el.tagName + "." + (el.className || "").toString().slice(0, 40));
      }
    });
    return bad;
  });
  expect(cutOffText, `${label}: text is cut off inside an element`).toEqual([]);

  const cutOffFields = await page.evaluate(() => {
    const bad: string[] = [];
    document.querySelectorAll("input, textarea").forEach((el) => {
      const input = el as HTMLInputElement | HTMLTextAreaElement;
      if (input.scrollWidth > input.clientWidth + 1) {
        bad.push(`${input.tagName}: value len ${(input.value || "").length}`);
      }
    });
    return bad;
  });
  expect(cutOffFields, `${label}: a field's value is cut off`).toEqual([]);
}

describe("phone width (390px): every top-level screen stays inside the viewport (Prompt 564)", () => {
  it(
    "landing page ('/')",
    async () => {
      const page = await browser.newPage({ viewport: VIEWPORT });
      await page.goto(`${BASE}/`);
      await checkNoOverflow(page, "/");
      await page.close();
    },
    20_000,
  );

  it(
    "/center sign-in form, signed out",
    async () => {
      const page = await browser.newPage({ viewport: VIEWPORT });
      await page.goto(`${BASE}/center`);
      await checkNoOverflow(page, "/center (signed out)");
      await page.close();
    },
    20_000,
  );

  it(
    "/session/<invalid token>, blocked screen",
    async () => {
      const page = await browser.newPage({ viewport: VIEWPORT });
      await page.goto(`${BASE}/session/not-a-real-token`);
      await page.waitForSelector("p[role=alert]");
      await checkNoOverflow(page, "/session/<invalid token>");
      await page.close();
    },
    20_000,
  );

  it(
    "/center signed in, with a long customer name in the table",
    async () => {
      const page = await browser.newPage({ viewport: VIEWPORT });
      await page.goto(`${BASE}/center`);
      await page.fill('input[name="email"]', "ai1-admin@granitcorp.com");
      await page.fill('input[name="password"]', ADMIN_PASSWORD);
      await Promise.all([page.waitForNavigation(), page.click('button:has-text("Sign in")')]);

      await page.fill('input[name="name"]', LONG_NAME);
      await page.fill('input[name="email"]', "phone-walk@example.test");
      await Promise.all([page.waitForNavigation(), page.click('button:has-text("Payment received")')]);

      expect(await page.content()).toContain(LONG_NAME);
      await checkNoOverflow(page, "/center (signed in, long customer name)");
      await page.close();
    },
    30_000,
  );

  it(
    "/session/<token>: started, after a turn, and ended",
    async () => {
      const issueRes = await fetch(`${BASE}/api/admin/passes`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${ADMIN_TOKEN}` },
        body: JSON.stringify({ name: "Phone Walk Customer", email: "phone-walk-2@example.test" }),
      });
      const { pass } = await issueRes.json();
      expect(pass?.token).toBeTruthy();

      const page = await browser.newPage({ viewport: VIEWPORT });
      await page.goto(`${BASE}/session/${pass.token}`);
      await page.waitForSelector("textarea");
      await checkNoOverflow(page, "/session/<token> (started)");

      await page.fill(
        "textarea",
        "Our goal is to let customers book a repair appointment online instead of calling, so front-desk staff spend less time on the phone.",
      );
      await page.click('button:has-text("Send")');
      await page.waitForTimeout(500);
      await checkNoOverflow(page, "/session/<token> (after a turn)");

      await page.click('button:has-text("End session")');
      await page.waitForSelector("text=Session ended");
      await checkNoOverflow(page, "/session/<token> (ended)");
      await page.close();
    },
    30_000,
  );
});
