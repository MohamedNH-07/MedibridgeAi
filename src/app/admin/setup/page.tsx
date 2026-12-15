import { redirect } from "next/navigation";
import { adminExists } from "@/lib/session";
import { AdminSetupClient } from "@/components/AdminSetupClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Initial Admin Setup",
};

export default async function AdminSetupPage() {
  if (await adminExists()) {
    redirect("/admin/login");
  }

  const requiresToken = Boolean(process.env.ADMIN_SETUP_TOKEN?.trim());
  return <AdminSetupClient requiresToken={requiresToken} />;
}
