import { redirect } from "next/navigation";
import { leerSesion } from "@/lib/sesion";
import { ROLES } from "@/lib/roles";

export default async function Raiz() {
  const sesion = await leerSesion();
  redirect(sesion ? ROLES[sesion.rol].inicio : "/entrar");
}
