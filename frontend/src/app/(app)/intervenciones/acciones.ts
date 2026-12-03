"use server";
import { revalidatePath } from "next/cache";
import { llamar } from "@/lib/api";
import type { Intervencion, Resultado } from "@/lib/tipos";

export async function crearIntervencion(cuerpo: unknown): Promise<Resultado<Intervencion>> {
  const r = await llamar<Intervencion>("/intervenciones", { metodo: "POST", cuerpo });
  if (r.ok) revalidatePath("/intervenciones");
  return r;
}

export async function actualizarIntervencion(id: number, cuerpo: unknown): Promise<Resultado<Intervencion>> {
  const r = await llamar<Intervencion>(`/intervenciones/${id}`, { metodo: "PATCH", cuerpo });
  if (r.ok) revalidatePath("/intervenciones");
  return r;
}

export async function eliminarIntervencion(id: number): Promise<Resultado<void>> {
  const r = await llamar<void>(`/intervenciones/${id}`, { metodo: "DELETE" });
  if (r.ok) revalidatePath("/intervenciones");
  return r;
}
