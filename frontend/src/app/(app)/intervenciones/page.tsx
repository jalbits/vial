import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Alerta, EncabezadoPagina, Panel, Vacio } from "@/components/ui/bloques";
import { Insignia } from "@/components/ui/insignias";
import { leer } from "@/lib/api";
import { etiqueta, fecha, moneda } from "@/lib/formato";
import { puede } from "@/lib/roles";
import { leerSesion } from "@/lib/sesion";
import type { Barrio, Intervencion, Via } from "@/lib/tipos";
import { FiltrosIntervenciones } from "./filtros";
import { EliminarIntervencion, FormularioIntervencion } from "./formulario";

export const metadata: Metadata = { title: "Intervenciones" };

export default async function Intervenciones({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sesion = await leerSesion();
  if (!sesion || !puede(sesion.rol, "verIntervenciones")) redirect("/siniestros");
  const sp = await searchParams;
  const [lista, vias, barrios] = await Promise.all([
    leer<Intervencion[]>("/intervenciones", { tipo: sp.tipo, idVia: sp.idVia, idBarrio: sp.idBarrio }),
    leer<Via[]>("/catalogos/vias"), leer<Barrio[]>("/catalogos/barrios"),
  ]);
  const gestiona = puede(sesion.rol, "gestionarIntervenciones");
  const elimina = puede(sesion.rol, "eliminarIntervencion");
  const v = vias.ok ? vias.datos : [];
  const b = barrios.ok ? barrios.datos : [];

  return (
    <>
      <EncabezadoPagina titulo="Intervenciones"
        descripcion={gestiona ? "Lo que la Secretaría ha hecho en las vías y los barrios. Registre cada obra o campaña para medir después si sirvió." : "Lo que la Secretaría ha hecho en las vías y los barrios. Modo lectura."}
        acciones={gestiona ? <FormularioIntervencion vias={v} barrios={b} /> : undefined} />
      <div className="flex flex-col gap-4">
        <FiltrosIntervenciones vias={v} barrios={b} />
        <Panel>
          {!lista.ok ? <div className="p-4"><Alerta titulo={lista.problema.titulo}>{lista.problema.detalle}</Alerta></div>
            : lista.datos.length === 0 ? <Vacio titulo="Ninguna intervención coincide">Pruebe con otros filtros{gestiona ? " o registre una nueva" : ""}.</Vacio>
            : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[46rem] text-[15px]">
                  <thead><tr className="border-b border-linea text-left text-sm text-tinta-3">
                    <th className="px-5 py-3 font-medium">Intervención</th><th className="px-3 py-3 font-medium">Lugar</th><th className="px-3 py-3 font-medium">Periodo</th><th className="px-3 py-3 text-right font-medium">Costo</th>
                    {(gestiona || elimina) && <th className="px-5 py-3"><span className="sr-only">Acciones</span></th>}
                  </tr></thead>
                  <tbody>{lista.datos.map((i) => (
                    <tr key={i.id} className="border-b border-linea last:border-0 hover:bg-superficie-2">
                      <td className="max-w-80 px-5 py-3"><span className="block font-medium">{etiqueta(i.tipo)}</span><span className="block truncate text-sm text-tinta-3" title={i.descripcion}>{i.descripcion}</span></td>
                      <td className="px-3 py-3"><span className="block">{i.via?.nombre ?? i.barrio?.nombre}</span><span className="block text-sm text-tinta-3">{i.via ? "Vía" : "Barrio"}</span></td>
                      <td className="px-3 py-3 whitespace-nowrap">{fecha(i.fechaInicio)}{i.fechaFin ? <> a {fecha(i.fechaFin)}</> : <Insignia tono="exito" className="ml-2">En curso</Insignia>}</td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">{i.costo === null ? <span className="text-tinta-3">Sin dato</span> : moneda(i.costo)}</td>
                      {(gestiona || elimina) && (
                        <td className="px-5 py-2"><div className="flex justify-end gap-1">
                          {gestiona && <FormularioIntervencion vias={v} barrios={b} existente={i} />}
                          {elimina && <EliminarIntervencion id={i.id} descripcion={i.descripcion} />}
                        </div></td>
                      )}
                    </tr>))}</tbody>
                </table>
              </div>
            )}
        </Panel>
      </div>
    </>
  );
}
