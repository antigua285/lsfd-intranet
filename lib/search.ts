import "server-only";
import { APP_MODULES } from "@/config/navigation";
import { DOCUMENT_CATEGORIES } from "@/config/documents";
import { canOpenPath, canSee, getVisibleModules, isRecruitOnly, isTrainer, type AccessContext } from "./access";
import { AIROPS_CMD_FLAG, AIROPS_FLAG } from "./airops-shared";
import { DRILL_FLAG } from "./drill-shared";
import { isMissingFormsTableError, listForms } from "./forms";
import { isMissingPersonnelTableError, listPersonnel } from "./personnel";
import { EMPLOYMENT_STATUSES, labelOf } from "./personnel-shared";
import { scoreMatch, tokenize } from "./search-match";

/**
 * Recherche de l'en-tête : pages, documents, personnel et formulaires.
 * Ne renvoie QUE ce que le compte connecté a le droit d'ouvrir (flags des catégories, flags des
 * formulaires, pages réservées aux modérateurs / à la TD / à l'AirOps, recrues en académie).
 */

export const SEARCH_MIN_LENGTH = 2;
export const SEARCH_MAX_LENGTH = 80;

export type SearchItem = { title: string; subtitle?: string; href: string; external?: boolean };
export type SearchGroup = { key: "pages" | "documents" | "personnel" | "forms"; label: string; items: SearchItem[] };

type Who = (ctx: AccessContext) => boolean;
const everyone: Who = () => true;
const admin: Who = (ctx) => ctx.user.isAdmin;
const trainer: Who = isTrainer;
const drill: Who = (ctx) => isTrainer(ctx) || ctx.flags.includes(DRILL_FLAG);
const notRecruit: Who = (ctx) => !isRecruitOnly(ctx.user.isAdmin, ctx.flags);
const airops: Who = (ctx) => ctx.user.isAdmin || ctx.flags.includes(AIROPS_FLAG) || ctx.flags.includes(AIROPS_CMD_FLAG);

/** Pages internes (hors catégories de l'accueil, ajoutées automatiquement) avec des mots-clés pour les retrouver. */
const PAGES: { title: string; href: string; keywords: string; who: Who }[] = [
  { title: "Accueil", href: "/", keywords: "hub home portail", who: everyone },
  { title: "Mon profil", href: "/profile", keywords: "compte mot de passe password photo avatar", who: everyone },
  { title: "Annuaire du personnel", href: "/organization/personnel", keywords: "personnel directory fiche membres effectif roster", who: everyone },
  { title: "Organigramme", href: "/organization", keywords: "organisation charte chart hierarchie commandement", who: everyone },
  { title: "Cartes de révision", href: "/training/cards", keywords: "flashcards revision etude study", who: everyone },
  { title: "Examens", href: "/training/exams", keywords: "exam test evaluation", who: everyone },
  { title: "Mes examens", href: "/training/exams/mine", keywords: "resultats notes copies", who: everyone },
  { title: "Probation", href: "/training/probation", keywords: "probatoire carnet notebook prob", who: everyone },
  { title: "Espace TD", href: "/training/td", keywords: "training division formateurs", who: trainer },
  { title: "Correction des examens", href: "/training/exams/review", keywords: "corriger copies review", who: trainer },
  { title: "Clés et assignation des examens", href: "/training/exams/manage", keywords: "assigner cles examens", who: trainer },
  { title: "Examens pratiques", href: "/training/exams/practical", keywords: "pratique practical evaluation terrain", who: trainer },
  { title: "Gérer les cartes de révision", href: "/training/cards/manage", keywords: "flashcards edition", who: trainer },
  { title: "Modèle de probation", href: "/training/probation/template", keywords: "template carnet", who: trainer },
  { title: "Archives de probation", href: "/training/probation/archives", keywords: "carnets archives", who: trainer },
  { title: "Drill Tower", href: "/drill-tower", keywords: "academie recrues formation", who: drill },
  { title: "Cartes de révision (Drill Tower)", href: "/drill-tower/cards", keywords: "academie flashcards", who: drill },
  { title: "Gérer la Drill Tower", href: "/drill-tower/manage", keywords: "academie promotions cohortes", who: trainer },
  { title: "MDC LSFD (Toughbook)", href: "/toughbook", keywords: "mdc toughbook medic protocoles doses tablette", who: notRecruit },
  { title: "Air Operations", href: "/airops", keywords: "airops helicoptere pilotes aviation", who: airops },
  { title: "Cartes aéronautiques", href: "/airops/charts", keywords: "airops aviation charts sectional", who: airops },
  { title: "Formulaires de vol", href: "/airops/forms", keywords: "airops logbook vol", who: airops },
  { title: "Administration", href: "/admin", keywords: "admin comptes utilisateurs moderation", who: admin },
  { title: "Flags et accès", href: "/admin/access", keywords: "admin flags permissions categories", who: admin },
  { title: "Gérer les examens", href: "/admin/exams", keywords: "admin examens edition", who: admin },
  { title: "Gérer les formulaires", href: "/admin/forms", keywords: "admin formulaires rapports edition", who: admin },
  { title: "Grades", href: "/admin/ranks", keywords: "admin grades rangs ranks", who: admin },
  { title: "Rapports reçus", href: "/admin/reports", keywords: "admin rapports soumissions inbox", who: admin },
  { title: "Modifier l'organigramme", href: "/organization/edit", keywords: "admin organisation edition", who: admin },
  { title: "Modifier la carte", href: "/map/edit", keywords: "admin carte map edition", who: admin },
];

const LIMITS = { pages: 6, documents: 6, personnel: 8, forms: 5 } as const;

function top<T extends SearchItem>(scored: { item: T; score: number }[], limit: number): T[] {
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, "fr"))
    .slice(0, limit)
    .map((s) => s.item);
}

export async function searchSite(ctx: AccessContext, rawQuery: string): Promise<SearchGroup[]> {
  const q = rawQuery.trim().slice(0, SEARCH_MAX_LENGTH);
  const tokens = tokenize(q);
  if (q.length < SEARCH_MIN_LENGTH || tokens.length === 0) return [];

  const groups: SearchGroup[] = [];

  /* Pages : catégories visibles de l'accueil + pages internes autorisées */
  const visibleModules = await getVisibleModules();
  const seen = new Set<string>();
  const pageCandidates: { item: SearchItem; score: number }[] = [];
  for (const mod of visibleModules) {
    const external = /^https?:\/\//.test(mod.link);
    seen.add(mod.link);
    pageCandidates.push({ item: { title: mod.title, subtitle: mod.desc, href: mod.link, external }, score: scoreMatch(mod.title, mod.desc, tokens) });
  }
  const moduleLinks = new Set(APP_MODULES.map((m) => m.link));
  for (const page of PAGES) {
    if (seen.has(page.href)) continue;
    // Une catégorie de l'accueil masquée ne doit pas réapparaître par la petite porte.
    if (moduleLinks.has(page.href)) continue;
    if (!page.who(ctx) || !canOpenPath(ctx, page.href)) continue;
    pageCandidates.push({ item: { title: page.title, href: page.href }, score: scoreMatch(page.title, page.keywords, tokens) });
  }
  const pages = top(pageCandidates, LIMITS.pages);
  if (pages.length) groups.push({ key: "pages", label: "Pages", items: pages });

  /* Documents (manuels) : seulement si la catégorie Documentation est ouverte à ce compte */
  if (canOpenPath(ctx, "/documents")) {
    const docs = top(
      DOCUMENT_CATEGORIES.flatMap((cat) =>
        cat.documents.map((d) => ({
          item: { title: d.title, subtitle: `${cat.title} · ${d.type} · ${d.date}`, href: d.link },
          score: scoreMatch(d.title, `${cat.title} ${d.type} ${d.date}`, tokens),
        }))
      ),
      LIMITS.documents
    );
    if (docs.length) groups.push({ key: "documents", label: "Documents", items: docs });
  }

  /* Personnel et formulaires : lus en base, en parallèle */
  const [people, forms] = await Promise.all([
    canOpenPath(ctx, "/organization/personnel")
      ? listPersonnel().catch((error) => {
          if (isMissingPersonnelTableError(error)) return [];
          throw error;
        })
      : Promise.resolve([]),
    canOpenPath(ctx, "/forms")
      ? listForms({ onlyPublished: true }).catch((error) => {
          if (isMissingFormsTableError(error)) return [];
          throw error;
        })
      : Promise.resolve([]),
  ]);

  const personnel = top(
    people.map((p) => {
      const name = `${p.firstName} ${p.lastName}`;
      const status = p.employmentStatus && p.employmentStatus !== "actif" ? ` · ${labelOf(EMPLOYMENT_STATUSES, p.employmentStatus)}` : "";
      return {
        item: { title: name, subtitle: `${p.grade} | ${p.station}${status}`, href: `/organization/personnel/${p.userId}` },
        // « Nom Prénom » doit aussi marcher.
        score: scoreMatch(name, `${p.lastName} ${p.firstName} ${p.grade} ${p.station}`, tokens),
      };
    }),
    LIMITS.personnel
  );
  if (personnel.length) groups.push({ key: "personnel", label: "Personnel", items: personnel });

  const formItems = top(
    forms
      .filter((f) => canSee(ctx, f.flags))
      .map((f) => ({ item: { title: f.title, subtitle: f.subtitle || undefined, href: `/forms/${f.id}` }, score: scoreMatch(f.title, f.subtitle, tokens) })),
    LIMITS.forms
  );
  if (formItems.length) groups.push({ key: "forms", label: "Formulaires", items: formItems });

  return groups;
}
