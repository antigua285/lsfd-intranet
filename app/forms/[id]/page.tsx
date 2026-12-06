import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { canSee, getAccessContext } from "@/lib/access";
import { getForm, isMissingFormsTableError } from "@/lib/forms";
import { listFeatures } from "@/lib/map";
import { UUID_PATTERN } from "@/lib/validation";
import { FormFiller, type PointOption } from "../FormFiller";

export const metadata = { title: "Formulaire | LSFD Intranet" };

export default function FillFormPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="fd-page max-w-5xl mx-auto w-full font-['Calibri','Arial',sans-serif]">
      {/* Style fd98 : barre de titre de la page */}
      <div className="fd-only fd-homebar">
        <span className="fd-homebox">Formulaire</span>
        <nav className="fd-homebtns" aria-label="Raccourcis">
          <Link href="/forms">FORMS</Link>
          <Link href="/">HOME</Link>
        </nav>
      </div>
      <Suspense fallback={<p className="text-sm text-slate-500">Chargement…</p>}>
        <FillContent params={params} />
      </Suspense>
    </div>
  );
}

async function FillContent({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getAccessContext();
  if (!ctx) redirect("/login");
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();

  let form;
  try {
    form = await getForm(id);
  } catch (error) {
    if (isMissingFormsTableError(error)) notFound();
    throw error;
  }
  if (!form || !form.published || !canSee(ctx, form.flags)) notFound();

  // Points de la carte dont le formulaire a besoin (ex. les bornes), triés par nom.
  const kinds = new Set(form.definition.fields.filter((f) => f.type === "feature").map((f) => f.featureKind));
  const pointOptions: Record<string, PointOption[]> = {};
  if (kinds.size > 0) {
    for (const feature of await listFeatures()) {
      if (!kinds.has(feature.kind)) continue;
      const number = feature.code ? ` (${feature.code})` : feature.details.number ? ` (${feature.details.number})` : "";
      (pointOptions[feature.kind] ??= []).push({ id: feature.id, label: `${feature.name}${number}` });
    }
    for (const list of Object.values(pointOptions)) list.sort((a, b) => a.label.localeCompare(b.label, "fr", { numeric: true }));
  }

  return (
    <div className={form.definition.allowAttachments === true ? "" : "max-w-3xl mx-auto"}>
      <Link href="/forms" className="fd-back text-[12px] text-slate-500 hover:underline">← Tous les formulaires</Link>
      <header className="fd-form-head mt-2 mb-5 pb-3 border-b-2 border-slate-800">
        <h1 className="text-xl font-bold text-slate-900 uppercase">{form.title}</h1>
        {form.subtitle && <p className="text-[15px] text-slate-700">{form.subtitle}</p>}
        {form.headerLines.map((line, i) => (
          <p key={i} className="text-[13px] text-slate-600">{line}</p>
        ))}
      </header>
      <FormFiller formId={form.id} fields={form.definition.fields} pointOptions={pointOptions} allowAttachments={form.definition.allowAttachments === true} />
      {form.footer && <p className="fd-form-foot mt-6 text-[12px] italic text-slate-600 whitespace-pre-wrap">{form.footer}</p>}
    </div>
  );
}
