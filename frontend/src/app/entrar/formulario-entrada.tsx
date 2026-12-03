"use client";
import clsx from "clsx";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { entrar, type EstadoEntrada } from "../acciones/sesion";
import { Boton } from "@/components/ui/boton";
import { Campo, Entrada } from "@/components/ui/campos";
import { ChevronRight } from "@/components/ui/iconos";
import { Placa } from "@/components/ui/placa";
import { ORDEN_PLACAS, ROLES, type Rol, type RolPlaca } from "@/lib/roles";

const RESUMEN_CIUDADANIA = "Consulta las cifras públicas, sin iniciar sesión.";

export function FormularioEntrada() {
  const [rol, setRol] = useState<Rol | null>(null);
  const [estado, accion, pendiente] = useActionState<EstadoEntrada, FormData>(entrar, {});
  const clave = useRef<HTMLInputElement>(null);

  // Al elegir una placa, el foco pasa a la clave: elegir y entrar son dos gestos seguidos.
  useEffect(() => { if (rol) clave.current?.focus(); }, [rol]);

  return (
    <div className="flex flex-col gap-8">
      <div role="radiogroup" aria-label="Elija su rol" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ORDEN_PLACAS.map((p: RolPlaca) => {
          const resumen = p === "ciudadania" ? RESUMEN_CIUDADANIA : ROLES[p].resumen;
          const nombre = p === "ciudadania" ? "Ciudadanía" : ROLES[p].nombre;
          const contenido = (
            <>
              <Placa rol={p} grande className="self-start" />
              <span className="mt-4 block text-xl font-semibold leading-tight">{nombre}</span>
              <span className="mt-1 block text-[15px] text-tinta-2">{resumen}</span>
              {p === "ciudadania" && <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium">Ver estadísticas <ChevronRight aria-hidden className="size-4" /></span>}
            </>
          );
          const estilo = "flex flex-col rounded-panel border bg-superficie p-4 text-left transition-[border-color,box-shadow] hover:border-tinta-3";
          if (p === "ciudadania") {
            return <Link key={p} href="/publico" className={clsx(estilo, "border-linea")}>{contenido}</Link>;
          }
          const elegido = rol === p;
          return (
            <button key={p} type="button" role="radio" aria-checked={elegido} onClick={() => setRol(p)} data-rol={p}
              className={clsx(estilo, elegido ? "border-rol shadow-[0_0_0_2px_var(--rol)]" : "border-linea")}>
              {contenido}
            </button>
          );
        })}
      </div>

      {/* La clave aparece al elegir la placa; la región se anuncia a lectores de pantalla. */}
      <form action={accion} aria-live="polite" data-rol={rol ?? undefined}
        className={clsx("grid transition-[grid-template-rows,opacity] duration-200", rol ? "grid-rows-[1fr] opacity-100" : "pointer-events-none grid-rows-[0fr] opacity-0")}>
        <div className="overflow-hidden">
          <div className="flex flex-col gap-4 rounded-panel border border-linea bg-superficie p-5 sm:flex-row sm:items-end">
            <input type="hidden" name="usuario" value={rol ?? ""} />
            <Campo etiqueta={rol ? `Clave de ${ROLES[rol].nombre.toLowerCase()}` : "Clave"} error={estado.error}
              ayuda={<>Versión de demostración: la clave es <strong className="font-semibold text-tinta">Vial2026!</strong></>} className="flex-1">
              {(a) => <Entrada {...a} ref={clave} name="clave" type="password" autoComplete="current-password" tabIndex={rol ? 0 : -1} error={!!estado.error} />}
            </Campo>
            <Boton type="submit" variante="primario" cargando={pendiente} className="sm:mb-[1.55rem] sm:min-w-32" tabIndex={rol ? 0 : -1}>Entrar</Boton>
          </div>
        </div>
      </form>
    </div>
  );
}
