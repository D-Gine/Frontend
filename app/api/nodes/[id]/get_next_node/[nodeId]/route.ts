import { NextRequest, NextResponse } from "next/server";
import { API_URL } from "@/constants/api_url";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; nodeId: string }> },
) {
  const body = await req.text()
  console.log(body)
  const { id, nodeId } = await params;
  const r = await fetch(`${API_URL}/api/${id}/character/get_next_node/${nodeId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body
  });
  const res = await r.text()
  return new NextResponse(res, {
    status: r.status,
    headers: { "Content-Type": "application/json" },
  });
}
