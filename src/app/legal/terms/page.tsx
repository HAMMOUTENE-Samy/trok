export const metadata = { title: "Conditions d'utilisation" };

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-sm text-ink-900/80">
      <h1 className="text-2xl font-bold text-ink-900">Conditions d'utilisation</h1>
      <p className="mt-2 text-xs text-ink-900/50">Dernière mise à jour : à compléter avant mise en production.</p>

      <div className="mt-8 space-y-6">
        <section>
          <h2 className="font-semibold text-ink-900">1. Objet de Trok</h2>
          <p className="mt-1">
            Trok est une plateforme de mise en relation entre particuliers souhaitant échanger des
            objets sans transaction financière entre eux pour l'échange lui-même. Trok facilite
            cette mise en relation ; Trok n'est ni propriétaire, ni vendeur, ni acheteur des
            objets échangés.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-ink-900">2. Responsabilité des utilisateurs</h2>
          <p className="mt-1">
            Chaque utilisateur est seul responsable des objets qu'il publie, de l'exactitude des
            descriptions fournies, et du bon déroulement de la rencontre avec l'autre utilisateur.
            Trok vous recommande de vérifier l'objet avant de confirmer un échange.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-ink-900">3. Rencontres et sécurité</h2>
          <p className="mt-1">
            Les rencontres doivent être organisées dans des lieux publics et fréquentés. Trok
            recommande de ne jamais communiquer votre adresse personnelle comme lieu de rencontre.
            Voir la page <a href="/security" className="underline">Sécurité</a> pour plus de détails.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-ink-900">4. Objets interdits</h2>
          <p className="mt-1">
            La publication d'objets illégaux ou dangereux est strictement interdite. Trok se
            réserve le droit de retirer toute annonce non conforme et de suspendre les comptes
            concernés.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-ink-900">5. Abonnement Premium et Boost</h2>
          <p className="mt-1">
            Le plan Premium (10€/mois) et le Boost d'annonce (5€ pour 7 jours) sont des services
            payants gérés via Stripe. Aucune donnée bancaire n'est stockée par Trok. Le plan
            Premium se renouvelle automatiquement jusqu'à annulation depuis votre espace de
            gestion d'abonnement.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-ink-900">6. Modération</h2>
          <p className="mt-1">
            Trok se réserve le droit de suspendre ou de bannir un compte en cas de comportement
            abusif, frauduleux, ou de non-respect des présentes conditions.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-ink-900">7. Juridiction</h2>
          <p className="mt-1">
            Les règles exactes applicables (droit de la consommation, fiscalité, obligations
            légales spécifiques) doivent être adaptées à la juridiction dans laquelle Trok est
            exploité. Ce texte est un cadre de départ et doit être révisé par un professionnel du
            droit avant un lancement public.
          </p>
        </section>
      </div>
    </div>
  );
}
