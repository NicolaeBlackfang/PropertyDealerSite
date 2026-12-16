import { handleInquiryPost } from "@backend/api/inquiries/id/handler";

export const runtime = "nodejs";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  return handleInquiryPost(req, { params });
}
