"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Seleccion } from "@/components/ui/campos";
import { Boton } from "@/components/ui/boton";
import { X } from "@/components/ui/iconos";
import { TIPOS_INTERVENCION } from "@/lib/reglas";
import type { Barrio, Via } from "@/lib/tipos";

export function FiltrosIntervenciones({ vias, barrios }: { vias: Via[]; barrios: Barrio[] }) {
  const router = useRouter();
  const ruta = usePathname();
  const actuales = useSearchParams();
  const [pendiente, empezar] = useTransition();
  const aplicar = (k: string, v: string) => { const p = new URLSearchParams(actuales.toString()); if (v) p.set(k, v); else p.delete(k); empezar(() => router.replace(`${ruta}?${p}`, { scroll: false })); };
  const hay = ["tipo", "idVia", "idBarrio"].some((k) => actuales.get(k));
  return (
    <div className="flex flex-wrap items-center gap-3" aria-busy={pendiente}>
      <div className="w-full sm:w-60"><Seleccion aria-label="Tipo" vacio="Todo tipo" opciones={TIPOS_INTERVENCION} value={actuales.get("tipo") ?? ""} onChange={(e) => aplicar("tipo", e.target.value)} /></div>
      <div className="w-full sm:w-60"><Seleccion aria-label="Vía" vacio="Toda vía" opciones={vias.map((v) => ({ valor: v.id, texto: v.nombre }))} value={actuales.get("idVia") ?? ""} onChange={(e) => aplicar("idVia", e.target.value)} /></div>
      <div className="w-full sm:w-60"><Seleccion aria-label="Barrio" vacio="Todo barrio" opciones={barrios.map((b) => ({ valor: b.id, texto: b.nombre }))} value={actuales.get("idBarrio") ?? ""} onChange={(e) => aplicar("idBarrio", e.target.value)} /></div>
      {hay && <Boton variante="fantasma" tamano="sm" icono={<X aria-hidden className="size-4" />} onClick={() => empezar(() => router.replace(ruta, { scroll: false }))}>Limpiar filtros</Boton>}
    </div>
  );
}
