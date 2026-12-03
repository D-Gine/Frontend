import { NextRequest, NextResponse } from "next/server";
import { API_URL } from "@/constants/api_url";

// Checks the value of one node against the rules of its type:
//   POST /api/:ruleset_id/node/:node_id/validate   { node_values }
// The API answers {} when the value is valid, otherwise { node_id: message }
// with a 401. The status and the body are relayed as they are.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; nodeId: string }> },
) {
  const { id, nodeId } = await params;
  const body = await req.text();
  try {
    const resp = await fetch(`${API_URL}/api/${id}/node/${nodeId}/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
    const answer = await resp.json().catch(() => ({}));
    return NextResponse.json(answer, { status: resp.status });
  } catch {
    return NextResponse.json({ error: "The API is unreachable" }, { status: 502 });
  }
}
