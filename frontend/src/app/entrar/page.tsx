import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Marca } from "@/components/marca";
import { Alerta } from "@/components/ui/bloques";
import { ROLES } from "@/lib/roles";
import { leerSesion } from "@/lib/sesion";
import { FormularioEntrada } from "./formulario-entrada";

export const metadata: Metadata = { title: "Entrar" };

export default async function Entrar({ searchParams }: { searchParams: Promise<{ caducada?: string }> }) {
  const { caducada } = await searchParams;
  const sesion = await leerSesion();
  if (sesion && !caducada) redirect(ROLES[sesion.rol].inicio);

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col justify-center px-4 py-10 md:px-8">
      <Marca href="/entrar" className="mb-10" />
      <h1 className="text-[2.6rem] leading-[1.05] md:text-6xl">Registro de siniestros viales<br className="hidden md:block" /> de Caldas, Antioquia</h1>
      <p className="mt-4 max-w-xl text-lg text-tinta-2">Elija su placa para entrar a su espacio de trabajo. Cada rol ve solo lo que le corresponde hacer.</p>
      {caducada && <Alerta tono="info" titulo="Su sesión terminó" className="mt-6 max-w-xl">Vuelva a elegir su placa para continuar.</Alerta>}
      <div className="mt-8"><FormularioEntrada /></div>
      <p className="mt-10 text-sm text-tinta-3">Proyecto de aula de Bases de Datos I, Institución Universitaria Pascual Bravo.</p>
    </div>
  );
}
