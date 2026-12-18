import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@backend/server/users";
import AccountPage from "../page";

export const metadata = { title: "My account" };
export const dynamic = "force-dynamic";

/** Owner-only alias: /account/<your-id> resolves to your own account. */
export default function AccountByIdPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams?: { tab?: string };
}) {
  const user = getCurrentUser();
  if (!user) redirect(`/signin?next=${encodeURIComponent(`/account/${params.id}`)}`);
  if (params.id !== user.id) notFound();
  return <AccountPage searchParams={searchParams} />;
}
