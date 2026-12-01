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
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const node_values = body?.node_values;

  if (!name) {
    return NextResponse.json({ error: "A character name is required" }, { status: 400 });
  }
  if (!node_values || typeof node_values !== "object") {
    return NextResponse.json({ error: "node_values is required" }, { status: 400 });
  }

  const base = `${API_URL}/api/${id}/character`;
  try {
    const created = await fetch(`${base}/create`, {
      method: "POST",
      headers: json,
      body: JSON.stringify({ name, description: body.description ?? "" }),
    });
    const createdBody = await created.json().catch(() => ({}));
    // the API answers { "characharacte_id": "<id>" }
    const characterId: string | undefined =
      createdBody.characharacte_id ?? createdBody.character_id ?? createdBody.id;
    if (!created.ok || !characterId) {
      return NextResponse.json(
        { error: createdBody.error ?? "Failed to create the character" },
        { status: created.ok ? 502 : created.status },
      );
    }

    const submitted = await fetch(`${base}/${characterId}/submit`, {
      method: "PUT",
      headers: json,
      body: JSON.stringify({ node_values }),
    });
    if (!submitted.ok) {
      const text = await submitted.text();
      await fetch(`${base}/${characterId}`, { method: "DELETE" }).catch(() => {});
      // the API answers validation errors with 401, which is misleading here
      const status = submitted.status === 401 ? 422 : submitted.status;
      return new NextResponse(text, { status, headers: json });
    }
    return NextResponse.json({ id: characterId }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "The API is unreachable" }, { status: 502 });
  }
}
