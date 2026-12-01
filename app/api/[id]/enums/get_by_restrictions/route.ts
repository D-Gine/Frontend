import { NextRequest, NextResponse } from "next/server";
import { API_URL } from "@/constants/api_url";

// Proxy -> Go: POST /api/:ruleset_id/enums/get_by_restrictions
// body: { tags: [uuid, ...] }  ->  { [enum_id]: { name, description } }
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const r = await fetch(`${API_URL}/api/${id}/enums/get_by_restrictions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: await req.text(),
  });
  return new NextResponse(await r.text(), {
    status: r.status,
    headers: { "Content-Type": "application/json" },
  });
}
