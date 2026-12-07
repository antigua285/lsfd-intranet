import { Suspense } from "react";
import { Fd98Bar, TRAINING_LINKS } from "@/components/Fd98Bar";
import { LinkButton } from "@/components/LinkButton";
import { Breadcrumb } from "@/components/Breadcrumb";
import { notFound, redirect } from "next/navigation";
import { canManageWith, getAccessContext, isTrainer } from "@/lib/access";
import { closeExpiredAttempts, listAttempts, listExamManageFlags, listExams } from "@/lib/exams";
import { cardsFor, listCards } from "@/lib/flashcards";
import { computeProgress, getTemplate, listNotebooks, syncNotebooks } from "@/lib/probation";

export const metadata = { title: "Espace TD | LSFD Intranet" };

export default function TdPage() {
  return (
    <div className="fd-page fd-train max-w-4xl mx-auto w-full font-['Calibri','Arial',sans-serif]">
      <Fd98Bar title="Espace TD" links={TRAINING_LINKS} />
      <Breadcrumb items={[{ label: "Formation", href: "/training" }, { label: "Espace TD" }]} />
      <div className="fd-page-head">
        <h1 className="text-xl font-bold text-slate-800 uppercase mt-1">Espace TD</h1>
        <p className="text-sm text-slate-500 mb-6">Examens, assignations, probets et flashcards.</p>
      </div>
      <Suspense fallback={<p className="text-sm text-slate-500">Chargement…</p>}>
        <Content />
      </Suspense>
    </div>
  );
}

/** Une section dont la table n'existe pas encore (db:setup non lancé) s'affiche sans compteur, sans casser la page. */
async function safe<T>(fn: () => Promise<T>): Promise<T | null> {
  try {
    return await fn();
  } catch {
    return null;
  }
}

type Link_ = { href: string; label: string };

function Block({ title, desc, count, countLabel, testId, links }: { title: string; desc: string; count: number | null; countLabel: string; testId: string; links: Link_[] }) {
  return (
    <section data-testid={testId} className="fd-td-block border border-slate-200 rounded-lg p-4 flex flex-col gap-3">
      <div className="fd-td-head flex items-start gap-3">
        <h2 className="flex-1 text-[15px] font-bold text-slate-800">{title}</h2>
        {count !== null && (
          <div className="text-right">
            <p data-testid={`${testId}-count`} className={`text-2xl font-bold leading-none ${count > 0 && testId === "td-review" ? "text-[#c00d0d]" : "text-slate-800"}`}>{count}</p>
            <p className="text-[11px] text-slate-500">{countLabel}</p>
          </div>
        )}
      </div>
      <p className="fd-td-desc text-[13px] text-slate-500">{desc}</p>
      <div className="fd-td-links flex flex-wrap gap-2">
        {links.map((l, i) => (
          <LinkButton key={l.href} href={l.href} variant={i === 0 ? "primary" : "secondary"}>{l.label}</LinkButton>
        ))}
      </div>
    </section>
  );
}

async function Content() {
  const ctx = await getAccessContext();
  if (!ctx) redirect("/login");
  if (!isTrainer(ctx)) notFound();

  const [toGrade, exams, notebooks, practicalCount, cards] = await Promise.all([
    safe(async () => {
      await closeExpiredAttempts();
      const [attempts, flagsByExam] = await Promise.all([listAttempts({ status: "submitted" }), listExamManageFlags()]);
      return attempts.filter((a) => canManageWith(ctx, a.examId ? flagsByExam.get(a.examId) ?? [] : [])).length;
    }),
    safe(async () => (await listExams()).filter((e) => e.kind !== "practical" && canManageWith(ctx, e.manageFlags))),
    safe(async () => {
      await syncNotebooks();
      const [list, template] = await Promise.all([listNotebooks(false), getTemplate()]);
      return { total: list.length, eligible: list.filter((n) => computeProgress(template, n.checked).eligible).length };
    }),
    safe(async () => (await listExams()).filter((e) => e.kind === "practical" && e.published && canManageWith(ctx, e.manageFlags)).length),
    safe(async () => cardsFor(ctx, await listCards()).filter((c) => c.editable)),
  ]);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Block
        testId="td-review"
        title="Correction des examens"
        desc="Passages rendus par les candidats, à noter et à renvoyer."
        count={toGrade}
        countLabel="à corriger"
        links={[{ href: "/training/exams/review", label: "Corriger les copies" }, { href: "/training/exams/review?status=sent", label: "Résultats envoyés" }]}
      />
      <Block
        testId="td-exams"
        title="Clés et assignation"
        desc="Retrouve la clé de chaque examen et assigne-le à un membre."
        count={exams ? exams.length : null}
        countLabel="examens"
        links={[{ href: "/training/exams/manage", label: "Clés et assignation" }, ...(ctx.user.isAdmin ? [{ href: "/admin/exams", label: "Créer ou modifier les examens" }] : [])]}
      />
      <Block
        testId="td-practical"
        title="Examens pratiques"
        desc="Ouvre la grille d'un examen pratique pour un membre, note chaque critère, puis envoie le résultat."
        count={practicalCount}
        countLabel="examens pratiques"
        links={[{ href: "/training/exams/practical", label: "Évaluer un membre" }, { href: "/training/exams/review", label: "Évaluations en cours" }]}
      />
      <Block
        testId="td-probation"
        title="Probation"
        desc={notebooks ? `${notebooks.eligible} carnet(s) éligible(s) à la phase deux.` : "Carnets de probation des pompiers."}
        count={notebooks ? notebooks.total : null}
        countLabel="carnets actifs"
        links={[{ href: "/training/probation", label: "Ouvrir les carnets" }, { href: "/training/probation/template", label: "Modifier le modèle" }, { href: "/training/probation/archives", label: "Voir les archives" }]}
      />
      <Block
        testId="td-cards"
        title="Cartes de révision"
        desc="Ajoute ou modifie les questions et réponses."
        count={cards ? cards.length : null}
        countLabel="cartes"
        links={[{ href: "/training/cards/manage?from=td", label: "Gérer les cartes" }, { href: "/training/cards", label: "Réviser" }]}
      />
    </div>
  );
}
