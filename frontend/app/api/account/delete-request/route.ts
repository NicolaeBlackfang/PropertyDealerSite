import { handleDeleteRequest } from "@backend/api/account/delete-request/handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  return handleDeleteRequest(req);
}
