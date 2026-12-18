import { handlePresencePost } from "@backend/api/presence/heartbeat/handler";

export const runtime = "nodejs";

export async function POST(req: Request) {
  return handlePresencePost(req);
}
