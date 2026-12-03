import clsx from "clsx";
import type { ReactNode } from "react";
import { CircleAlert, Info, Lock } from "./iconos";

export const Esqueleto = ({ className }: { className?: string }) => <div aria-hidden className={clsx("esqueleto", className)} />;

export function Alerta({ tono = "error", titulo, children, className }: { tono?: "error" | "info" | "lectura"; titulo?: string; children?: ReactNode; className?: string }) {
  const I = tono === "error" ? CircleAlert : tono === "lectura" ? Lock : Info;
  return (
    <div role={tono === "error" ? "alert" : "note"} className={clsx("flex gap-3 rounded-control border px-4 py-3 text-[15px]",
      tono === "error" ? "border-peligro/40 bg-peligro-suave" : "border-linea bg-superficie", className)}>
      <I aria-hidden className={clsx("mt-0.5 size-5 shrink-0", tono === "error" ? "text-peligro" : "text-tinta-3")} strokeWidth={1.75} />
      <div>
        {titulo && <p className="font-semibold">{titulo}</p>}
        {children && <div className="text-tinta-2">{children}</div>}
      </div>
    </div>
  );
}

/** Pantalla vacía: dice qué pasa y qué hacer, no se disculpa. */
export function Vacio({ titulo, children, accion }: { titulo: string; children?: ReactNode; accion?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <div aria-hidden className="calzada-v h-10 w-0.5" />
      <h2 className="text-xl">{titulo}</h2>
      {children && <p className="max-w-sm text-tinta-2">{children}</p>}
      {accion}
    </div>
  );
}

export function EncabezadoPagina({ titulo, descripcion, acciones }: { titulo: string; descripcion?: ReactNode; acciones?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pb-5">
      <div className="min-w-0">
        <h1 className="text-[2rem] md:text-4xl">{titulo}</h1>
        {descripcion && <p className="mt-1 max-w-prose text-tinta-2">{descripcion}</p>}
      </div>
      {acciones && <div className="flex flex-wrap items-center gap-2">{acciones}</div>}
    </div>
  );
}

export const Panel = ({ children, className }: { children: ReactNode; className?: string }) => (
  <section className={clsx("rounded-panel border border-linea bg-superficie", className)}>{children}</section>
);
