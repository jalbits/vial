import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { BarraSegmentada } from "@/components/graficos/barra-segmentada";
import { BarrasHorizontales, GraficoConTabla } from "@/components/graficos/barras";
import { Marca } from "@/components/marca";
import { Alerta, Panel } from "@/components/ui/bloques";
import { BotonEnlace } from "@/components/ui/boton";
import { llamar } from "@/lib/api";
import { etiqueta, numero } from "@/lib/formato";
import type { FilaEstadistica } from "@/lib/tipos";

export const metadata: Metadata = { title: "Estadísticas públicas" };

const COLOR = "var(--barra)";

function agrupar(filas: FilaEstadistica[], clave: (f: FilaEstadistica) => string | null) {
  const m = new Map<string, number>();
  for (const f of filas) { const k = clave(f); if (k) m.set(k, (m.get(k) ?? 0) + f.siniestros); }
  return [...m].sort((a, b) => b[1] - a[1]);
}

function ticksPara(max: number) {
  const paso = [1, 2, 5, 10, 20, 50, 100, 200, 250, 500, 1000, 2000, 5000].find((p) => max / p <= 5) ?? 5000;
  const dominio = Math.ceil((max * 1.12) / paso) * paso;
  return { dominio, ticks: Array.from({ length: Math.floor(dominio / paso) + 1 }, (_, i) => ({ valor: i * paso, texto: numero(i * paso) })) };
}

function Ranking({ titulo, nota, datos, unidad }: { titulo: string; nota: string; datos: [string, number][]; unidad: string }) {
  const { dominio, ticks } = ticksPara(Math.max(1, ...datos.map((d) => d[1])));
  const filas = datos.map(([n, v]) => ({ id: n, etiqueta: n, valorTexto: numero(v), segmentos: [{ clave: "v", nombre: unidad, valor: v, texto: numero(v), color: COLOR }] }));
  return (
    <Panel className="p-5 md:p-7">
      <GraficoConTabla titulo={titulo} nota={nota}
        grafico={<BarrasHorizontales filas={filas} dominio={dominio} ticks={ticks} anchoEtiqueta="10rem" descripcion={`${titulo}. ${nota}`} />}
        tabla={<table className="w-full text-[15px]"><thead><tr className="border-b border-linea text-left text-sm text-tinta-3"><th className="py-2 font-medium">Nombre</th><th className="py-2 text-right font-medium">{unidad}</th></tr></thead>
          <tbody>{datos.map(([n, v]) => <tr key={n} className="border-b border-linea last:border-0"><td className="py-2.5">{n}</td><td className="py-2.5 text-right">{numero(v)}</td></tr>)}</tbody></table>} />
    </Panel>
  );
}

export default async function Publico({ searchParams }: { searchParams: Promise<{ anio?: string }> }) {
  const r = await llamar<FilaEstadistica[]>("/estadisticas/publicas");
  const anios = r.ok ? [...new Set(r.datos.map((f) => f.anio))].sort((a, b) => b - a) : [];
  const anioActual = Number(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota", year: "numeric" }).format(new Date()));
  const pedido = Number((await searchParams).anio);
  // Por defecto, el último año completo: el año en curso solo trae datos parciales.
  const anio = anios.includes(pedido) ? pedido : (anios.find((a) => a < anioActual) ?? anios[0]);
  const filas = r.ok ? r.datos.filter((f) => f.anio === anio) : [];
  const total = filas.reduce((s, f) => s + f.siniestros, 0);
  const porGravedad = (g: string) => filas.filter((f) => f.gravedad === g).reduce((s, f) => s + f.siniestros, 0);

  return (
    <div className="min-h-dvh">
      <header className="border-b border-linea bg-superficie">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 md:px-8">
          <Marca href="/entrar" />
          <BotonEnlace href="/entrar" variante="secundario" tamano="sm">Entrar a VIAL</BotonEnlace>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 md:px-8 md:py-12">
        <h1 className="text-[2.4rem] leading-[1.05] md:text-6xl">Siniestros viales en Caldas</h1>
        <p className="mt-3 max-w-xl text-lg text-tinta-2">Cifras agregadas que publica la Secretaría de Movilidad. No incluyen radicados, direcciones, placas ni datos de las personas.</p>

        {!r.ok ? <Alerta className="mt-8" titulo={r.problema.titulo}>{r.problema.detalle}</Alerta> : (
          <>
            <nav aria-label="Año" className="mt-8 flex gap-2 overflow-x-auto pb-2">
              {anios.map((a) => (
                <Link key={a} href={`/publico?anio=${a}`} aria-current={a === anio ? "page" : undefined}
                  className={clsx("h-9 shrink-0 rounded-full border px-4 text-[15px] leading-[34px] transition-colors", a === anio ? "border-tinta bg-tinta font-semibold text-lienzo" : "border-linea-fuerte bg-superficie hover:bg-superficie-2")}>{a}{a === anioActual ? " (parcial)" : ""}</Link>
              ))}
            </nav>

            <Panel className="mt-6 p-5 md:p-7">
              <p className="font-display text-[2rem] leading-tight md:text-5xl">En {anio} se registraron <span className="whitespace-nowrap">{numero(total)}</span> siniestros.</p>
              <div className="mt-6">
                <BarraSegmentada descripcion={`Siniestros de ${anio} según su gravedad`}
                  partes={[{ nombre: "Solo daños", valor: porGravedad("SOLO DAÑOS"), intensidad: 28 }, { nombre: "Con heridos", valor: porGravedad("CON HERIDOS"), intensidad: 62 }, { nombre: "Con muertos", valor: porGravedad("CON MUERTOS"), intensidad: 100 }]} />
              </div>
            </Panel>

            <div className="mt-6 grid gap-6">
              <Ranking titulo="Por clase de siniestro" nota={`Cuántos siniestros hubo de cada clase en ${anio}.`} unidad="Siniestros"
                datos={agrupar(filas, (f) => (f.clase ? etiqueta(f.clase) : "Sin dato"))} />
              <Ranking titulo="Los 10 barrios con más siniestros" nota={`Barrios con mayor número de siniestros en ${anio}.`} unidad="Siniestros"
                datos={agrupar(filas, (f) => f.barrio).slice(0, 10)} />
            </div>
            <p className="mt-8 max-w-2xl text-sm text-tinta-3">Proyecto de aula de Bases de Datos I: parte de los registros es de demostración. Las cifras agregadas cumplen la Ley 1581 de 2012: no se publica información de personas.</p>
          </>
        )}
      </main>
    </div>
  );
}
