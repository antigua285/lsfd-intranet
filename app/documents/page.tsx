"use client";

import Link from "next/link";
import { useState } from "react";
import { DOCUMENT_CATEGORIES, type DocumentCategory } from "@/config/documents";
import { matchesQuery } from "@/lib/search-match";

// Composant réutilisable pour chaque catégorie (Accordéon)
function CategoryAccordion({ category }: { category: DocumentCategory }) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div className="fd-cat mb-3 border border-slate-300 rounded bg-white overflow-hidden shadow-sm font-['Calibri','Arial',sans-serif]">
      {/* En-tête cliquable */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="fd-cat-btn w-full flex justify-between items-center bg-slate-100 hover:bg-slate-200 transition-colors px-4 py-3"
      >
        <span className="fd-cat-title font-bold text-slate-800 text-[14px] tracking-wide">{category.title}</span>
        
        {/* Icône Chevron dynamique */}
        <svg 
          xmlns="http://www.w3.org/2000/svg" 
          fill="none" 
          viewBox="0 0 24 24" 
          strokeWidth={2} 
          stroke="currentColor" 
          className={`fd-cat-chev w-4 h-4 text-slate-500 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
        </svg>
      </button>

      {/* Liste des documents (visible si isOpen est true) */}
      {isOpen && (
        <div className="fd-cat-list border-t border-slate-200">
          <ul className="flex flex-col">
            {category.documents.map((doc) => (
              <li key={doc.id} className="border-b border-slate-100 last:border-0">
                <Link 
                  href={doc.link}
                  className="fd-doc flex justify-between items-center px-4 py-2.5 hover:bg-slate-50 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    {/* Icône de fichier */}
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="fd-doc-ico w-4 h-4 text-red-600 group-hover:text-red-700">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                    </svg>
                    <span className="fd-doc-title text-[13px] text-slate-700 font-medium group-hover:text-slate-900">{doc.title}</span>
                  </div>
                  <span className="fd-doc-date text-[11px] text-slate-400">{doc.date}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// Page principale
export default function DocumentsPage() {
  const [filter, setFilter] = useState("");
  const categories = DOCUMENT_CATEGORIES.map((c) => ({
    ...c,
    documents: c.documents.filter((d) => matchesQuery(`${d.title} ${c.title} ${d.date}`, filter)),
  })).filter((c) => c.documents.length > 0);

  return (
    <div className="fd-docs flex flex-col h-full max-w-5xl mx-auto w-full">
      {/* Style fd98 : barre de titre de la page, bouton retour à l'accueil */}
      <div className="fd-only fd-homebar">
        <span className="fd-homebox">Documents</span>
        <nav className="fd-homebtns" aria-label="Raccourcis">
          <Link href="/">HOME</Link>
        </nav>
      </div>

      {/* En-tête de la page */}
      <div className="fd-docs-head mb-6">
        <h1 className="text-xl font-bold text-slate-800 font-['Calibri','Arial',sans-serif] uppercase">Documents & Protocols</h1>
        <p className="text-sm text-slate-500 font-['Calibri','Arial',sans-serif]">
          Central repository for all LSFD manuals, SOPs, and administrative forms.
        </p>
      </div>

      {/* Zone de recherche spécifique aux documents (Optionnel mais très utile) */}
      <div className="fd-docs-filter mb-6">
        <input 
          type="text" 
          placeholder="Filter documents by name or keyword..."
          aria-label="Filtrer les documents"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="w-full p-2 border border-slate-300 rounded shadow-sm text-sm font-['Calibri','Arial',sans-serif] focus:outline-none focus:border-slate-500"
        />
      </div>

      {/* Affichage dynamique des catégories */}
      <div className="flex flex-col">
        {categories.map((category) => (
          <CategoryAccordion key={category.id} category={category} />
        ))}
        {categories.length === 0 && (
          <p className="fd-docs-empty text-[13px] text-slate-500 border border-slate-200 rounded p-4">Aucun document ne correspond à « {filter.trim()} ».</p>
        )}
      </div>
    </div>
  );
}