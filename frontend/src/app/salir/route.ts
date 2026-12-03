import { NextResponse, type NextRequest } from "next/server";

/** Cierra la sesión (borra las cookies) y vuelve a la entrada. Sirve también cuando la API responde 401. */
export function GET(req: NextRequest) {
  const destino = new URL("/entrar", req.url);
  if (req.nextUrl.searchParams.get("caducada")) destino.searchParams.set("caducada", "1");
  const r = NextResponse.redirect(destino);
  r.cookies.delete("vial_token");
  r.cookies.delete("vial_perfil");
  return r;
}
