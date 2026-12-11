import { NextRequest, NextResponse } from "next/server";
import { API_URL } from "@/constants/api_url";

const json = { "Content-Type": "application/json" };

// Saves the current character draft:
//   PUT /api/:ruleset_id/character/:id/save  { name, description, node_values }
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; character_id: string }> },
) {
  const { id, character_id } = await params;
  const body = await req.json().catch(() => null);

  try {
    const saved = await fetch(`${API_URL}/api/${id}/character/${character_id}/save`, {
      method: "PUT",
      headers: json,
      body: JSON.stringify(body),
    });
    const data = await saved.json().catch(() => ({}));
    return NextResponse.json(data, { status: saved.status });
  } catch {
    return NextResponse.json({ error: "The API is unreachable" }, { status: 502 });
  }
}
