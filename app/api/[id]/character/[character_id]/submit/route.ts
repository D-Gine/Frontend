import { NextRequest, NextResponse } from "next/server";
import { API_URL } from "@/constants/api_url";

const json = { "Content-Type": "application/json" };

// Creates a character then submits its node values:
//   POST /api/:ruleset_id/character/create        { name, description }
//   PUT  /api/:ruleset_id/character/:id/submit    { node_values }
// If the submit fails (invalid values...), the empty character is deleted.
// body: { name, description?, node_values } -> 201 { id }
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string, character_id: string }> },
) {
  const { id, character_id } = await params;
  const body = await req.json().catch(() => null);

  const base = `${API_URL}/api/${id}/character`;
  try {
    const submitted = await fetch(`${base}/${character_id}/submit`, {
      method: "PUT",
      headers: json,
      body: JSON.stringify(body),
    });
    return NextResponse.json({ id: character_id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "The API is unreachable" }, { status: 502 });
  }
}
