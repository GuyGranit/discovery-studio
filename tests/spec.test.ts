import { describe, expect, it } from "vitest";
import { addAssumption, addPoint, emptySpec, renderSpecMarkdown } from "@/lib/spec";

/**
 * JOB-4927: the customer sees nothing when a session ends. renderSpecMarkdown
 * is the piece that turns the accumulated SpecDoc into the document the
 * customer actually reads and downloads.
 */
describe("renderSpecMarkdown (JOB-4927)", () => {
  it("marks every section not yet covered on a fresh spec", () => {
    const spec = emptySpec("cust-1");
    const markdown = renderSpecMarkdown(spec);
    expect(markdown).toContain("# Discovery spec");
    expect(markdown).toContain("## Goals");
    expect(markdown).toContain("_Not covered yet._");
  });

  it("lists recorded points under their section and assumptions at the end", () => {
    const spec = emptySpec("cust-1");
    addPoint(spec, "goals", "Launch a self-serve booking flow");
    addPoint(spec, "users", "Internal ops team, ~10 people");
    addAssumption(spec, "Assuming web-only, no native app", "outOfScope");

    const markdown = renderSpecMarkdown(spec);
    expect(markdown).toContain("## Goals\n- Launch a self-serve booking flow");
    expect(markdown).toContain("## Users\n- Internal ops team, ~10 people");
    expect(markdown).toContain("## Assumptions");
    expect(markdown).toContain("(Out of scope) Assuming web-only, no native app");
  });
});
