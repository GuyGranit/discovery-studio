import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(import.meta.dirname, "..");

function listTsxFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...listTsxFiles(full));
    } else if (entry.endsWith(".tsx")) {
      out.push(full);
    }
  }
  return out;
}

// The app's real screens: every page under app/ plus the client components
// they render. app/api/**/route.ts and lib/**/*.ts are server-only, not
// screens, and aren't .tsx anyway.
const screenFiles = [
  ...listTsxFiles(path.join(repoRoot, "app")),
  ...listTsxFiles(path.join(repoRoot, "components")),
];

function hasAriaLabel(attrs: string): boolean {
  return /\baria-label\s*=|\baria-labelledby\s*=/.test(attrs);
}

function hasVisibleText(inner: string): boolean {
  const withoutTags = inner.replace(/<[^>]+>/g, " ");
  // Plain JSX text sitting outside any `{}` expression, e.g. `Sign in`.
  const outsideBraces = withoutTags.replace(/\{[^{}]*\}/g, " ");
  if (/[A-Za-z]/.test(outsideBraces)) return true;
  // Text produced by a JS expression, e.g. `{copied ? "Copied!" : "Copy link"}`.
  // Only literal strings count -- a bare variable like `{pass?.state}` doesn't
  // give a reader anything to read.
  const literals = [...withoutTags.matchAll(/["'`]([^"'`]*)["'`]/g)].map((m) => m[1]);
  return literals.some((s) => /[A-Za-z]/.test(s));
}

/**
 * Prompt 564: every button, link and input on the app's real screens must
 * have a visible label or an accessible name -- a placeholder alone doesn't
 * count, since it disappears the moment the field has a value and isn't a
 * dependable accessible-name source across assistive tech.
 *
 * This is a source-level check, same approach as tests/phone-ui.test.ts:
 * vitest.config.mts runs environment: "node" (no jsdom/RTL in this project),
 * so there's nothing to render -- this parses the JSX source text instead.
 * `=>` is replaced with `==` first so an inline arrow-function handler (e.g.
 * `onChange={(e) => ...}`) can't be mistaken for the end of a tag.
 */
describe("every button/link/input has a visible label or accessible name (Prompt 564)", () => {
  for (const file of screenFiles) {
    const rel = path.relative(repoRoot, file);
    const src = readFileSync(file, "utf8").replace(/=>/g, "==");

    const labelRanges = [...src.matchAll(/<label\b[^>]*>([\s\S]*?)<\/label>/g)].map((m) => ({
      start: m.index,
      end: m.index + m[0].length,
      text: m[1],
    }));

    function labelledByWrapper(index: number): boolean | null {
      const range = labelRanges.find((r) => index >= r.start && index < r.end);
      if (!range) return null;
      const withoutControls = range.text
        .replace(/<input\b[^>]*\/?>/g, " ")
        .replace(/<textarea\b[^>]*>[\s\S]*?<\/textarea>/g, " ")
        .replace(/<textarea\b[^>]*\/>/g, " ")
        .replace(/<select\b[^>]*>[\s\S]*?<\/select>/g, " ");
      return hasVisibleText(withoutControls);
    }

    for (const m of src.matchAll(/<(input|textarea|select)\b([^>]*)\/?>/g)) {
      const [full, tagName, attrs] = m;
      const index = m.index;
      it(`${rel}: <${tagName}> at offset ${index} has a label or accessible name`, () => {
        const labelled = labelledByWrapper(index) === true || hasAriaLabel(attrs);
        expect(labelled, `${full.trim().slice(0, 80)} (in ${rel}) has neither a wrapping <label> with text nor aria-label/aria-labelledby`).toBe(
          true,
        );
      });
    }

    for (const tagName of ["button", "a"]) {
      for (const m of src.matchAll(new RegExp(`<${tagName}\\b([^>]*)>([\\s\\S]*?)<\\/${tagName}>`, "g"))) {
        const [full, attrs, inner] = m;
        const index = m.index;
        it(`${rel}: <${tagName}> at offset ${index} has a label or accessible name`, () => {
          const labelled = hasAriaLabel(attrs) || hasVisibleText(inner);
          expect(labelled, `${full.trim().slice(0, 80)} (in ${rel}) has no visible text and no aria-label`).toBe(true);
        });
      }
    }
  }

  it("found at least one control on the app's screens, so this suite isn't silently checking nothing", () => {
    const anyControls = screenFiles.some((file) => {
      const src = readFileSync(file, "utf8");
      return /<(button|a|input|textarea|select)\b/.test(src);
    });
    expect(anyControls).toBe(true);
  });
});
