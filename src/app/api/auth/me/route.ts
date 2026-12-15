import { jsonOk } from "@/lib/http";
import { adminExists, getSessionUser } from "@/lib/session";

export async function GET() {
  const [user, hasAdmin] = await Promise.all([getSessionUser(), adminExists()]);
  return jsonOk({ user, adminExists: hasAdmin });
}
