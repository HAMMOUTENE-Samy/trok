"use client";

import { useEffect, useState } from "react";

export default function AdminReportsPage() {
  const [reports, setReports] = useState<any[]>([]);

  async function load() {
    const res = await fetch("/api/reports");
    if (res.ok) setReports(await res.json());
  }

  useEffect(() => {
    load();
  }, []);

  async function decide(id: string, status: "RESOLVED" | "DISMISSED") {
    await fetch(`/api/admin/reports/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    });
    load();
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-6 text-xl font-bold text-ink-900">Signalements</h1>
      <div className="space-y-3">
        {reports.map((r) => (
          <div key={r.id} className="rounded-xl2 border border-ink-900/10 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-ink-900">{r.reason}</p>
              <span className="text-xs font-medium text-ink-900/50">{r.status} · {r.priority}</span>
            </div>
            {r.details && <p className="mt-1 text-sm text-ink-900/70">{r.details}</p>}
            <p className="mt-1 text-xs text-ink-900/50">
              Signalé par {r.author?.profile?.displayName ?? "—"}
              {r.targetUser && <> · Utilisateur visé : {r.targetUser.profile?.displayName}</>}
              {r.listing && <> · Annonce visée : {r.listing.title}</>}
            </p>
            {r.status === "OPEN" && (
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => decide(r.id, "RESOLVED")}
                  className="rounded-full bg-trok-600 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Marquer traité
                </button>
                <button
                  onClick={() => decide(r.id, "DISMISSED")}
                  className="rounded-full border border-ink-900/15 px-3 py-1.5 text-xs font-medium"
                >
                  Classer sans suite
                </button>
              </div>
            )}
          </div>
        ))}
        {reports.length === 0 && <p className="text-sm text-ink-900/60">Aucun signalement.</p>}
      </div>
    </div>
  );
}
