import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@backend/server/users";
import AccountPage from "../page";

export const metadata = { title: "My account" };
export const dynamic = "force-dynamic";

/** Owner-only alias: /account/<your-id> resolves to your own account. */
export default async function AccountByIdPage(
  props: {
    params: Promise<{ id: string }>;
    searchParams?: Promise<{ tab?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const user = await getCurrentUser();
  if (!user) redirect(`/signin?next=${encodeURIComponent(`/account/${params.id}`)}`);
  if (params.id !== user.id) notFound();
  return <AccountPage searchParams={props.searchParams} />;
}
