import { NextResponse } from "next/server";
import { buildInfo } from "@/lib/build-info";

/** Fable's R57 build-identity ask: which version and commit is actually running. */
export async function GET() {
  return NextResponse.json(buildInfo);
}
