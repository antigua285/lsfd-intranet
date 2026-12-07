import { Suspense } from "react";
import { Fd98Bar, TRAINING_LINKS } from "@/components/Fd98Bar";
import { Breadcrumb } from "@/components/Breadcrumb";
import { notFound, redirect } from "next/navigation";
import { getAccessContext, isTrainer } from "@/lib/access";
import { getTemplate, isMissingProbationTableError, type TemplateCategory } from "@/lib/probation";
import { TemplateEditor } from "./TemplateEditor";

export const metadata = { title: "Modèle de probation | LSFD Intranet" };

export default function TemplatePage() {
  return (
    <div className="fd-page fd-train max-w-4xl mx-auto w-full font-['Calibri','Arial',sans-serif]">
      <Fd98Bar title="Probation" links={TRAINING_LINKS} />
      <Breadcrumb items={[{ label: "Formation", href: "/training" }, { label: "Espace TD", href: "/training/td" }, { label: "Probation", href: "/training/probation" }, { label: "Modèle" }]} />
      <div className="fd-page-head">
        <h1 className="text-xl font-bold text-slate-800 uppercase mt-1">Modèle de probation</h1>
        <p className="text-sm text-slate-500 mb-6">Catégories et checklists communes à tous les carnets. Supprimer une compétence la retire aussi du calcul de progression.</p>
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
  if (!isTrainer(ctx)) notFound();
  let template: TemplateCategory[] = [];
  try {
    template = await getTemplate();
  } catch (error) {
    if (!isMissingProbationTableError(error)) throw error;
    return <p className="text-[13px] text-slate-600">Lance <code className="bg-slate-100 px-1 rounded">npm run db:setup</code> depuis ton PC, puis recharge.</p>;
  }
  return <TemplateEditor initial={template} />;
}
