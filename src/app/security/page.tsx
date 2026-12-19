export const metadata = { title: "Sécurité" };

export default function SecurityPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-sm text-ink-900/80">
      <h1 className="text-2xl font-bold text-ink-900">Sécurité</h1>

      <div className="mt-8 space-y-6">
        <section>
          <h2 className="font-semibold text-ink-900">Pour vos rencontres</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Privilégiez toujours un lieu public et fréquenté (café, centre commercial, bibliothèque).</li>
            <li>Ne communiquez jamais votre adresse personnelle comme lieu de rencontre.</li>
            <li>Vérifiez l'objet avant de confirmer l'échange sur Trok.</li>
            <li>Communiquez via la messagerie Trok plutôt que par des canaux externes non traçables.</li>
            <li>Signalez tout comportement suspect directement depuis l'annonce ou le profil concerné.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-semibold text-ink-900">Ce que fait Trok</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Vos coordonnées exactes ne sont jamais affichées publiquement.</li>
            <li>Vous pouvez bloquer un utilisateur à tout moment.</li>
            <li>Chaque signalement est examiné par notre équipe de modération.</li>
            <li>Les avis ne peuvent être laissés qu'après un échange réellement confirmé par les deux parties.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-semibold text-ink-900">Signes d'alerte à ne pas ignorer</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Une personne insiste pour rencontrer chez elle ou chez vous plutôt qu'en lieu public.</li>
            <li>Une personne demande un paiement en argent en plus de l'échange.</li>
            <li>Une description d'objet qui change entre l'annonce et la discussion.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
