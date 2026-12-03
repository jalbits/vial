"use client";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { IconoDestino } from "./ui/iconos";
import type { Destino } from "@/lib/roles";

function activo(pathname: string, href: string) {
  if (href === "/siniestros") return pathname.startsWith("/siniestros") && !pathname.startsWith("/siniestros/nuevo");
  return pathname.startsWith(href);
}

/** Mientras la ruta carga, la línea bajo la pestaña se pinta discontinua y en movimiento: responde a la acción. */
function Pendiente() {
  const { pending } = useLinkStatus();
  return <span aria-hidden className={clsx("absolute inset-x-2 -bottom-px h-0.5", pending && "calzada-cargando")} />;
}

export function PestanaNav({ destino, variante }: { destino: Destino; variante: "arriba" | "abajo" }) {
  const pathname = usePathname();
  const esActiva = activo(pathname, destino.href);
  if (variante === "abajo") {
    return (
      <Link href={destino.href} aria-current={esActiva ? "page" : undefined}
        className={clsx("relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[13px]", esActiva ? "font-semibold text-tinta" : "text-tinta-3")}>
        <span className={clsx("grid h-7 w-12 place-items-center rounded-full", esActiva && "bg-rol text-rol-tinta")}>
          <IconoDestino icono={destino.icono} className="size-5" />
        </span>
        {destino.etiqueta}
      </Link>
    );
  }
  return (
    <Link href={destino.href} aria-current={esActiva ? "page" : undefined}
      className={clsx("relative flex h-14 items-center gap-2 px-3 text-[15px] transition-colors", esActiva ? "font-semibold text-tinta" : "text-tinta-2 hover:text-tinta")}>
      <IconoDestino icono={destino.icono} className="size-[18px]" />
      {destino.etiqueta}
      {esActiva && <span aria-hidden className="absolute inset-x-2 -bottom-px h-[3px] rounded-full bg-rol" />}
      <Pendiente />
    </Link>
  );
}
