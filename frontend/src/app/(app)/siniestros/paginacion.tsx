import Link from "next/link";
import clsx from "clsx";
import { ChevronLeft, ChevronRight } from "@/components/ui/iconos";
import { numero } from "@/lib/formato";

function ventana(actual: number, total: number): (number | "…")[] {
  const set = new Set([1, total, actual - 1, actual, actual + 1].filter((n) => n >= 1 && n <= total));
  const orden = [...set].sort((a, b) => a - b);
  const salida: (number | "…")[] = [];
  orden.forEach((n, i) => { if (i && n - orden[i - 1]! > 1) salida.push("…"); salida.push(n); });
  return salida;
}

export function Paginacion({ pagina, paginas, total, porPagina, params }: { pagina: number; paginas: number; total: number; porPagina: number; params: Record<string, string | undefined> }) {
  const href = (n: number) => {
    const q = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1]));
    if (n > 1) q.set("pagina", String(n));
    const s = q.toString();
    return s ? `?${s}` : "?";
  };
  const desde = (pagina - 1) * porPagina + 1;
  const hasta = Math.min(pagina * porPagina, total);
  const enlace = "grid h-9 min-w-9 place-items-center rounded-control px-2 text-[15px]";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-linea px-4 py-3 text-sm text-tinta-2 md:px-5">
      <p aria-live="polite">Mostrando {numero(desde)} a {numero(hasta)} de {numero(total)}</p>
      {paginas > 1 && (
        <nav aria-label="Páginas" className="flex items-center gap-1">
          <Link href={href(pagina - 1)} aria-label="Página anterior" aria-disabled={pagina === 1} className={clsx(enlace, "hover:bg-superficie-2", pagina === 1 && "pointer-events-none opacity-40")}><ChevronLeft aria-hidden className="size-4" /></Link>
          {ventana(pagina, paginas).map((n, i) => n === "…"
            ? <span key={`e${i}`} className="px-1 text-tinta-3">…</span>
            : <Link key={n} href={href(n)} aria-current={n === pagina ? "page" : undefined} className={clsx(enlace, n === pagina ? "bg-rol font-semibold text-rol-tinta" : "hover:bg-superficie-2")}>{numero(n)}</Link>)}
          <Link href={href(pagina + 1)} aria-label="Página siguiente" aria-disabled={pagina === paginas} className={clsx(enlace, "hover:bg-superficie-2", pagina === paginas && "pointer-events-none opacity-40")}><ChevronRight aria-hidden className="size-4" /></Link>
        </nav>
      )}
    </div>
  );
}
