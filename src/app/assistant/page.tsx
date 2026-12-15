import { prisma, resolvePostgresUrl } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AssistantClient } from "@/components/AssistantClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "AI Health Assistant",
};

export default async function AssistantPage() {
  const dbConfigured = Boolean(resolvePostgresUrl());
  let user = null;
  let doctors: Array<{ id: string; specialty: string }> = [];

  if (dbConfigured) {
    [user, doctors] = await Promise.all([
      getSessionUser(),
      prisma.doctor.findMany({
        where: { isActive: true },
        select: { id: true, specialty: true },
      }),
    ]);
  }

  const specialtyMap: Record<string, string> = {};
  for (const doc of doctors) {
    if (!specialtyMap[doc.specialty]) {
      specialtyMap[doc.specialty] = doc.id;
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={user} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <AssistantClient doctorSpecialtyIds={specialtyMap} />
      </main>
      <Footer />
    </div>
  );
}
