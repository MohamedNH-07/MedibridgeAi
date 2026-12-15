import { getSessionUser } from "@/lib/session";
import { resolvePostgresUrl } from "@/lib/db";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { TrackBookingClient } from "@/components/TrackBookingClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Track Appointment",
};

export default async function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const [{ code }, user] = await Promise.all([
    searchParams,
    resolvePostgresUrl() ? getSessionUser() : Promise.resolve(null),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={user} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <TrackBookingClient initialCode={code ?? ""} />
      </main>
      <Footer />
    </div>
  );
}
