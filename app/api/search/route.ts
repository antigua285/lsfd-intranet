import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAccessContext } from "@/lib/access";
import { searchSite } from "@/lib/search";

/**
 * Recherche de l'en-tête. Le proxy exige déjà une session ; on relit le compte et ses flags en base
 * pour ne renvoyer que ce qu'il a le droit d'ouvrir.
 */
export async function GET(request: NextRequest) {
  const ctx = await getAccessContext();
  if (!ctx) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const q = request.nextUrl.searchParams.get("q") ?? "";
  const groups = await searchSite(ctx, q);
  return NextResponse.json({ groups }, { headers: { "Cache-Control": "private, no-store" } });
}
