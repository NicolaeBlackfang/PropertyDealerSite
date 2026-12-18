import { handleResendResetCodePost } from "@backend/api/auth/resend-reset-code/handler";

export const runtime = "nodejs";

export async function POST(req: Request) {
  return handleResendResetCodePost(req);
}
