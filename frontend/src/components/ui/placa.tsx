import clsx from "clsx";
import { IconoRol } from "./iconos";
import { ROLES, type RolPlaca } from "@/lib/roles";

export const NOMBRE_PLACA: Record<RolPlaca, string> = {
  ...Object.fromEntries(Object.entries(ROLES).map(([k, v]) => [k, v.nombre])) as Record<keyof typeof ROLES, string>,
  ciudadania: "Ciudadanía",
};

/**
 * Placa de rol: una señal con el color de su espacio de trabajo y el filete interior de las señales reales.
 * data-rol cambia las variables --rol, así que la placa toma su color del contexto o del rol que se le indique.
 */
export function Placa({ rol, className, compacta, grande, children }: { rol: RolPlaca; className?: string; compacta?: boolean; grande?: boolean; children?: React.ReactNode }) {
  return (
    <span data-rol={rol === "ciudadania" ? undefined : rol}
      className={clsx("relative inline-flex items-center gap-2 bg-rol text-rol-tinta",
        grande ? "size-16 justify-center rounded-[10px]" : clsx("rounded-placa", compacta ? "px-2.5 py-1 text-sm" : "px-3 py-2"), className)}
      style={rol === "ciudadania" ? { background: "var(--superficie)", color: "var(--tinta)", boxShadow: "inset 0 0 0 1.5px var(--linea-fuerte)" } : undefined}>
      <span aria-hidden className={clsx("pointer-events-none absolute opacity-60", grande ? "inset-1 rounded-[6px]" : "inset-[3px] rounded-[3px]")} style={{ boxShadow: "inset 0 0 0 1.5px currentColor" }} />
      <IconoRol rol={rol} className={grande ? "size-8" : compacta ? "size-4" : "size-5"} />
      {children}
    </span>
  );
}
