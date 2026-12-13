import { redirect } from "next/navigation";
import { readSession } from "@/lib/server/auth";

export default function AdminIndex() {
  redirect(readSession() ? "/admin/dashboard" : "/admin/login");
}
