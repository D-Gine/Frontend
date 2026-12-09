import { NextRequest, NextResponse } from "next/server";
import { API_URL } from "@/constants/api_url";

// Proxy -> Go: POST /api/:ruleset_id/type/:id/generate
// body: ComponentMap (map[string]json.RawMessage) -> generated value
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; typeId: string }> },
) {
  const { id, typeId } = await params;
  const headers: HeadersInit = { "Content-Type": "application/json" };
  const cookie = req.headers.get("cookie");
  if (cookie) headers["cookie"] = cookie;
  const auth = req.headers.get("authorization");
  if (auth) headers["authorization"] = auth;

  const r = await fetch(`${API_URL}/api/${id}/type/${typeId}/generate`, {
    method: "POST",
    headers,
    body: await req.text(),
  });
  return new NextResponse(await r.text(), {
    status: r.status,
    headers: { "Content-Type": "application/json" },
  });
}
