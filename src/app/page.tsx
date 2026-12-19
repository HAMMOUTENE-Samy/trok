import Link from "next/link";
import { ArrowRight, HandCoins, MapPin, ShieldCheck, Star } from "lucide-react";

const STEPS = [
  { title: "Publiez", text: "Ajoutez vos objets et dites ce que vous recherchez en échange." },
  { title: "Trouvez", text: "Explorez les objets disponibles ou laissez le matching faire le travail." },
  { title: "Proposez", text: "Proposez un échange en un clic, discutez, ajustez si besoin." },
  { title: "Échangez", text: "Rencontrez-vous dans un lieu public ou via un point relais, puis confirmez." }
];

const FAQ = [
  {
    q: "Est-ce que je peux vendre un objet contre de l'argent sur Trok ?",
    a: "Non. Trok est conçu pour l'échange d'objets entre utilisateurs : aucune transaction en argent n'a lieu entre vous et l'autre membre pour l'échange lui-même."
  },
  {
    q: "Est-ce gratuit ?",
    a: "Oui. Vous pouvez publier jusqu'à 3 annonces actives gratuitement. Le plan Premium (10€/mois) retire cette limite."
  },
  {
    q: "Comment se passe la rencontre ?",
    a: "Trok vous recommande des lieux publics fréquentés, ou un échange via point relais lorsque disponible. Ne communiquez jamais votre adresse personnelle."
  },
  {
    q: "Que se passe-t-il si l'objet ne correspond pas à la description ?",
    a: "Vérifiez toujours l'objet avant de confirmer l'échange. Vous pouvez signaler tout comportement suspect et noter l'autre utilisateur après l'échange."
  }
];

export default function HomePage() {
  return (
    <div>
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 text-center sm:pt-24">
        <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-trok-600">Trok</p>
        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight text-ink-900 sm:text-6xl">
          Échangez ce que vous avez contre ce que vous voulez.
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-lg text-ink-900/70">
          Donnez une seconde vie à vos objets. Le troc, simplement — sans argent entre vous.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/listings"
            className="w-full rounded-full bg-trok-600 px-6 py-3 text-base font-semibold text-white hover:bg-trok-700 sm:w-auto"
          >
            Explorer les objets
          </Link>
          <Link
            href="/listings/new"
            className="w-full rounded-full border border-ink-900/15 px-6 py-3 text-base font-semibold text-ink-900 hover:bg-ink-900/5 sm:w-auto"
          >
            Publier mon premier objet
          </Link>
        </div>
      </section>

      <section className="border-t border-ink-900/5 bg-trok-50/60 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-2xl font-bold text-ink-900">Comment ça marche ?</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <div key={step.title} className="rounded-xl2 bg-white p-6 shadow-sm">
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-trok-600 text-sm font-bold text-white">
                  {i + 1}
                </div>
                <h3 className="font-semibold text-ink-900">{step.title}</h3>
                <p className="mt-1 text-sm text-ink-900/70">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <Feature icon={<HandCoins />} title="Sans argent" text="Trok fonctionne sans transaction financière entre les utilisateurs pour l'échange." />
          <Feature icon={<Star />} title="Matching intelligent" text="Trok détecte les échanges compatibles selon ce que vous avez et recherchez." />
          <Feature icon={<ShieldCheck />} title="Réputation & confiance" text="Notez et consultez la réputation de chaque membre après un échange confirmé." />
          <Feature icon={<MapPin />} title="Rencontres sûres" text="Lieux publics recommandés et points relais pour échanger en toute sécurité." />
        </div>
      </section>

      <section className="border-t border-ink-900/5 bg-ink-900/[0.02] py-16">
        <div className="mx-auto max-w-3xl px-4">
          <h2 className="text-center text-2xl font-bold text-ink-900">Questions fréquentes</h2>
          <div className="mt-8 space-y-6">
            {FAQ.map((item) => (
              <div key={item.q}>
                <h3 className="font-semibold text-ink-900">{item.q}</h3>
                <p className="mt-1 text-sm text-ink-900/70">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-ink-900/5 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-ink-900/60 sm:flex-row">
          <p>© {new Date().getFullYear()} Trok. Tous droits réservés.</p>
          <div className="flex gap-4">
            <Link href="/legal/terms" className="hover:text-trok-700">Conditions d'utilisation</Link>
            <Link href="/legal/privacy" className="hover:text-trok-700">Confidentialité</Link>
            <Link href="/security" className="hover:text-trok-700">Sécurité</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Feature({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div>
      <div className="mb-3 text-trok-600">{icon}</div>
      <h3 className="font-semibold text-ink-900">{title}</h3>
      <p className="mt-1 text-sm text-ink-900/70">{text}</p>
      <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-trok-700">
        En savoir plus <ArrowRight size={12} />
      </span>
    </div>
  );
}
