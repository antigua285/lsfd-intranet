import { Suspense } from "react";
import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { requireUser } from "@/lib/auth";
import { listPersonnel } from "@/lib/personnel";
import { Directory } from "./Directory";

export const metadata = { title: "Personnel | LSFD Intranet" };

export default function PersonnelPage() {
  return (
    <div className="fd-page max-w-5xl mx-auto w-full font-['Calibri','Arial',sans-serif]">
      {/* Style fd98 : barre de titre de la page */}
      <div className="fd-only fd-homebar">
        <span className="fd-homebox">Personnel</span>
        <nav className="fd-homebtns" aria-label="Raccourcis">
          <Link href="/organization">ORGANIZATION</Link>
          <Link href="/">HOME</Link>
        </nav>
      </div>
      <Breadcrumb items={[{ label: "Accueil", href: "/" }, { label: "Organization & Personnel Directory", href: "/organization" }, { label: "Personnel" }]} />
      <div className="fd-page-head">
        <h1 className="text-xl font-bold text-slate-800 uppercase mt-1">Personnel</h1>
        <p className="text-sm text-slate-500 mb-5">Fiche de personnel interne</p>
      </div>
      <Suspense fallback={<p className="text-sm text-slate-500">Chargement…</p>}>
        <Content />
      </Suspense>
    </div>
  );
}

async function Content() {
  await requireUser();
  const people = await listPersonnel();
  return <Directory people={people} />;
}
