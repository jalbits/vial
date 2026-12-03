import Link from "next/link";
import clsx from "clsx";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variante = "primario" | "secundario" | "fantasma" | "peligro";
type Tamano = "md" | "sm";

const base = "inline-flex items-center justify-center gap-2 rounded-control font-medium whitespace-nowrap select-none transition-[background-color,border-color,opacity] duration-150 disabled:cursor-not-allowed disabled:opacity-50";
const tamanos: Record<Tamano, string> = { md: "h-10 px-4 text-[15px]", sm: "h-8 px-3 text-sm" };
const variantes: Record<Variante, string> = {
  // El botón principal toma el color del rol activo: el color dice en qué espacio de trabajo se está.
  primario: "bg-rol text-rol-tinta hover:brightness-95 active:brightness-90 border border-transparent",
  secundario: "bg-superficie text-tinta border border-linea-fuerte hover:bg-superficie-2",
  fantasma: "bg-transparent text-tinta-2 hover:bg-superficie-2 hover:text-tinta border border-transparent",
  peligro: "bg-peligro text-white hover:brightness-95 border border-transparent",
};

export const estiloBoton = (variante: Variante = "secundario", tamano: Tamano = "md") => clsx(base, tamanos[tamano], variantes[variante]);

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  tamano?: Tamano;
  cargando?: boolean;
  icono?: ReactNode;
}

export function Boton({ variante = "secundario", tamano = "md", cargando, icono, className, children, disabled, type = "button", ...rest }: Props) {
  return (
    <button type={type} disabled={disabled || cargando} aria-busy={cargando || undefined} className={clsx(estiloBoton(variante, tamano), className)} {...rest}>
      {cargando ? <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : icono}
      {children}
    </button>
  );
}

export function BotonEnlace({ href, variante = "secundario", tamano = "md", icono, className, children }:
  { href: string; variante?: Variante; tamano?: Tamano; icono?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={clsx(estiloBoton(variante, tamano), className)}>
      {icono}
      {children}
    </Link>
  );
}
