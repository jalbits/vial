"use server";
import { revalidatePath } from "next/cache";
import { llamar } from "@/lib/api";
import type { DetalleSiniestro, Resultado } from "@/lib/tipos";

// Cada acción devuelve el Resultado tal cual lo entrega la API: el cliente muestra el mensaje en el campo que falló.

export async function registrarSiniestro(cuerpo: unknown): Promise<Resultado<DetalleSiniestro>> {
  const r = await llamar<DetalleSiniestro>("/siniestros", { metodo: "POST", cuerpo });
  if (r.ok) revalidatePath("/siniestros");
  return r;
}

export async function actualizarEstadoPersona(radicado: string, idPersona: number, estado: string, diasHastaFallecimiento: number | null): Promise<Resultado<DetalleSiniestro>> {
  const r = await llamar<DetalleSiniestro>(`/siniestros/${encodeURIComponent(radicado)}/personas/${idPersona}/estado`, {
    metodo: "PATCH", cuerpo: { estado, diasHastaFallecimiento },
  });
  if (r.ok) revalidatePath(`/siniestros/${radicado}`);
  return r;
}

export async function quitarHipotesis(radicado: string, codigoIpat: string): Promise<Resultado<void>> {
  const r = await llamar<void>(`/siniestros/${encodeURIComponent(radicado)}/hipotesis/${codigoIpat}`, { metodo: "DELETE" });
  if (r.ok) revalidatePath(`/siniestros/${radicado}`);
  return r;
}

export async function eliminarSiniestro(radicado: string): Promise<Resultado<void>> {
  const r = await llamar<void>(`/siniestros/${encodeURIComponent(radicado)}`, { metodo: "DELETE" });
  if (r.ok) revalidatePath("/siniestros");
  return r;
}
