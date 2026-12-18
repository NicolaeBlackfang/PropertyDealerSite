import { handleAccountExport } from "@backend/api/account/export/handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return handleAccountExport();
}
