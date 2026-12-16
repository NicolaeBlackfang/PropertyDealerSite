import { handleResendCodePost } from "@backend/api/auth/resend-code/handler";

export const runtime = "nodejs";

export async function POST(req: Request) {
  return handleResendCodePost(req);
}
