"use client";
import clsx from "clsx";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

const PRESETS = [50, 100, 250, 500, 1000];

/** El umbral de la RN13 es un parámetro: se cambia aquí y toda la página (gráfico, tabla y nota) se recalcula. */
export function SelectorUmbral({ umbral }: { umbral: number }) {
  const router = useRouter();
  const ruta = usePathname();
  const params = useSearchParams();
  const [pendiente, empezar] = useTransition();
  const ir = (n: number) => { const p = new URLSearchParams(params.toString()); p.set("umbral", String(n)); empezar(() => router.replace(`${ruta}?${p}`, { scroll: false })); };
  return (
    <div className="flex flex-wrap items-center gap-2" aria-busy={pendiente}>
      <span id="lbl-umbral" className="text-sm text-tinta-2">Mínimo de siniestros por vía</span>
      <div role="group" aria-labelledby="lbl-umbral" className="flex flex-wrap gap-1.5">
        {PRESETS.map((n) => (
          <button key={n} type="button" aria-pressed={umbral === n} onClick={() => ir(n)}
            className={clsx("h-9 min-w-14 rounded-full border px-3 text-[15px] transition-colors", umbral === n ? "border-rol bg-rol font-semibold text-rol-tinta" : "border-linea-fuerte bg-superficie hover:bg-superficie-2")}>{n}</button>
        ))}
      </div>
    </div>
  );
}
