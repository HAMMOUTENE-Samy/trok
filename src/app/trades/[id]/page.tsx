"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";

const STATUS_LABELS: Record<string, string> = {
  PROPOSED: "Proposition envoyée",
  COUNTERED: "Contre-proposition",
  ACCEPTED: "Acceptée",
  DECLINED: "Refusée",
  MEETING_PENDING: "Rendez-vous à organiser",
  AWAITING_CONFIRMATION: "En attente de confirmation",
  COMPLETED: "Échange terminé",
  CANCELLED: "Annulé"
};

export default function TradeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: session } = useSession();
  const [trade, setTrade] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  async function load() {
    const [tradeRes, messagesRes] = await Promise.all([
      fetch(`/api/trades/${id}`),
      fetch(`/api/trades/${id}/messages`)
    ]);
    if (tradeRes.ok) setTrade(await tradeRes.json());
    if (messagesRes.ok) setMessages(await messagesRes.json());
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 5000); // simple polling ; à remplacer par WebSocket/SSE en V2
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function act(action: "accept" | "decline") {
    setError(null);
    const res = await fetch(`/api/trades/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action })
    });
    const data = await res.json();
    if (!res.ok) setError(data.error);
    else load();
  }

  async function confirm() {
    setError(null);
    const res = await fetch(`/api/trades/${id}/confirm`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) setError(data.error);
    else load();
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    const res = await fetch(`/api/trades/${id}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content })
    });
    if (res.ok) {
      setContent("");
      load();
    }
  }

  if (!trade) return <div className="mx-auto max-w-3xl px-4 py-10 text-sm text-ink-900/60">Chargement…</div>;

  const userId = (session?.user as any)?.id;
  const latestOffer = trade.offers?.[0];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-ink-900">Échange</h1>
        <span className="rounded-full bg-trok-50 px-3 py-1 text-xs font-semibold text-trok-700">
          {STATUS_LABELS[trade.status] ?? trade.status}
        </span>
      </div>

      {latestOffer && (
        <div className="mb-6 rounded-xl2 border border-ink-900/10 p-4 text-sm">
          <p>
            <strong>{latestOffer.givenListings.map((l: any) => l.title).join(", ")}</strong>
            {" contre "}
            <strong>{latestOffer.requestedListings.map((l: any) => l.title).join(", ")}</strong>
          </p>
        </div>
      )}

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      {(trade.status === "PROPOSED" || trade.status === "COUNTERED") && trade.userBId === userId && (
        <div className="mb-6 flex gap-2">
          <button onClick={() => act("accept")} className="rounded-full bg-trok-600 px-4 py-2 text-sm font-semibold text-white">
            Accepter
          </button>
          <button onClick={() => act("decline")} className="rounded-full border border-ink-900/15 px-4 py-2 text-sm font-medium">
            Refuser
          </button>
        </div>
      )}

      {(trade.status === "MEETING_PENDING" || trade.status === "AWAITING_CONFIRMATION") && (
        <div className="mb-6 rounded-xl2 border border-ink-900/10 p-4">
          <p className="text-sm font-semibold text-ink-900">Organiser l'échange</p>
          <p className="mt-1 text-xs text-ink-900/60">
            Pour votre sécurité, privilégiez un lieu public et fréquenté. Ne communiquez jamais votre adresse personnelle.
          </p>
          <button onClick={confirm} className="mt-3 rounded-full bg-trok-600 px-4 py-2 text-sm font-semibold text-white">
            ✅ Confirmer que l'échange a eu lieu
          </button>
        </div>
      )}

      {trade.status === "COMPLETED" && <ReviewForm tradeId={id} />}

      <div className="rounded-xl2 border border-ink-900/10">
        <div className="h-80 overflow-y-auto p-4">
          {messages.map((m) => (
            <div key={m.id} className={`mb-3 flex ${m.senderId === userId ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${
                  m.senderId === userId ? "bg-trok-600 text-white" : "bg-ink-900/5 text-ink-900"
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
        <form onSubmit={sendMessage} className="flex gap-2 border-t border-ink-900/10 p-3">
          <input
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Écrire un message…"
            className="input flex-1"
          />
          <button className="rounded-full bg-trok-600 px-4 py-2 text-sm font-semibold text-white">Envoyer</button>
        </form>
      </div>
    </div>
  );
}

function ReviewForm({ tradeId }: { tradeId: string }) {
  const [sent, setSent] = useState(false);
  const [ratings, setRatings] = useState({ communication: 5, punctuality: 5, itemAccuracy: 5, respect: 5 });
  const [comment, setComment] = useState("");

  async function submit() {
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tradeId, ...ratings, comment })
    });
    if (res.ok) setSent(true);
  }

  if (sent) return <p className="mb-6 text-sm text-trok-700">Merci pour votre avis !</p>;

  return (
    <div className="mb-6 rounded-xl2 border border-ink-900/10 p-4">
      <p className="text-sm font-semibold text-ink-900">Noter cet échange</p>
      {(["communication", "punctuality", "itemAccuracy", "respect"] as const).map((key) => (
        <label key={key} className="mt-2 flex items-center justify-between text-sm">
          {labelFor(key)}
          <select
            value={ratings[key]}
            onChange={(e) => setRatings({ ...ratings, [key]: Number(e.target.value) })}
            className="input w-20"
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
      ))}
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Commentaire (optionnel)"
        className="input mt-2"
        rows={2}
      />
      <button onClick={submit} className="mt-3 rounded-full bg-trok-600 px-4 py-2 text-sm font-semibold text-white">
        Envoyer mon avis
      </button>
    </div>
  );
}

function labelFor(key: string) {
  const map: Record<string, string> = {
    communication: "Communication",
    punctuality: "Ponctualité",
    itemAccuracy: "Conformité de l'objet",
    respect: "Respect"
  };
  return map[key];
}
