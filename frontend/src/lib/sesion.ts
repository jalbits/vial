import "server-only";
import { cookies } from "next/headers";
import { esRol, type Rol } from "./roles";

// El token firmado de la API vive en una cookie httpOnly: el JavaScript del navegador nunca lo ve.
const COOKIE_TOKEN = "vial_token";
const COOKIE_PERFIL = "vial_perfil";
const OCHO_HORAS = 60 * 60 * 8;

export interface Sesion { usuario: string; nombre: string; rol: Rol }

export async function leerToken(): Promise<string | undefined> {
  return (await cookies()).get(COOKIE_TOKEN)?.value;
}

/** Perfil para pintar la interfaz. La autorización real la hace la API con el token en cada llamada. */
export async function leerSesion(): Promise<Sesion | null> {
  const jar = await cookies();
  if (!jar.get(COOKIE_TOKEN)?.value) return null;
  try {
    const p = JSON.parse(jar.get(COOKIE_PERFIL)?.value ?? "") as Sesion;
    return esRol(p.rol) ? p : null;
  } catch {
    return null;
  }
}

export async function guardarSesion(token: string, perfil: Sesion): Promise<void> {
  const jar = await cookies();
  const base = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: OCHO_HORAS };
  jar.set(COOKIE_TOKEN, token, base);
  jar.set(COOKIE_PERFIL, JSON.stringify(perfil), base);
}

export async function cerrarSesion(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE_TOKEN);
  jar.delete(COOKIE_PERFIL);
}
