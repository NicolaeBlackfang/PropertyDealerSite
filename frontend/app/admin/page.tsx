import { redirect } from "next/navigation";
import { readSession } from "@backend/server/auth";

export default async function AdminIndex() {
  redirect(await readSession() ? "/admin/dashboard" : "/admin/login");
}
