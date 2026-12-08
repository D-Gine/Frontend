// app/api/[id]/dashboard/route.ts
import { API_URL } from "@/constants/api_url";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  try {
    const res = await fetch(`${API_URL}/api/${id}/spritesheet_config`, {
      method: "GET",
    });

    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers: {
        "Content-Type": res.headers.get("Content-Type") ?? "application/json",
      },
    });
  } catch {
    return Response.json(
      { error: "server is unreachable" },
      { status: 502 },
    );
  }
}
