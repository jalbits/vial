import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Alerta, EncabezadoPagina, Esqueleto, Panel } from "@/components/ui/bloques";
import { BotonEnlace } from "@/components/ui/boton";
import { FilePlus2 } from "lucide-react";
import { leer } from "@/lib/api";
import { puede } from "@/lib/roles";
import { leerSesion } from "@/lib/sesion";
import type { Barrio, Pagina, ResumenSiniestro, Via } from "@/lib/tipos";
import { Filtros } from "./filtros";
import { Paginacion } from "./paginacion";
import { TablaSiniestros } from "./tabla";

export const metadata: Metadata = { title: "Siniestros" };

type Params = Record<string, string | undefined>;
const CLAVES = ["radicado", "gravedad", "clase", "origen", "idVia", "idBarrio", "desde", "hasta"];
const POR_PAGINA = 15;

async function Resultado({ params, pagina, enlaces }: { params: Params; pagina: number; enlaces: boolean }) {
  const r = await leer<Pagina<ResumenSiniestro>>("/siniestros", { ...params, pagina, porPagina: POR_PAGINA });
  if (!r.ok) return <div className="p-4"><Alerta titulo={r.problema.titulo}>{r.problema.detalle}</Alerta></div>;
  return (
    <>
      <TablaSiniestros pagina={r.datos} enlaces={enlaces} />
      {r.datos.total > 0 && <Paginacion pagina={r.datos.pagina} paginas={r.datos.paginas} total={r.datos.total} porPagina={POR_PAGINA} params={params} />}
    </>
  );
}

function Cargando() {
  return (
    <div className="divide-y divide-linea" aria-busy="true" aria-label="Cargando siniestros">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="flex items-center gap-6 px-5 py-4">
          <Esqueleto className="h-5 w-32" /><Esqueleto className="h-5 w-20" /><Esqueleto className="h-5 flex-1" /><Esqueleto className="h-5 w-24" />
        </div>
      ))}
    </div>
  );
}

export default async function Siniestros({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sesion = await leerSesion();
  if (!sesion) redirect("/entrar");
  const sp = await searchParams;
  const params: Params = Object.fromEntries(CLAVES.map((k) => [k, sp[k]]).filter(([, v]) => v));
  const pagina = Math.max(1, Number(sp.pagina) || 1);

  const [vias, barrios] = await Promise.all([leer<Via[]>("/catalogos/vias"), leer<Barrio[]>("/catalogos/barrios")]);
  const registra = puede(sesion.rol, "registrar");
  const detalle = puede(sesion.rol, "verDetalle");
  const llave = JSON.stringify([params, pagina]);

  return (
    <>
      <EncabezadoPagina titulo="Siniestros"
        descripcion={sesion.rol === "auditor" ? "Modo lectura: puede revisar todos los registros, pero no modificarlos." : sesion.rol === "secretario" ? "Consulta de los siniestros por lugar y fecha, para decidir dónde intervenir." : "Todos los siniestros registrados en Caldas, del más reciente al más antiguo."}
        acciones={registra ? <BotonEnlace href="/siniestros/nuevo" variante="primario" icono={<FilePlus2 aria-hidden className="size-[18px]" />}>Registrar siniestro</BotonEnlace> : undefined} />

      <div className="flex flex-col gap-4">
        <Filtros vias={vias.ok ? vias.datos : []} barrios={barrios.ok ? barrios.datos : []}
          preajuste={registra ? { etiqueta: "Heridos por seguir (IPAT con heridos)", params: { gravedad: "CON HERIDOS", origen: "IPAT" } } : undefined} />
        <Panel>
          <Suspense key={llave} fallback={<Cargando />}>
            <Resultado params={params} pagina={pagina} enlaces={detalle} />
          </Suspense>
        </Panel>
      </div>
    </>
  );
}
