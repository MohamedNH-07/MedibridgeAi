import { redirect } from "next/navigation";
import { adminExists, getSessionUser } from "@/lib/session";
import { AdminLoginClient } from "@/components/AdminLoginClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Login",
};

export default async function AdminLoginPage() {
  const [hasAdmin, user] = await Promise.all([adminExists(), getSessionUser()]);

  if (!hasAdmin) {
    redirect("/admin/setup");
  }
  if (user?.role === "ADMIN") {
    redirect("/admin");
  }

  return <AdminLoginClient />;
}
