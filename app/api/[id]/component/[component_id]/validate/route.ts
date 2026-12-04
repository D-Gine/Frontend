import { NextRequest, NextResponse } from "next/server";
import { API_URL } from "@/constants/api_url";

// Proxy -> Go: POST /api/:ruleset_id/component/:id/validate
// body: { value, components } -> { [component_id]: error } | {}
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; component_id: string }> },
) {
  const { id, component_id } = await params;
  const r = await fetch(`${API_URL}/api/${id}/component/${component_id}/validate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: await req.text(),
  });
  return new NextResponse(await r.text(), {
    status: r.status,
    headers: { "Content-Type": "application/json" },
  });
}
