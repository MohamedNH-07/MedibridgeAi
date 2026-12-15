import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { BookingFormClient } from "@/components/BookingFormClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Book Appointment",
};

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ doctorId?: string; reason?: string }>;
}) {
  const user = await getSessionUser();
  if (!user || (user.role !== "PATIENT" && user.role !== "ADMIN")) {
    redirect("/login?reason=auth&next=/book");
  }

  const [{ doctorId, reason }, doctors] = await Promise.all([
    searchParams,
    prisma.doctor.findMany({
      where: { isActive: true },
      orderBy: { fullname: "asc" },
      select: {
        id: true,
        fullname: true,
        specialty: true,
        availableDays: true,
        channelMappings: {
          where: { isActive: true, provider: { isEnabled: true } },
          select: {
            id: true,
            externalDoctorCode: true,
            hospitalBranch: true,
            consultationFeeLkr: true,
            sessionSchedule: true,
            externalBookingUrl: true,
            provider: {
              select: {
                name: true,
                portalUrl: true,
                channellingFeeLkr: true,
              },
            },
          },
        },
      },
    }),
  ]);

  const validDefaultDoctorId =
    doctorId && doctors.some((d) => d.id === doctorId)
      ? doctorId
      : (doctors[0]?.id ?? "");

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={user} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <BookingFormClient
          doctors={doctors}
          defaultDoctorId={validDefaultDoctorId}
          defaultReason={reason?.slice(0, 500) ?? ""}
          defaultName={user.fullname}
          defaultEmail={user.email}
          defaultPhone={user.phone}
        />
      </main>
      <Footer />
    </div>
  );
}
