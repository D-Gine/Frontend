import { NextRequest, NextResponse } from "next/server";
import { API_URL } from "@/constants/api_url";

// Reads a character (static and generated components) from the API:
//   GET /api/:ruleset_id/character/:id
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; character_id: string }> },
) {
  const { id, character_id } = await params;
  try {
    const resp = await fetch(`${API_URL}/api/${id}/character/${character_id}`, {
      cache: "no-store",
    });
    const body = await resp.json().catch(() => ({}));
    return NextResponse.json(body, { status: resp.status });
  } catch {
    return NextResponse.json({ error: "The API is unreachable" }, { status: 502 });
  }
}
