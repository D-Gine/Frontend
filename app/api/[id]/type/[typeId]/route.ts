import { NextRequest, NextResponse } from "next/server";
import { API_URL } from "@/constants/api_url";

// Proxy -> Go: GET /api/:ruleset_id/type/:id
// -> { id, name, base, restrictions }
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; typeId: string }> },
) {
  const { id, typeId } = await params;
  const r = await fetch(`${API_URL}/api/${id}/type/${typeId}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  return new NextResponse(await r.text(), {
    status: r.status,
    headers: { "Content-Type": "application/json" },
  });
}
