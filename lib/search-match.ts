/** Recherche plein texte toute simple, sans base (serveur et navigateur) : insensible à la casse et aux accents. */

export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function tokenize(query: string): string[] {
  return normalize(query).split(" ").filter(Boolean);
}

/** Vrai si CHAQUE mot de la recherche apparaît dans le texte (requête vide : tout correspond). */
export function matchesQuery(haystack: string, query: string): boolean {
  const tokens = tokenize(query);
  if (tokens.length === 0) return true;
  const text = normalize(haystack);
  return tokens.every((t) => text.includes(t));
}

/**
 * Pertinence d'un résultat (0 = ne correspond pas). Le titre compte plus que le reste,
 * un mot qui commence le titre ou un de ses mots compte plus qu'un mot trouvé au milieu.
 */
export function scoreMatch(title: string, extra: string, tokens: readonly string[]): number {
  if (tokens.length === 0) return 0;
  const t = normalize(title);
  const all = `${t} ${normalize(extra)}`;
  let score = 0;
  for (const token of tokens) {
    if (!all.includes(token)) return 0;
    if (t.startsWith(token)) score += 6;
    else if (` ${t}`.includes(` ${token}`)) score += 4;
    else if (t.includes(token)) score += 2;
    else score += 1;
  }
  return score;
}
