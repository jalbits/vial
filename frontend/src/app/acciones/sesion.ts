"use server";
import { redirect } from "next/navigation";
import { llamar } from "@/lib/api";
import { cerrarSesion, guardarSesion } from "@/lib/sesion";
import { esRol, ROLES } from "@/lib/roles";

export interface EstadoEntrada { error?: string; usuario?: string }

export async function entrar(_previo: EstadoEntrada, datos: FormData): Promise<EstadoEntrada> {
  const usuario = String(datos.get("usuario") ?? "");
  const clave = String(datos.get("clave") ?? "");
  if (!clave) return { usuario, error: "Escriba la clave para entrar." };

  const r = await llamar<{ token: string; usuario: string; nombre: string; rol: string }>("/auth/login", { metodo: "POST", cuerpo: { usuario, clave } });
  if (!r.ok) {
    return { usuario, error: r.problema.estado === 401 ? "La clave no es correcta. Revise e intente de nuevo." : r.problema.detalle };
  }
  if (!esRol(r.datos.rol)) return { usuario, error: "El servidor devolvió un rol desconocido." };
  await guardarSesion(r.datos.token, { usuario: r.datos.usuario, nombre: r.datos.nombre, rol: r.datos.rol });
  redirect(ROLES[r.datos.rol].inicio);
}

export async function salir(): Promise<void> {
  await cerrarSesion();
  redirect("/entrar");
}
