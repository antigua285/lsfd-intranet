/** Manuels et documents du département : liste partagée par la page Documents et la recherche de l'en-tête. */
export type DocumentEntry = { id: number; title: string; date: string; type: "DOC" | "PDF"; link: string };
export type DocumentCategory = { id: string; title: string; documents: DocumentEntry[] };

export const DOCUMENT_CATEGORIES: DocumentCategory[] = [
  {
    id: "admin",
    title: "ADMINISTRATIVE & HR",
    documents: [
      { id: 10, title: "INTERNAL REGULATION & ETHICAL AND MORAL STANDARDS", date: "2024", type: "DOC", link: "/documents/ethics" },
      { id: 11, title: "RADIO PROCEDURES", date: "2025", type: "DOC", link: "/documents/radio" },
      { id: 12, title: "UNIFORM SPECIFICATION", date: "2023", type: "DOC", link: "/documents/uniform" },
    ],
  },
  {
    id: "ems",
    title: "EMS MATERIAL",
    documents: [
      { id: 1, title: "B1 - PREHOSPITAL CARE TREATMENT - GENERAL PATIENT CARE", date: "2026", type: "PDF", link: "/documents/book1" },
      { id: 2, title: "B2 - PREHOSPITAL CARE TREATMENT - TREATMENT PROTOCOLS", date: "2026", type: "PDF", link: "/documents/book2" },
      { id: 3, title: "B3 - PREHOSPITAL CARE TREATMENT - PARAMEDIC", date: "2026", type: "PDF", link: "/documents/book3" },
      { id: 4, title: "B4 - PREHOSPITAL CARE TREATMENT - MASS CASUALTY INCIDENTS", date: "2026", type: "PDF", link: "/documents/book4" },
    ],
  },
  {
    id: "fire",
    title: "FIRE SUPPRESSION & RESCUE",
    documents: [
      { id: 5, title: "B5 - GENERAL OPERATIONS", date: "2025", type: "PDF", link: "/documents/fire1" },
      { id: 6, title: "B6 - STRATEGIES & SECURITY", date: "2026", type: "PDF", link: "/documents/fire2" },
      { id: 7, title: "B7 - VENTILATION TECHNIQUES", date: "2026", type: "PDF", link: "/documents/fire3" },
      { id: 8, title: "B8 - SEARCH & RESCUE", date: "2026", type: "PDF", link: "/documents/fire4" },
      { id: 9, title: "B9 - OPERATIONAL SPECIFICITIES", date: "2026", type: "PDF", link: "/documents/fire5" },
      { id: 13, title: "B10 - VEHICLE RESCUE", date: "2026", type: "PDF", link: "/documents/vehiclerescue" },
    ],
  },
];
