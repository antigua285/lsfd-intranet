"use client";

import { forwardRef, useState } from "react";
import { answerText, checkedIds, type Attachment, type FormContent, type FormField } from "@/lib/forms-types";

/** Format Letter (8,5 × 11 pouces) à 96 dpi : sert au PDF et au PNG. */
export const PAPER_WIDTH = 816;
export const PAPER_HEIGHT = 1056;
export const PAPER_MARGIN = 48;

type Props = {
  content: FormContent;
  answers?: Record<string, string>;
  labels?: Record<string, string>;
  testId?: string;
  /** Pièces jointes (liens d'images) : annexées en fin de rapport, une par bloc. */
  attachments?: Attachment[];
};

type Row = FormField[];

/** Les champs « demi-largeur » consécutifs se placent côte à côte, comme sur les formulaires papier. */
function toRows(fields: FormField[]): Row[] {
  const rows: Row[] = [];
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i];
    const next = fields[i + 1];
    if (f.width === "half" && next?.width === "half") {
      rows.push([f, next]);
      i++;
    } else rows.push([f]);
  }
  return rows;
}

const INK = "#000";
/** Hauteur maximale d'une image sur le papier : elle tient toujours sur une page. */
const IMAGE_MAX_HEIGHT = 420;
/** Une pièce jointe peut occuper presque toute une page. */
const ATTACHMENT_MAX_HEIGHT = 780;

/* Formulaire administratif « fin des années 90 » : cases encadrées et numérotées, sections lettrées sur bandeau noir,
   réponses tapées à la machine (Courier), titres en Times, numéro de formulaire et révision dans les marges. */
const SANS = "Arial, Helvetica, sans-serif";
const SERIF = '"Times New Roman", Times, serif';
const TYPE = '"Courier New", Courier, monospace';
const LINE = `1px solid ${INK}`;
/** Une ligne du formulaire : cadre noir, les lignes se chevauchent d'un pixel pour former une grille continue. */
const ROW: React.CSSProperties = { display: "flex", border: LINE, marginTop: -1, breakInside: "avoid" };
const CELL: React.CSSProperties = { flex: 1, minWidth: 0, padding: "3px 6px 5px", boxSizing: "border-box" };
const LABEL: React.CSSProperties = { fontFamily: SANS, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".02em", lineHeight: 1.2 };
const ANSWER: React.CSSProperties = { fontFamily: TYPE, fontSize: 14, lineHeight: "20px", minHeight: 20, overflowWrap: "anywhere", whiteSpace: "pre-wrap", marginTop: 2 };

/** Numéro de formulaire stable, tiré du titre (ex. « LSFD-412 »), comme les références imprimées en marge. */
export function formNumber(title: string): string {
  let h = 0;
  for (const ch of title.toUpperCase()) h = (h * 31 + ch.charCodeAt(0)) % 900;
  return `LSFD-${100 + h}`;
}

/** Numérote les cases à remplir (1, 2, 3…) et lettre les sections (A, B, C…). */
function numbering(fields: FormField[]): { items: Record<string, number>; sections: Record<string, string> } {
  const items: Record<string, number> = {};
  const sections: Record<string, string> = {};
  let n = 0;
  let s = 0;
  for (const f of fields) {
    if (f.type === "heading") sections[f.id] = String.fromCharCode(65 + (s++ % 26));
    else if (f.type !== "note") items[f.id] = ++n;
  }
  return { items, sections };
}

/**
 * Le « papier officiel » : en-tête (sceau + administration + titre), grille de cases numérotées, sections lettrées,
 * cadre « réservé à l'administration » et références de bas de page. Un seul composant pour l'aperçu, le rapport reçu,
 * le PDF et le PNG. Les styles sont écrits en ligne pour que l'export soit identique à l'écran.
 */
export const FormPaper = forwardRef<HTMLDivElement, Props>(function FormPaper(
  { content, answers = {}, labels = {}, testId = "form-paper", attachments = [] },
  ref
) {
  const [sealOk, setSealOk] = useState(true);
  const rows = toRows(content.definition.fields);
  const num = numbering(content.definition.fields);
  const ref98 = formNumber(content.title);

  return (
    <div
      ref={ref}
      data-testid={testId}
      style={{
        width: PAPER_WIDTH,
        minHeight: PAPER_HEIGHT,
        boxSizing: "border-box",
        padding: `${PAPER_MARGIN}px 52px`,
        background: "#fff",
        color: INK,
        fontFamily: SANS,
        fontSize: 13,
        lineHeight: 1.35,
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Références en marge haute */}
      <div data-row style={{ display: "flex", justifyContent: "space-between", fontFamily: TYPE, fontSize: 10, marginBottom: 6 }}>
        <span>CITY OF LOS SANTOS</span>
        <span>FORM {ref98} (REV. 06/98)</span>
      </div>

      {/* En-tête : sceau, administration, titre */}
      <div data-row style={{ display: "flex", gap: 14, alignItems: "center", borderTop: `3px double ${INK}`, borderBottom: `3px double ${INK}`, padding: "8px 0", marginBottom: 10 }}>
        <div style={{ width: 80, height: 80, flexShrink: 0 }}>
          {sealOk && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src="/seal.png"
              alt=""
              width={80}
              height={80}
              style={{ width: 80, height: 80, objectFit: "contain", display: "block", filter: "grayscale(1) contrast(1.15)" }}
              onError={() => setSealOk(false)}
            />
          )}
        </div>
        <div style={{ flex: 1, textAlign: "center" }}>
          <div style={{ fontFamily: SERIF, fontSize: 12, letterSpacing: ".18em", textTransform: "uppercase" }}>Los Santos Fire Department</div>
          <div style={{ fontFamily: SERIF, fontSize: 22, fontWeight: 700, textTransform: "uppercase", lineHeight: 1.15, marginTop: 2 }}>{content.title}</div>
          {content.subtitle && <div style={{ fontFamily: SERIF, fontSize: 15, fontStyle: "italic", marginTop: 2 }}>{content.subtitle}</div>}
          {content.headerLines.map((line, i) => (
            <div key={i} style={{ fontFamily: SERIF, fontSize: 12, marginTop: 1 }}>
              {line}
            </div>
          ))}
        </div>
        <div style={{ width: 80, flexShrink: 0, border: LINE, padding: "3px 4px", alignSelf: "stretch", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div style={{ ...LABEL, fontSize: 8 }}>Dossier n°</div>
          <div style={{ borderBottom: `1px dotted ${INK}`, height: 14 }} />
          <div style={{ ...LABEL, fontSize: 8 }}>Classement</div>
          <div style={{ borderBottom: `1px dotted ${INK}`, height: 14 }} />
        </div>
      </div>
      <div data-row style={{ fontFamily: SANS, fontSize: 9, textAlign: "center", marginBottom: 10 }}>
        TAPER OU ÉCRIRE EN MAJUSCULES À L&apos;ENCRE NOIRE · REMPLIR TOUTES LES CASES APPLICABLES
      </div>

      {rows.map((row) => (
        <PaperRow key={row[0].id} row={row} answers={answers} labels={labels} num={num} />
      ))}

      {attachments.length > 0 && (
        <div data-row style={{ ...ROW, marginTop: 14, background: INK, color: "#fff", padding: "3px 6px", fontWeight: 700, fontSize: 12, textTransform: "uppercase", letterSpacing: ".04em" }}>
          Annexes — pièces jointes ({attachments.length})
        </div>
      )}
      {attachments.map((a, i) => (
        <AttachmentBlock key={`${i}-${a.url}`} attachment={a} index={i} />
      ))}

      {/* Cadre réservé à l'administration */}
      <div data-row style={{ marginTop: 16 }}>
        <div style={{ ...ROW, marginTop: 0, background: "#e6e6e6" }}>
          <div style={{ ...CELL, ...LABEL, padding: "3px 6px" }}>Réservé à l&apos;administration — ne rien inscrire dans ce cadre</div>
        </div>
        <div style={ROW}>
          <div style={CELL}><div style={LABEL}>Reçu le</div><div style={{ height: 22 }} /></div>
          <div style={{ ...CELL, borderLeft: LINE }}><div style={LABEL}>Enregistré par</div></div>
          <div style={{ ...CELL, borderLeft: LINE }}><div style={LABEL}>Visa / cachet</div></div>
        </div>
      </div>

      {/* Pied de page : note du formulaire et références */}
      <div data-row style={{ marginTop: "auto", paddingTop: 18 }}>
        {content.footer && <div style={{ fontFamily: SERIF, fontSize: 11, fontStyle: "italic", whiteSpace: "pre-wrap", marginBottom: 6 }}>{content.footer}</div>}
        <div style={{ display: "flex", justifyContent: "space-between", borderTop: LINE, paddingTop: 3, fontFamily: TYPE, fontSize: 9 }}>
          <span>{ref98} (Rev. 06/98)</span>
          <span>LES ÉDITIONS PRÉCÉDENTES NE SONT PLUS VALABLES</span>
        </div>
      </div>
    </div>
  );
});

/** Une pièce jointe : l'image s'affiche dès qu'elle est chargée (réserve de place + repli si le lien est mort). */
function AttachmentBlock({ attachment, index }: { attachment: Attachment; index: number }) {
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  return (
    <div data-row data-attachment style={{ ...ROW, display: "block", padding: "3px 6px 8px" }}>
      <div style={{ ...LABEL, marginBottom: 6 }}>
        Annexe {index + 1}
        {attachment.caption ? ` — ${attachment.caption}` : ""}
      </div>
      {state === "error" ? (
        <div style={{ height: 64, border: `1px dashed ${INK}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontFamily: TYPE }}>
          IMAGE INDISPONIBLE (LIEN SUPPRIMÉ OU INACCESSIBLE)
        </div>
      ) : (
        <div style={{ minHeight: state === "loading" ? 64 : 0, background: state === "loading" ? "#f1f1f1" : undefined }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={attachment.url}
            alt={attachment.caption || `Pièce jointe ${index + 1}`}
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="async"
            data-attachment-img
            onLoad={() => setState("ok")}
            onError={() => setState("error")}
            style={{ display: "block", margin: "0 auto", maxWidth: "100%", maxHeight: ATTACHMENT_MAX_HEIGHT, objectFit: "contain", visibility: state === "ok" ? "visible" : "hidden", height: state === "ok" ? undefined : 0 }}
          />
        </div>
      )}
    </div>
  );
}

type Numbering = ReturnType<typeof numbering>;

/** Intitulé d'une case : « 3. NOM » */
function CellLabel({ field, num }: { field: FormField; num: Numbering }) {
  const n = num.items[field.id];
  return <div style={LABEL}>{n ? `${n}. ` : ""}{field.label}</div>;
}

function PaperRow({ row, answers, labels, num }: { row: Row; answers: Record<string, string>; labels: Record<string, string>; num: Numbering }) {
  const first = row[0];
  if (first.type === "heading") {
    return (
      <div data-row style={{ ...ROW, marginTop: 10, background: INK, color: "#fff", padding: "3px 6px", fontWeight: 700, fontSize: 12, textTransform: "uppercase", letterSpacing: ".04em" }}>
        Section {num.sections[first.id]} — {first.label}
      </div>
    );
  }
  if (first.type === "note") {
    return (
      <div data-row style={{ ...ROW, display: "block", padding: "4px 6px", background: "#f2f2f2", fontFamily: SERIF, fontSize: 12, fontStyle: "italic", whiteSpace: "pre-wrap" }}>
        {first.label}
      </div>
    );
  }
  if (first.type === "image") {
    const src = answers[first.id];
    return (
      <div data-row style={{ ...ROW, display: "block", padding: "3px 6px 8px" }}>
        <CellLabel field={first} num={num} />
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={first.label} referrerPolicy="no-referrer" style={{ display: "block", margin: "6px auto 0", maxWidth: "100%", maxHeight: IMAGE_MAX_HEIGHT, objectFit: "contain" }} />
        ) : (
          <div style={{ height: 96 }} />
        )}
      </div>
    );
  }
  if (first.type === "checkbox") {
    const checked = new Set(checkedIds(answers[first.id]));
    return (
      <div data-row style={{ ...ROW, display: "block", padding: "3px 6px 6px" }}>
        <CellLabel field={first} num={num} />
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${first.columns ?? 2}, minmax(0, 1fr))`, columnGap: 16, rowGap: 5, marginTop: 5 }}>
          {(first.options ?? []).map((o) => (
            <div key={o.id} data-checkbox-option style={{ display: "flex", alignItems: "flex-start", gap: 7, minWidth: 0 }}>
              <span
                aria-hidden
                style={{ width: 12, height: 12, flexShrink: 0, border: LINE, marginTop: 2, boxSizing: "border-box", display: "inline-flex", alignItems: "center", justifyContent: "center", fontFamily: TYPE, fontSize: 13, fontWeight: 700, lineHeight: "10px" }}
              >
                {checked.has(o.id) ? "X" : ""}
              </span>
              <span style={{ overflowWrap: "anywhere", fontSize: 12 }} data-checked={checked.has(o.id) ? "true" : "false"}>{o.label}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (first.type === "long") {
    return (
      <div data-row style={{ ...ROW, display: "block", padding: "3px 6px 6px" }}>
        <CellLabel field={first} num={num} />
        <div
          style={{
            ...ANSWER,
            minHeight: 100,
            // lignes d'écriture pointillées, comme sur le papier
            backgroundImage: "repeating-linear-gradient(to bottom, transparent 0, transparent 19px, #9a9a9a 19px, #9a9a9a 20px)",
          }}
        >
          {answerText(first, answers, labels)}
        </div>
      </div>
    );
  }
  return (
    <div data-row style={ROW}>
      {row.map((field, i) => (
        <div key={field.id} style={{ ...CELL, borderLeft: i > 0 ? LINE : undefined }}>
          <CellLabel field={field} num={num} />
          <div style={ANSWER}>{answerText(field, answers, labels)}</div>
        </div>
      ))}
      {row.length === 1 && first.width === "half" && <div style={{ ...CELL, borderLeft: LINE, background: "repeating-linear-gradient(135deg, transparent 0, transparent 6px, #e0e0e0 6px, #e0e0e0 7px)" }} />}
    </div>
  );
}
