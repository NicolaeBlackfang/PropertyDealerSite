import { handleChangePasswordPost } from "@backend/api/auth/change-password/handler";

export const runtime = "nodejs";

export async function POST(req: Request) {
  return handleChangePasswordPost(req);
}
