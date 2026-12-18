import { handleForgotPasswordPost } from "@backend/api/auth/forgot-password/handler";

export const runtime = "nodejs";

export async function POST(req: Request) {
  return handleForgotPasswordPost(req);
}
