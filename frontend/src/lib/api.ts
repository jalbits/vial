import "server-only";
import { redirect } from "next/navigation";
import { leerToken } from "./sesion";
import type { Problema, Resultado } from "./tipos";

const BASE = process.env.BACKEND_URL ?? "http://localhost:3001";

interface Opciones {
  metodo?: "GET" | "POST" | "PATCH" | "DELETE";
  cuerpo?: unknown;
  query?: Record<string, string | number | undefined>;
}

const SIN_CONEXION: Problema = {
  codigo: "VIAL-RED-01", titulo: "Sin conexión", estado: 503, errores: [],
  detalle: "No se pudo conectar con el servidor de VIAL. Verifique que la API esté en marcha e intente de nuevo.",
};

/** Llama a la API con el token de la sesión. Devuelve el resultado tipado; nunca lanza por errores de negocio. */
export async function llamar<T>(ruta: string, { metodo = "GET", cuerpo, query }: Opciones = {}): Promise<Resultado<T>> {
  const url = new URL(ruta, BASE);
  for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  const token = await leerToken();
  try {
    const r = await fetch(url, {
      method: metodo,
      cache: "no-store",
      headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(cuerpo !== undefined ? { "content-type": "application/json" } : {}) },
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });
    if (r.status === 204) return { ok: true, datos: undefined as T };
    const json = await r.json().catch(() => null);
    if (r.ok) return { ok: true, datos: json as T };
    if (json?.code) {
      return { ok: false, problema: { codigo: json.code, titulo: json.title, estado: json.status, detalle: json.detail, errores: json.errors ?? [] } };
    }
    return { ok: false, problema: { codigo: "VIAL-INT-01", titulo: "Error", estado: r.status, detalle: "Ocurrió un error inesperado. Intente de nuevo.", errores: [] } };
  } catch {
    return { ok: false, problema: SIN_CONEXION };
  }
}

/**
 * Para páginas: si la sesión caducó (401) vuelve a la entrada. Cualquier otro problema se devuelve para que la
 * página lo muestre con el mensaje de la API en lugar de una pantalla en blanco.
 */
export async function leer<T>(ruta: string, query?: Opciones["query"]): Promise<Resultado<T>> {
  const r = await llamar<T>(ruta, { query });
  if (!r.ok && r.problema.estado === 401) {
    // Las cookies no se pueden borrar durante el render: /salir es una ruta que sí puede y devuelve a la entrada.
    redirect("/salir?caducada=1");
  }
  return r;
}
