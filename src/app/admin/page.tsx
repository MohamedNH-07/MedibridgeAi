import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { adminExists, getSessionUser } from "@/lib/session";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  AdminConsoleClient,
  type AdminConsoleData,
} from "@/components/AdminConsoleClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Console",
};

export default async function AdminPage() {
  if (!(await adminExists())) {
    redirect("/admin/setup");
  }

  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    redirect("/admin/login");
  }

  const [appointments, doctors, users, messages, assistantLogs, auditLogs] =
    await Promise.all([
      prisma.appointment.findMany({
        orderBy: [{ appointmentDate: "desc" }, { appointmentTime: "desc" }],
        take: 150,
        include: {
          doctor: { select: { fullname: true, specialty: true } },
        },
      }),
      prisma.doctor.findMany({
        orderBy: [{ createdAt: "desc" }, { fullname: "asc" }],
        include: {
          _count: { select: { appointments: true } },
        },
      }),
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 150,
        include: {
          _count: { select: { appointments: true } },
        },
      }),
      prisma.contactMessage.findMany({
        orderBy: [{ isRead: "asc" }, { createdAt: "desc" }],
        take: 150,
      }),
      prisma.assistantLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          user: { select: { fullname: true, email: true } },
        },
      }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 150,
      }),
    ]);

  const data: AdminConsoleData = {
    adminName: user.fullname,
    adminEmail: user.email,
    appointments: appointments.map((a) => ({
      id: a.id,
      bookingCode: a.bookingCode,
      patientName: a.patientName,
      email: a.email,
      phone: a.phone,
      nic: a.nic,
      appointmentDate: a.appointmentDate,
      appointmentTime: a.appointmentTime,
      visitType: a.visitType,
      reason: a.reason,
      status: a.status,
      createdAt: a.createdAt.toISOString(),
      doctor: a.doctor,
    })),
    doctors: doctors.map((d) => ({
      id: d.id,
      fullname: d.fullname,
      email: d.email,
      phone: d.phone,
      specialty: d.specialty,
      availableDays: d.availableDays,
      isActive: d.isActive,
      appointmentCount: d._count.appointments,
    })),
    users: users.map((u) => ({
      id: u.id,
      fullname: u.fullname,
      email: u.email,
      phone: u.phone,
      role: u.role,
      createdAt: u.createdAt.toISOString(),
      appointmentCount: u._count.appointments,
    })),
    messages: messages.map((m) => ({
      id: m.id,
      fullname: m.fullname,
      email: m.email,
      message: m.message,
      isRead: m.isRead,
      createdAt: m.createdAt.toISOString(),
    })),
    assistantLogs: assistantLogs.map((l) => ({
      id: l.id,
      userName: l.user?.fullname ?? null,
      userEmail: l.user?.email ?? null,
      sessionToken: l.sessionToken,
      userMessage: l.userMessage,
      botReply: l.botReply,
      urgency: l.urgency,
      recommendedSpecialty: l.recommendedSpecialty,
      engine: l.engine,
      createdAt: l.createdAt.toISOString(),
    })),
    auditLogs: auditLogs.map((entry) => ({
      id: entry.id,
      actorRole: entry.actorRole,
      actorEmail: entry.actorEmail,
      action: entry.action,
      targetType: entry.targetType,
      ipAddress: entry.ipAddress,
      createdAt: entry.createdAt.toISOString(),
    })),
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={user} />
      <AdminConsoleClient data={data} />
      <Footer />
    </div>
  );
}
