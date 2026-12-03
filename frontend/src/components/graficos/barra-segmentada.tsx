import { numero } from "@/lib/formato";

export interface Parte { nombre: string; valor: number; intensidad: number }

/** Una totalidad dividida en partes (≤ 6), con separación de 2 px y leyenda con nombre, cifra y proporción. La intensidad del color sube con la gravedad. */
export function BarraSegmentada({ partes, descripcion }: { partes: Parte[]; descripcion: string }) {
  const total = partes.reduce((s, p) => s + p.valor, 0) || 1;
  const color = (i: number) => `color-mix(in srgb, var(--serie-1) ${i}%, var(--superficie))`;
  return (
    <figure aria-label={descripcion}>
      <div className="flex h-11 gap-[2px] overflow-hidden rounded-[6px]" role="img" aria-label={partes.map((p) => `${p.nombre}: ${numero(p.valor)}`).join(", ")}>
        {partes.map((p) => <span key={p.nombre} className="h-full" style={{ flexGrow: p.valor, flexBasis: 0, minWidth: p.valor > 0 ? 3 : 0, background: color(p.intensidad) }} />)}
      </div>
      <ul className="mt-3 grid gap-x-8 gap-y-2 sm:grid-cols-3">
        {partes.map((p) => (
          <li key={p.nombre} className="flex items-start gap-2.5">
            <span aria-hidden className="mt-1.5 h-2.5 w-5 shrink-0 rounded-[2px]" style={{ background: color(p.intensidad) }} />
            <span><span className="block text-[15px] text-tinta-2">{p.nombre}</span>
              <span className="block text-xl font-semibold leading-tight">{numero(p.valor)} <span className="text-base font-normal text-tinta-3">{((p.valor / total) * 100).toLocaleString("es-CO", { maximumFractionDigits: 1 })} %</span></span></span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
