"use client";
import clsx from "clsx";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Boton } from "@/components/ui/boton";
import { Entrada, Seleccion } from "@/components/ui/campos";
import { Search, X } from "@/components/ui/iconos";
import { CLASES_SINIESTRO, GRAVEDADES, ORIGENES } from "@/lib/reglas";
import type { Barrio, Via } from "@/lib/tipos";

const CLAVES = ["radicado", "gravedad", "clase", "origen", "idVia", "idBarrio", "desde", "hasta"] as const;

export function Filtros({ vias, barrios, preajuste }: { vias: Via[]; barrios: Barrio[]; preajuste?: { etiqueta: string; params: Record<string, string> } }) {
  const router = useRouter();
  const ruta = usePathname();
  const actuales = useSearchParams();
  const [pendiente, empezar] = useTransition();
  const [radicado, setRadicado] = useState(actuales.get("radicado") ?? "");
  const temporizador = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Si la URL cambia desde fuera (atrás, "Limpiar"), el cuadro de búsqueda la sigue. Se ajusta durante el render, sin efecto.
  const enUrl = actuales.get("radicado") ?? "";
  const [urlPrevia, setUrlPrevia] = useState(enUrl);
  if (enUrl !== urlPrevia) {
    setUrlPrevia(enUrl);
    if (enUrl !== radicado.trim()) setRadicado(enUrl);
  }

  function aplicar(cambios: Record<string, string | undefined>) {
    const p = new URLSearchParams(actuales.toString());
    for (const [k, v] of Object.entries(cambios)) { if (v) p.set(k, v); else p.delete(k); }
    p.delete("pagina");   // cualquier filtro nuevo vuelve a la primera página
    empezar(() => router.replace(`${ruta}?${p.toString()}`, { scroll: false }));
  }

  const hayFiltros = CLAVES.some((k) => actuales.get(k));
  const preajusteActivo = preajuste && Object.entries(preajuste.params).every(([k, v]) => actuales.get(k) === v);
  const sel = (k: string) => actuales.get(k) ?? "";

  return (
    <div className="relative rounded-panel border border-linea bg-superficie p-4">
      <div aria-hidden className={clsx("absolute inset-x-4 top-0 h-0.5", pendiente && "calzada-cargando")} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-6 lg:grid-cols-12">
        <label className="relative col-span-2 md:col-span-6 lg:col-span-3">
          <span className="sr-only">Buscar por radicado</span>
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-tinta-3" />
          <Entrada value={radicado} placeholder="Buscar radicado" className="pl-9" autoComplete="off"
            onChange={(e) => {
              setRadicado(e.target.value);
              clearTimeout(temporizador.current);
              temporizador.current = setTimeout(() => aplicar({ radicado: e.target.value.trim() || undefined }), 350);
            }} />
        </label>
        <Seleccion className="md:col-span-2 lg:col-span-2" aria-label="Gravedad" vacio="Toda gravedad" opciones={GRAVEDADES} value={sel("gravedad")} onChange={(e) => aplicar({ gravedad: e.target.value })} />
        <Seleccion className="md:col-span-2 lg:col-span-2" aria-label="Clase de siniestro" vacio="Toda clase" opciones={CLASES_SINIESTRO} value={sel("clase")} onChange={(e) => aplicar({ clase: e.target.value })} />
        <Seleccion className="col-span-2 md:col-span-2 lg:col-span-2" aria-label="Origen del registro" vacio="Todo origen" opciones={ORIGENES} value={sel("origen")} onChange={(e) => aplicar({ origen: e.target.value })} />
        <Seleccion className="col-span-2 md:col-span-3 lg:col-span-3" aria-label="Vía" vacio="Toda vía" opciones={vias.map((v) => ({ valor: v.id, texto: v.nombre }))} value={sel("idVia")} onChange={(e) => aplicar({ idVia: e.target.value })} />
        <Seleccion className="col-span-2 md:col-span-3 lg:col-span-3" aria-label="Barrio" vacio="Todo barrio" opciones={barrios.map((b) => ({ valor: b.id, texto: b.nombre }))} value={sel("idBarrio")} onChange={(e) => aplicar({ idBarrio: e.target.value })} />
        <label className="col-span-2 flex items-center gap-2 text-sm text-tinta-2 md:col-span-3 lg:col-span-3">
          <span className="w-11 shrink-0">Desde</span>
          <Entrada type="date" value={sel("desde")} max={sel("hasta") || undefined} onChange={(e) => aplicar({ desde: e.target.value })} />
        </label>
        <label className="col-span-2 flex items-center gap-2 text-sm text-tinta-2 md:col-span-3 lg:col-span-3">
          <span className="w-11 shrink-0">Hasta</span>
          <Entrada type="date" value={sel("hasta")} min={sel("desde") || undefined} onChange={(e) => aplicar({ hasta: e.target.value })} />
        </label>
      </div>
      {(preajuste || hayFiltros) && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {preajuste && (
            <button type="button" aria-pressed={preajusteActivo} onClick={() => aplicar(preajusteActivo ? Object.fromEntries(Object.keys(preajuste.params).map((k) => [k, undefined])) : preajuste.params)}
              className={clsx("rounded-full border px-3 py-1 text-sm transition-colors", preajusteActivo ? "border-rol bg-rol-suave font-semibold" : "border-linea-fuerte hover:bg-superficie-2")}>
              {preajuste.etiqueta}
            </button>
          )}
          {hayFiltros && (
            <Boton variante="fantasma" tamano="sm" icono={<X aria-hidden className="size-4" />}
              onClick={() => { setRadicado(""); empezar(() => router.replace(ruta, { scroll: false })); }}>Limpiar filtros</Boton>
          )}
        </div>
      )}
    </div>
  );
}
