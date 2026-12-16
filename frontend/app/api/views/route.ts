import { handleViewPost } from "@backend/api/views/handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  return handleViewPost(req);
}
