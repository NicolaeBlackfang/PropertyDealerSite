import { handleLoginPost } from "@backend/api/auth/login/handler";

export const runtime = "nodejs";

export async function POST(req: Request) {
  return handleLoginPost(req);
}
