import { NextRequest, NextResponse } from "next/server";
import { API_URL } from "@/constants/api_url";

// Proxy -> Go: GET /api/:ruleset_id/character/generate
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const headers: HeadersInit = {};
  const cookie = req.headers.get("cookie");
  if (cookie) headers["cookie"] = cookie;
  const auth = req.headers.get("authorization");
  if (auth) headers["authorization"] = auth;

  const r = await fetch(`${API_URL}/api/${id}/character/generate`, {
    method: "GET",
    headers,
  });
  return new NextResponse(await r.text(), {
    status: r.status,
    headers: { "Content-Type": "application/json" },
  });
}
