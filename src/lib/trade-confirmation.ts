// Extrait de la route de confirmation pour être testable sans base de données réelle.
// La garantie d'unicité réelle vient de la contrainte Prisma @@unique([tradeId, userId])
// sur TradeConfirmation (voir schema.prisma et src/app/api/trades/[id]/confirm/route.ts) ;
// cette fonction ne fait que documenter et tester la règle de décision qui en découle :
// un Trade ne devient COMPLETED que lorsque DEUX confirmations distinctes existent.
export function shouldCompleteTrade(distinctConfirmationsCount: number): boolean {
  return distinctConfirmationsCount >= 2;
}
