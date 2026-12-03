import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { redirect } from "next/navigation";
import { Alerta, EncabezadoPagina, Panel } from "@/components/ui/bloques";
import { leer } from "@/lib/api";
import { etiqueta } from "@/lib/formato";
import { puede } from "@/lib/roles";
import { leerSesion } from "@/lib/sesion";
import type { Agente, Barrio, Factor, Via } from "@/lib/tipos";
import { TablaCatalogo, type FilaCatalogo } from "./tabla-catalogo";

export const metadata: Metadata = { title: "Catálogos" };

const PESTANAS = [
  { clave: "barrios", nombre: "Barrios" }, { clave: "vias", nombre: "Vías" }, { clave: "agentes", nombre: "Agentes" }, { clave: "factores", nombre: "Hipótesis IPAT" },
] as const;
type Clave = (typeof PESTANAS)[number]["clave"];

export default async function Catalogos({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const sesion = await leerSesion();
  if (!sesion || !puede(sesion.rol, "administrar")) redirect("/siniestros");
  const t = (await searchParams).tab;
  const tab: Clave = PESTANAS.some((p) => p.clave === t) ? (t as Clave) : "barrios";

  let columnas: string[] = [];
  let filas: FilaCatalogo[] = [];
  let error: string | null = null;
  if (tab === "barrios") {
    const r = await leer<Barrio[]>("/catalogos/barrios");
    if (r.ok) filas = r.datos.map((b) => ({ id: b.id, nombre: b.nombre, celdas: [] })); else error = r.problema.detalle;
  } else if (tab === "vias") {
    const r = await leer<Via[]>("/catalogos/vias"); columnas = ["Tipo", "Límite"];
    if (r.ok) filas = r.datos.map((v) => ({ id: v.id, nombre: v.nombre, celdas: [etiqueta(v.tipoVia), v.limiteVelocidadKmh ? `${v.limiteVelocidadKmh} km/h` : ""] })); else error = r.problema.detalle;
  } else if (tab === "agentes") {
    const r = await leer<Agente[]>("/catalogos/agentes"); columnas = ["Entidad"];
    if (r.ok) filas = r.datos.map((a) => ({ id: a.id, nombre: a.codigo, celdas: [etiqueta(a.entidad)] })); else error = r.problema.detalle;
  } else {
    const r = await leer<Factor[]>("/catalogos/factores"); columnas = ["Hipótesis", "Categoría"];
    if (r.ok) filas = r.datos.map((f) => ({ id: f.id, nombre: f.codigoIpat, celdas: [f.nombre, etiqueta(f.categoria)] })); else error = r.problema.detalle;
  }

  return (
    <>
      <EncabezadoPagina titulo="Catálogos" descripcion="Barrios y vías se mantienen aquí. Los agentes y las hipótesis siguen el catálogo oficial del IPAT." />
      <nav aria-label="Catálogos" className="mb-4 flex gap-1 overflow-x-auto">
        {PESTANAS.map((p) => (
          <Link key={p.clave} href={`/catalogos?tab=${p.clave}`} aria-current={p.clave === tab ? "page" : undefined}
            className={clsx("rounded-full border px-4 py-1.5 text-[15px] whitespace-nowrap transition-colors", p.clave === tab ? "border-rol bg-rol font-semibold text-rol-tinta" : "border-linea-fuerte bg-superficie hover:bg-superficie-2")}>{p.nombre}</Link>
        ))}
      </nav>
      <Panel>{error ? <div className="p-4"><Alerta>{error}</Alerta></div> : <TablaCatalogo key={tab} editable={tab === "barrios" || tab === "vias" ? tab : null} columnas={columnas} filas={filas} />}</Panel>
    </>
  );
}
