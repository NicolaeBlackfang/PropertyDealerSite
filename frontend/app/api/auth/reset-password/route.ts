import { handleResetPasswordPost } from "@backend/api/auth/reset-password/handler";

export const runtime = "nodejs";

export async function POST(req: Request) {
  return handleResetPasswordPost(req);
}
