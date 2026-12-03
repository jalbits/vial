import clsx from "clsx";
import type { Gravedad } from "@/lib/tipos";
import { etiqueta } from "@/lib/formato";

const NIVEL: Record<Gravedad, 1 | 2 | 3> = { "SOLO DAÑOS": 1, "CON HERIDOS": 2, "CON MUERTOS": 3 };
const COLOR_NIVEL = ["", "bg-tinta-3", "bg-[#c77700] dark:bg-[#e0a030]", "bg-peligro"];

/** Medidor de gravedad: 1, 2 o 3 marcas llenas más el nombre. Nunca depende solo del color. */
export function MedidorGravedad({ gravedad, className }: { gravedad: Gravedad; className?: string }) {
  const n = NIVEL[gravedad];
  return (
    <span className={clsx("inline-flex items-center gap-2 whitespace-nowrap", className)}>
      <span aria-hidden className="flex items-end gap-0.5">
        {[1, 2, 3].map((i) => (
          <span key={i} className={clsx("w-1.5 rounded-[1px]", i === 1 ? "h-2" : i === 2 ? "h-3" : "h-4", i <= n ? COLOR_NIVEL[n] : "bg-linea")} />
        ))}
      </span>
      <span className={clsx("text-sm", n === 3 ? "font-semibold text-tinta" : "text-tinta")}>{etiqueta(gravedad)}</span>
    </span>
  );
}

export function Insignia({ children, tono = "neutro", className }: { children: React.ReactNode; tono?: "neutro" | "rol" | "peligro" | "exito" | "aviso"; className?: string }) {
  return (
    <span className={clsx("inline-flex items-center rounded-placa px-2 py-0.5 text-[13px] font-medium leading-5",
      tono === "neutro" && "bg-superficie-2 text-tinta-2 ring-1 ring-inset ring-linea",
      tono === "rol" && "bg-rol-suave text-tinta ring-1 ring-inset ring-linea-fuerte",
      tono === "peligro" && "bg-peligro-suave text-peligro",
      tono === "exito" && "bg-exito-suave text-exito",
      tono === "aviso" && "bg-aviso-suave text-tinta",
      className)}>{children}</span>
  );
}

export function EstadoPersona({ estado }: { estado: "ILESO" | "HERIDO" | "FALLECIDO" }) {
  return <Insignia tono={estado === "FALLECIDO" ? "peligro" : estado === "HERIDO" ? "aviso" : "neutro"}>{etiqueta(estado)}</Insignia>;
}
