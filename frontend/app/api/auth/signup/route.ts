import { handleSignupPost } from "@backend/api/auth/signup/handler";

export const runtime = "nodejs";

export async function POST(req: Request) {
  return handleSignupPost(req);
}
