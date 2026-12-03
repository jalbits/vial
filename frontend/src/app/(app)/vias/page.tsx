import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Alerta, EncabezadoPagina, Panel } from "@/components/ui/bloques";
import { BarrasHorizontales, GraficoConTabla } from "@/components/graficos/barras";
import { leer } from "@/lib/api";
import { decimal, numero } from "@/lib/formato";
import { puede } from "@/lib/roles";
import { leerSesion } from "@/lib/sesion";
import type { ViaCritica } from "@/lib/tipos";
import { SelectorUmbral } from "./umbral";

export const metadata: Metadata = { title: "Vías críticas" };

const COLOR_FRECUENCIA = "var(--serie-1)";
const COLOR_LETALIDAD = "var(--serie-2)";

export default async function ViasCriticas({ searchParams }: { searchParams: Promise<{ umbral?: string }> }) {
  const sesion = await leerSesion();
  if (!sesion || !puede(sesion.rol, "verVias")) redirect("/siniestros");
  const umbral = Math.max(0, Number((await searchParams).umbral) || 50);

  const [lista, conUmbralBase] = await Promise.all([
    leer<ViaCritica[]>("/analitica/vias-criticas", { umbral, limite: 100 }),
    leer<ViaCritica[]>("/analitica/vias-criticas", { umbral: 50, limite: 100 }),
  ]);
  if (!lista.ok) return <Alerta titulo={lista.problema.titulo}>{lista.problema.detalle}</Alerta>;
  const vias = lista.datos;
  const top = vias.slice(0, 12);
  // Con holgura a la derecha para que la cifra de la punta no choque con el borde del gráfico.
  const dominio = Math.max(0.2, Math.ceil(Math.max(0, ...top.map((v) => v.indice)) * 1.12 * 10) / 10);

  // Hallazgo de la entrega 8: con el volumen actual el umbral de 50 ya no filtra, y una vía con pocos casos puede subir por su letalidad.
  const noFiltra = conUmbralBase.ok && umbral === 50 && conUmbralBase.datos.length >= 30;
  const inflada = top.slice(0, 5).find((v) => v.siniestros < 150 && v.letalidadRelativa > v.frecuenciaRelativa + 0.4);

  const filas = top.map((v, i) => ({
    id: v.idVia, etiqueta: v.via, subetiqueta: `${numero(v.siniestros)} siniestros, ${numero(v.conMuertos)} con muertos`,
    valorTexto: decimal(v.indice),
    segmentos: [
      { clave: "f", nombre: "Frecuencia (la mitad del índice)", valor: 0.5 * v.frecuenciaRelativa, texto: decimal(0.5 * v.frecuenciaRelativa), color: COLOR_FRECUENCIA },
      { clave: "l", nombre: "Letalidad (la mitad del índice)", valor: 0.5 * v.letalidadRelativa, texto: decimal(0.5 * v.letalidadRelativa), color: COLOR_LETALIDAD },
    ],
    extra: [`Puesto ${i + 1}: índice ${decimal(v.indice)}`, `${numero(v.conMuertos)} de ${numero(v.siniestros)} siniestros con muertos`],
  }));

  return (
    <>
      <EncabezadoPagina titulo="Vías críticas"
        descripcion="Las vías con más siniestros y mayor letalidad. El índice pesa igual la frecuencia y la letalidad, cada una relativa al máximo entre las vías."
        acciones={<SelectorUmbral umbral={umbral} />} />

      <div className="flex flex-col gap-6">
        {noFiltra && (
          <Alerta tono="info" titulo="Con 50 siniestros el umbral ya no filtra">
            Las {conUmbralBase.ok ? conUmbralBase.datos.length : ""} vías con siniestros IPAT lo superan. Pruebe un mínimo mayor para ver las que realmente concentran el problema.
          </Alerta>
        )}
        {inflada && (
          <Alerta tono="info" titulo={`${inflada.via} sube por su letalidad, no por su frecuencia`}>
            Tiene {numero(inflada.conMuertos)} siniestros con muertos de {numero(inflada.siniestros)}. Con pocos casos, una sola muerte más cambia mucho su puesto: úsela con cautela.
          </Alerta>
        )}

        <Panel className="p-5 md:p-7">
          {vias.length === 0 ? (
            <p className="py-8 text-center text-tinta-2">Ninguna vía tiene {numero(umbral)} siniestros o más. Pruebe con un mínimo menor.</p>
          ) : (
            <GraficoConTabla titulo={`Las ${top.length} vías con mayor índice`} nota={`${numero(vias.length)} vías cumplen el mínimo de ${numero(umbral)} siniestros. La barra se divide en el aporte de cada componente.`}
              grafico={<BarrasHorizontales filas={filas} dominio={dominio} anchoEtiqueta="15rem"
                descripcion="Barras horizontales apiladas: el índice de cada vía dividido en el aporte de la frecuencia y el de la letalidad."
                ticks={Array.from({ length: Math.round(dominio * 5) + 1 }, (_, i) => i / 5).filter((t) => t <= dominio).map((t) => ({ valor: t, texto: decimal(t, 1) }))}
                leyenda={[{ nombre: "Frecuencia", color: COLOR_FRECUENCIA }, { nombre: "Letalidad", color: COLOR_LETALIDAD }]} />}
              tabla={
                <div className="overflow-x-auto">
                  <table className="w-full text-[15px]">
                    <thead><tr className="border-b border-linea text-left text-sm text-tinta-3">
                      <th className="py-2 pr-3 font-medium">Puesto</th><th className="px-3 py-2 font-medium">Vía</th><th className="px-3 py-2 text-right font-medium">Siniestros</th><th className="px-3 py-2 text-right font-medium">Con muertos</th>
                      <th className="px-3 py-2 text-right font-medium">Frecuencia relativa</th><th className="px-3 py-2 text-right font-medium">Letalidad relativa</th><th className="px-3 py-2 text-right font-medium">Índice</th><th className="py-2 pl-3"><span className="sr-only">Ver</span></th>
                    </tr></thead>
                    <tbody>{vias.map((v, i) => (
                      <tr key={v.idVia} className="border-b border-linea last:border-0">
                        <td className="py-2.5 pr-3 text-tinta-3">{i + 1}</td><td className="px-3 py-2.5 font-medium">{v.via}</td>
                        <td className="px-3 py-2.5 text-right">{numero(v.siniestros)}</td><td className="px-3 py-2.5 text-right">{numero(v.conMuertos)}</td>
                        <td className="px-3 py-2.5 text-right">{decimal(v.frecuenciaRelativa)}</td><td className="px-3 py-2.5 text-right">{decimal(v.letalidadRelativa)}</td>
                        <td className="px-3 py-2.5 text-right font-semibold">{decimal(v.indice)}</td>
                        <td className="py-2.5 pl-3 text-right"><Link className="text-sm underline underline-offset-4" href={`/siniestros?idVia=${v.idVia}&origen=IPAT`}>Ver siniestros</Link></td>
                      </tr>))}</tbody>
                  </table>
                </div>} />
          )}
        </Panel>
      </div>
    </>
  );
}
