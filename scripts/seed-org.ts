/**
 * Importe l'organigramme de départ (lib/org-seed-data.ts) dans la table
 * org_nodes, SEULEMENT si elle est vide. Sans danger si relancé : les
 * modifications faites depuis le site ne sont jamais écrasées.
 *
 *   npm run db:seed-org
 *
 * Prérequis : les tables existent (`npm run db:setup`).
 * Équivaut au bouton « Importer le modèle » de la page Organigramme.
 */
import { isMissingTableError, seedOrgIfEmpty } from "../lib/org";

async function main() {
  console.log("→ Import de l'organigramme…");
  const count = await seedOrgIfEmpty();
  if (count === 0) {
    console.log("✔ L'organigramme contient déjà des éléments : rien n'a été modifié.");
  } else {
    console.log(`✔ ${count} éléments importés.`);
  }
}

main().catch((error) => {
  if (isMissingTableError(error)) {
    console.error("\n✖ La table org_nodes n'existe pas. Lance d'abord `npm run db:setup`.");
  } else {
    console.error("\n✖", error instanceof Error ? error.message : error);
  }
  process.exit(1);
});
