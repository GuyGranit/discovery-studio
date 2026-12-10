import { NextRequest, NextResponse } from "next/server";
import { getSession, getSpec } from "@/lib/store";
import { renderSpecMarkdown } from "@/lib/spec";

/**
 * Lets the customer download their finished spec/summary as a Markdown
 * file. Only available once the session has ended, so this stays reachable
 * from the same session link that showed the result (JOB-4927).
 */
export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get("sessionId") ?? "";
  if (!sessionId) {
    return NextResponse.json({ error: "sessionId is required" }, { status: 400 });
  }

  const session = await getSession(sessionId);
  if (!session || !session.endedAt) {
    return NextResponse.json({ error: "no finished session found" }, { status: 404 });
  }

  const spec = await getSpec(session.customerId);
  if (!spec) {
    return NextResponse.json({ error: "no spec found for this session" }, { status: 404 });
  }

  return new NextResponse(renderSpecMarkdown(spec), {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "content-disposition": `attachment; filename="discovery-spec-${sessionId}.md"`,
    },
  });
}
