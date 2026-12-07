import { Suspense } from "react";
import { Fd98Bar, TRAINING_LINKS } from "@/components/Fd98Bar";
import { Breadcrumb } from "@/components/Breadcrumb";
import { redirect } from "next/navigation";
import { getAccessContext, isMissingAccessTableError, isTrainer, listFlags } from "@/lib/access";
import { cardsFor, isMissingFlashcardsTableError, listCards, type Flashcard } from "@/lib/flashcards";
import { StudyDeck } from "./StudyDeck";

export const metadata = { title: "Cartes de révision | LSFD Intranet" };

export default function CardsPage() {
  return (
    <div className="fd-page fd-train max-w-3xl mx-auto w-full font-['Calibri','Arial',sans-serif]">
      <Fd98Bar title="Cartes" links={TRAINING_LINKS} />
      <Breadcrumb items={[{ label: "Formation", href: "/training" }, { label: "Cartes de révision" }]} />
      <div className="fd-page-head">
        <h1 className="text-xl font-bold text-slate-800 uppercase mt-1">Cartes de révision</h1>
        <p className="text-sm text-slate-500 mb-6">Une question sur la documentation : retourne la carte pour voir la réponse.</p>
      </div>
      <Suspense fallback={<p className="text-sm text-slate-500">Chargement…</p>}>
        <Content />
      </Suspense>
    </div>
  );
}

async function Content() {
  const ctx = await getAccessContext();
  if (!ctx) redirect("/login");
  let cards: Flashcard[] = [];
  let missing = false;
  try {
    cards = cardsFor(ctx, await listCards());
  } catch (error) {
    if (!isMissingFlashcardsTableError(error)) throw error;
    missing = true;
  }
  if (missing) {
    return (
      <div className="border border-slate-200 bg-slate-50 rounded p-5 text-[13px] text-slate-600">
        <p className="font-bold text-slate-700 mb-2">Base de données à mettre à jour</p>
        {ctx.user.isAdmin ? (
          <>Lance <code className="bg-slate-100 px-1 rounded">npm run db:setup</code> depuis ton PC (une seule fois), puis recharge cette page.</>
        ) : (
          "Cette page n'est pas encore disponible. Un modérateur doit finir l'installation."
        )}
      </div>
    );
  }
  const canEdit = isTrainer(ctx);
  let allFlags: { code: string; name: string }[] = [];
  if (canEdit) {
    try {
      allFlags = (await listFlags()).map((f) => ({ code: f.code, name: f.name }));
    } catch (error) {
      if (!isMissingAccessTableError(error)) throw error;
    }
  }
  return <StudyDeck initialCards={cards} canEdit={canEdit} allFlags={allFlags} />;
}
