import Link from "next/link";
import type { ReactNode } from "react";

/** Barre de titre bleue des pages au thème 98 (visible seulement sous .fd98), boutons gris à droite. */
export function Fd98Bar({ title, links, children }: { title: string; links: { href: string; label: string }[]; children?: ReactNode }) {
  return (
    <div className="fd-only fd-homebar">
      <span className="fd-homebox">{title}</span>
      <nav className="fd-homebtns" aria-label="Raccourcis">
        {children}
        {links.map((l) => (
          <Link key={l.href} href={l.href}>{l.label}</Link>
        ))}
      </nav>
    </div>
  );
}

/** Raccourcis standard des sous-pages de la Formation. */
export const TRAINING_LINKS = [
  { href: "/training", label: "TRAINING" },
  { href: "/", label: "HOME" },
];

/** Raccourcis standard des sous-pages de la Drill Tower. */
export const DRILL_LINKS = [
  { href: "/drill-tower", label: "DRILL TOWER" },
  { href: "/", label: "HOME" },
];
