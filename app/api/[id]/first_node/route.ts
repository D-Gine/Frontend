import { type } from "@/components/TypedSetters/typed_setter.type";
import { API_URL } from "@/constants/api_url";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
    const r = await fetch(`${API_URL}/api/${id}/character/first_node`, {
      method: "GET",
      headers: { "Content-Type": "application/json" }
    });
    return new Response(await r.text(), {
      status: r.status,
      headers: { "Content-Type": "application/json" },
    });
}
