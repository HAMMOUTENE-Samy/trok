"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface Category {
  id: string;
  name: string;
}

const CONDITIONS = [
  { value: "NEUF", label: "Neuf" },
  { value: "TRES_BON_ETAT", label: "Très bon état" },
  { value: "BON_ETAT", label: "Bon état" },
  { value: "ETAT_CORRECT", label: "État correct" },
  { value: "POUR_PIECES", label: "Pour pièces" }
];

export default function NewListingPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: "",
    description: "",
    categoryId: "",
    brand: "",
    model: "",
    condition: "BON_ETAT",
    wantedTagsRaw: "",
    locationLabel: ""
  });

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((data) => setCategories(data))
      .catch(() => setCategories([]));
  }, []);

  async function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    setUploading(true);
    setError(null);
    try {
      for (const file of files) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) {
          setError(
            data.error === "Image storage configuration required"
              ? "Le stockage d'images n'est pas encore configuré (voir README — variables BLOB_READ_WRITE_TOKEN ou S3_*)."
              : data.error
          );
          continue;
        }
        setImages((prev) => [...prev, data.url]);
      }
    } finally {
      setUploading(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          wantedTags: form.wantedTagsRaw.split(",").map((t) => t.trim()).filter(Boolean),
          images
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "Vérifiez les champs du formulaire.");
        return;
      }
      router.push(`/listings/${data.id}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-bold text-ink-900">Publier un objet</h1>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <label className="block text-sm font-medium">
          Titre
          <input required className="input mt-1" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </label>

        <label className="block text-sm font-medium">
          Description
          <textarea
            required
            rows={5}
            className="input mt-1"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </label>

        <div className="grid grid-cols-2 gap-4">
          <label className="block text-sm font-medium">
            Catégorie
            <select
              required
              className="input mt-1"
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            >
              <option value="">Choisir…</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            État
            <select className="input mt-1" value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })}>
              {CONDITIONS.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <label className="block text-sm font-medium">
            Marque (optionnel)
            <input className="input mt-1" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
          </label>
          <label className="block text-sm font-medium">
            Modèle (optionnel)
            <input className="input mt-1" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
          </label>
        </div>

        <label className="block text-sm font-medium">
          Que recherchez-vous en échange ? (séparez par des virgules)
          <input
            required
            placeholder="Nintendo Switch, vélo, smartphone"
            className="input mt-1"
            value={form.wantedTagsRaw}
            onChange={(e) => setForm({ ...form, wantedTagsRaw: e.target.value })}
          />
        </label>

        <label className="block text-sm font-medium">
          Localisation générale
          <input
            required
            placeholder="ex. Alger, Kouba"
            className="input mt-1"
            value={form.locationLabel}
            onChange={(e) => setForm({ ...form, locationLabel: e.target.value })}
          />
        </label>

        <div>
          <p className="text-sm font-medium">Photos</p>
          <input type="file" accept="image/*" multiple onChange={onFileChange} className="mt-1 text-sm" />
          {uploading && <p className="mt-1 text-xs text-ink-900/50">Envoi en cours…</p>}
          {images.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {images.map((url, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={url} src={url} alt="" className="h-20 w-20 rounded-lg object-cover" />
              ))}
            </div>
          )}
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full bg-trok-600 px-4 py-3 text-sm font-semibold text-white hover:bg-trok-700 disabled:opacity-60"
        >
          {submitting ? "Publication…" : "Publier l'annonce"}
        </button>
      </form>
    </div>
  );
}
