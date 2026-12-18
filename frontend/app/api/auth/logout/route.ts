import { handleLogoutPost } from "@backend/api/auth/logout/handler";

export const runtime = "nodejs";

export async function POST(req: Request) {
  return handleLogoutPost(req);
}
