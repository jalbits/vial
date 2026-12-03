"use server";
import { revalidatePath } from "next/cache";
import { llamar } from "@/lib/api";
import type { Resultado } from "@/lib/tipos";

export async function crearCatalogo(tipo: "barrios" | "vias", cuerpo: unknown): Promise<Resultado<unknown>> {
  const r = await llamar<unknown>(`/catalogos/${tipo}`, { metodo: "POST", cuerpo });
  if (r.ok) revalidatePath("/catalogos");
  return r;
}

export async function eliminarCatalogo(tipo: "barrios" | "vias", id: number): Promise<Resultado<void>> {
  const r = await llamar<void>(`/catalogos/${tipo}/${id}`, { metodo: "DELETE" });
  if (r.ok) revalidatePath("/catalogos");
  return r;
}
