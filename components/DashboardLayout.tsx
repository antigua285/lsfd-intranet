"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";

interface DashboardLayoutProps {
  children: ReactNode;
  /** Bloc profil affiché à droite du header (rendu côté serveur). */
  userSlot: ReactNode;
  /** Liens du menu latéral (rendus côté serveur, filtrés par flags). */
  navSlot: ReactNode;
  /** Icône tablette vers le Toughbook (rendue côté serveur). */
  toughbookSlot?: ReactNode;
}

/** Pages au style fd98 (fin des années 90) : menu latéral toujours déroulé, cadre gris biseauté. */
const RETRO_PATHS = new Set(["/", "/documents"]);
/** Sections entières au style fd98 (la page et toutes ses sous-pages). */
const RETRO_SECTIONS = ["/organization", "/forms", "/reports", "/training", "/drill-tower"];

function isRetroPath(pathname: string): boolean {
  return RETRO_PATHS.has(pathname) || RETRO_SECTIONS.some((s) => pathname === s || pathname.startsWith(`${s}/`));
}

export function DashboardLayout({ children, userSlot, navSlot, toughbookSlot }: DashboardLayoutProps) {
  const pathname = usePathname();
  // La page de connexion s'affiche seule : ni header, ni menu latéral
  const isLoginPage = pathname === "/login";
  const isRetro = isRetroPath(pathname);

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  // Le Toughbook LSFD MDC s'affiche en plein écran, sans header ni menu du site
  if (pathname === "/toughbook" || pathname.startsWith("/toughbook/")) {
    return <main className="flex-1 overflow-hidden">{children}</main>;
  }

  if (isLoginPage) {
    return <main className="flex-1 overflow-y-auto bg-slate-100">{children}</main>;
  }

  return (
    <div className={`flex flex-1 overflow-hidden${isRetro ? " fd98" : ""}`}>
      {/* Pages modernes : menu latéral repliable */}
      {!isRetro && <Sidebar isOpen={isSidebarOpen} linksSlot={navSlot} />}
      {/* Pages fd98 : menu latéral du style fd98, toujours déroulé */}
      {isRetro && <div className="fd-side"><Sidebar isOpen linksSlot={navSlot} profileSlot={userSlot} /></div>}

      <div className="flex flex-col flex-1 overflow-hidden">
        <Header
          toggleSidebar={toggleSidebar}
          showBurger={!isRetro} // Pas de burger sur les pages fd98 (menu toujours déroulé)
          userSlot={userSlot}
          toughbookSlot={toughbookSlot}
        />
        <main className="fd-main flex-1 overflow-y-auto p-6 bg-white">
          {children}
        </main>
      </div>
    </div>
  );
}
