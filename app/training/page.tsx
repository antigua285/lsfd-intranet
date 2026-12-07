import { Suspense } from "react";
import Link from "next/link";
import { Fd98Bar } from "@/components/Fd98Bar";
import { getAccessContext, isTrainer } from "@/lib/access";
import { countAssignedPending } from "@/lib/exams";

export const metadata = { title: "Formation | LSFD Intranet" };

const SECTIONS = [
  { href: "/training/cards", title: "Cartes de révision", desc: "Accéder aux révisions via flashcards." },
  { href: "/training/exams", title: "Examens", desc: "Accéder à l'espace examens et résultats." },
  { href: "/training/probation", title: "Probation", desc: "Accéder au carnet de suivi des compétences." },
];

async function PendingBadge() {
  const ctx = await getAccessContext();
  if (!ctx) return null;
  let n = 0;
  try {
    n = await countAssignedPending(ctx.user.id);
  } catch {
    return null; // base pas encore à jour : pas de pastille
  }
  if (n === 0) return null;
  return <span data-testid="pending-exams" className="fd-badge inline-block mt-2 text-[11px] font-bold rounded-full bg-[#c00d0d] text-white px-2 py-0.5">{n} à passer</span>;
}

/** Accès à l'Espace TD : petit bouton gris dans la barre bleue, réservé à la Training Division et aux modérateurs. */
async function TdButton() {
  const ctx = await getAccessContext();
  if (!ctx || !isTrainer(ctx)) return null;
  return <Link href="/training/td" data-testid="td-card" title="Accéder à la gestion des formations et examens">ESPACE TD</Link>;
}

export default function TrainingPage() {
  return (
    <div className="fd-page fd-train max-w-4xl mx-auto w-full font-['Calibri','Arial',sans-serif]">
      <Fd98Bar title="Training" links={[{ href: "/", label: "HOME" }]}>
        <Suspense fallback={null}><TdButton /></Suspense>
      </Fd98Bar>
      <div className="fd-page-head">
        <h1 className="text-xl font-bold text-slate-800 uppercase">Formation</h1>
        <p className="text-sm text-slate-500 mb-6">Révisions, examens et suivi de probation.</p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-3">
        {SECTIONS.map((s) => (
          <li key={s.href}>
            <Link href={s.href} className="fd-item block h-full border border-slate-200 rounded-lg p-4 hover:border-[#0d2644] hover:bg-slate-50 transition-colors">
              <p className="text-[15px] font-bold text-slate-800">{s.title}</p>
              <p className="text-[13px] text-slate-500">{s.desc}</p>
              {s.href === "/training/exams" && <Suspense fallback={null}><PendingBadge /></Suspense>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
