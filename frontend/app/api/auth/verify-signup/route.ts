import { handleVerifySignupPost } from "@backend/api/auth/verify-signup/handler";

export const runtime = "nodejs";

export async function POST(req: Request) {
  return handleVerifySignupPost(req);
}
