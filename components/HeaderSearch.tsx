"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Item = { title: string; subtitle?: string; href: string; external?: boolean };
type Group = { key: string; label: string; items: Item[] };

const MIN_LENGTH = 2;

/**
 * Barre de recherche de l'en-tête : pages, documents, personnel, formulaires.
 * Résultats filtrés côté serveur (/api/search) selon les flags du compte.
 * Clavier : Ctrl+K ou « / » pour l'ouvrir, flèches pour choisir, Entrée pour ouvrir, Échap pour fermer.
 */
export function HeaderSearch({ autoFocusKey }: { autoFocusKey?: number }) {
  const router = useRouter();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  // Dernière réponse reçue, avec la recherche à laquelle elle répond.
  const [result, setResult] = useState<{ q: string; groups: Group[] | null } | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const trimmed = query.trim();
  const groups = result?.groups ?? [];
  const flat = groups.flatMap((g) => g.items);
  const status = trimmed.length < MIN_LENGTH ? "idle" : result?.q !== trimmed ? "loading" : result.groups ? "done" : "error";
  // Position de chaque groupe dans la liste « à plat » (navigation au clavier).
  const offsets = groups.map((_, gi) => groups.slice(0, gi).reduce((n, g) => n + g.items.length, 0));

  // Requête au serveur, avec un léger délai pendant la frappe ; une réponse périmée est ignorée.
  useEffect(() => {
    if (trimmed.length < MIN_LENGTH) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, { signal: controller.signal, cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { groups: Group[] };
        setResult({ q: trimmed, groups: data.groups });
        setActive(0);
      } catch (error) {
        if ((error as Error).name !== "AbortError") setResult({ q: trimmed, groups: null });
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed]);

  // Raccourcis globaux : Ctrl/Cmd+K partout, « / » hors champ de saisie.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = !!target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Clic en dehors : on referme la liste.
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  // Style fd98 : la loupe de l'accueil demande l'ouverture de la barre.
  useEffect(() => {
    if (autoFocusKey) inputRef.current?.focus(); // onFocus ouvre la liste
  }, [autoFocusKey]);

  function go(item: Item) {
    setOpen(false);
    setQuery("");
    inputRef.current?.blur();
    if (item.external) window.open(item.href, "_blank", "noopener,noreferrer");
    else router.push(item.href);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      if (query) setQuery("");
      else inputRef.current?.blur();
      setOpen(false);
      return;
    }
    if (!flat.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % flat.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i - 1 + flat.length) % flat.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = flat[active];
      if (item) go(item);
    }
  }

  const showPanel = open && trimmed.length >= MIN_LENGTH;

  return (
    <div ref={boxRef} className="relative w-full max-w-md">
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 text-slate-400">
          <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
        </svg>
      </div>
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        aria-label="Rechercher sur l'intranet"
        aria-expanded={showPanel}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showPanel && flat.length ? `${listId}-${active}` : undefined}
        data-testid="header-search"
        value={query}
        maxLength={80}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder="Rechercher personnel, pages, documents…"
        className="w-full bg-slate-50 border border-slate-300 rounded pl-9 pr-12 py-1.5 text-[13px] text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-500 focus:bg-white transition-colors shadow-sm"
      />
      {!query && <kbd className="hidden md:block absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-[10px] text-slate-400 border border-slate-200 rounded px-1 bg-white">Ctrl K</kbd>}

      {showPanel && (
        <div
          id={listId}
          role="listbox"
          data-testid="header-search-results"
          className="absolute left-0 right-0 top-full mt-1 max-h-[70vh] overflow-y-auto rounded border border-slate-200 bg-white shadow-lg z-50 text-left"
        >
          {status === "loading" && flat.length === 0 && <p className="px-3 py-2.5 text-[12px] text-slate-500">Recherche…</p>}
          {status === "error" && <p className="px-3 py-2.5 text-[12px] text-red-600">La recherche est indisponible pour le moment.</p>}
          {status === "done" && flat.length === 0 && <p className="px-3 py-2.5 text-[12px] text-slate-500">Aucun résultat pour « {trimmed} ».</p>}
          {groups.map((group, gi) => (
            <div key={group.key} role="group" aria-label={group.label}>
              <p className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50 border-b border-slate-100">{group.label}</p>
              {group.items.map((item, ii) => {
                const i = offsets[gi] + ii;
                const selected = i === active;
                return (
                  <div
                    key={`${group.key}-${item.href}`}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={selected}
                    onMouseEnter={() => setActive(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => go(item)}
                    className={`px-3 py-2 cursor-pointer border-l-2 ${selected ? "bg-slate-100 border-red-600" : "border-transparent"}`}
                  >
                    <p className="text-[13px] font-medium text-slate-800 truncate">
                      {item.title}
                      {item.external && <span className="ml-1 text-[10px] text-slate-400">↗</span>}
                    </p>
                    {item.subtitle && <p className="text-[11px] text-slate-500 truncate">{item.subtitle}</p>}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
