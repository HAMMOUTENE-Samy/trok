export const metadata = { title: "Politique de confidentialité" };

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-sm text-ink-900/80">
      <h1 className="text-2xl font-bold text-ink-900">Politique de confidentialité</h1>
      <p className="mt-2 text-xs text-ink-900/50">Dernière mise à jour : à compléter avant mise en production.</p>

      <div className="mt-8 space-y-6">
        <section>
          <h2 className="font-semibold text-ink-900">Données que nous collectons</h2>
          <p className="mt-1">
            Email, mot de passe (haché, jamais en clair), pseudo, localisation générale (jamais
            l'adresse exacte), annonces publiées, messages échangés dans le cadre d'un échange, et
            avis laissés après un échange terminé.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-ink-900">Localisation</h2>
          <p className="mt-1">
            Trok ne demande et n'affiche jamais votre adresse exacte publiquement. Seule une zone
            générale (ex. "Alger, Kouba") est visible des autres utilisateurs. Des coordonnées
            approximatives peuvent être utilisées en interne pour le calcul de distance et le
            matching, mais ne sont jamais exposées telles quelles dans une réponse publique.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-ink-900">Paiements</h2>
          <p className="mt-1">
            Les paiements (Premium, Boost) sont traités intégralement par Stripe. Trok ne stocke
            aucune donnée bancaire (numéro de carte, etc.).
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-ink-900">Vos droits</h2>
          <p className="mt-1">
            Vous pouvez demander la suppression de votre compte et de vos données associées, ainsi
            qu'un export de vos données personnelles, en nous contactant. La suppression d'un
            compte n'efface pas l'historique des échanges déjà réalisés avec d'autres
            utilisateurs, nécessaire à la cohérence de la réputation de ces derniers.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-ink-900">Cookies</h2>
          <p className="mt-1">
            Trok utilise des cookies strictement nécessaires au fonctionnement du service
            (session de connexion). Aucun cookie publicitaire tiers n'est utilisé par défaut.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-ink-900">Contact</h2>
          <p className="mt-1">
            Pour toute question relative à vos données personnelles, contactez l'équipe Trok à
            l'adresse indiquée en pied de page.
          </p>
        </section>
      </div>
    </div>
  );
}
