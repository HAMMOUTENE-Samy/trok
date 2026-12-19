import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as any)?.role;
  if (!session?.user || (role !== "ADMIN" && role !== "MODERATOR")) redirect("/");

  const [userCount, listingCount, tradeCount, openReports, activeSubscriptions, activeBoosts] =
    await Promise.all([
      prisma.user.count(),
      prisma.listing.count({ where: { status: { not: "ARCHIVED" } } }),
      prisma.trade.count(),
      prisma.report.count({ where: { status: "OPEN" } }),
      prisma.subscription.count({ where: { status: "ACTIVE" } }),
      prisma.boost.count({ where: { status: "ACTIVE" } })
    ]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-xl font-bold text-ink-900">Tableau de bord administrateur</h1>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <Card label="Utilisateurs" value={userCount} />
        <Card label="Annonces" value={listingCount} />
        <Card label="Échanges" value={tradeCount} />
        <Card label="Signalements ouverts" value={openReports} highlight={openReports > 0} />
        <Card label="Abonnés Premium" value={activeSubscriptions} />
        <Card label="Boosts actifs" value={activeBoosts} />
      </div>

      <div className="mt-8">
        <Link href="/admin/reports" className="text-sm font-medium text-trok-700 underline">
          Voir la file des signalements →
        </Link>
      </div>
    </div>
  );
}

function Card({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div className={`rounded-xl2 border p-4 ${highlight ? "border-trok-400 bg-trok-50" : "border-ink-900/10"}`}>
      <p className="text-2xl font-bold text-ink-900">{value}</p>
      <p className="text-xs text-ink-900/60">{label}</p>
    </div>
  );
}
