import { NextResponse, type NextRequest } from "next/server";
import { esRol, permisoDeRuta, puede, ROLES } from "@/lib/roles";

/**
 * Guardián de rutas (comprobación optimista): sin sesión → entrada; con sesión pero sin permiso para la ruta → inicio de su rol.
 * La decisión real de seguridad sigue siendo de la API, que verifica el token y el rol en cada llamada.
 */
export function proxy(req: NextRequest) {
  const token = req.cookies.get("vial_token")?.value;
  let rol: string | undefined;
  try { rol = JSON.parse(req.cookies.get("vial_perfil")?.value ?? "{}").rol; } catch { /* cookie dañada */ }

  if (!token || !esRol(rol)) {
    const destino = new URL("/entrar", req.url);
    return NextResponse.redirect(destino);
  }
  const permiso = permisoDeRuta(req.nextUrl.pathname);
  if (permiso && !puede(rol, permiso)) return NextResponse.redirect(new URL(ROLES[rol].inicio, req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/siniestros/:path*", "/vias/:path*", "/intervenciones/:path*", "/catalogos/:path*"],
};
