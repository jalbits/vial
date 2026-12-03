"use client";
import clsx from "clsx";
import { useId, useState, type ReactNode } from "react";

/**
 * Gráficos de barras horizontales en HTML (sin librería). Especificaciones de la guía dataviz:
 * barra de 20 px (máx. 24), extremo de 4 px redondeado y base recta, 2 px de pintura entre segmentos,
 * cuadrícula hairline, valor en la punta, tooltip por marca al pasar el cursor o enfocar (también con teclado),
 * y el texto nunca lleva el color de la serie. Toda cifra del tooltip existe también en la vista de tabla.
 */

/** `texto` es el valor ya formateado: los componentes de cliente no reciben funciones del servidor. */
export interface Segmento { clave: string; nombre: string; valor: number; texto: string; color: string }
export interface FilaBarra {
  id: string | number;
  etiqueta: string;
  subetiqueta?: string;
  href?: string;
  segmentos: Segmento[];
  /** Texto en la punta (cifra del total). */
  valorTexto: string;
  /** Líneas del tooltip además de los segmentos. */
  extra?: string[];
}

interface Props {
  filas: FilaBarra[];
  dominio: number;
  ticks: { valor: number; texto: string }[];
  /** Si hay 2+ series se dibuja la leyenda (la identidad nunca depende solo del color). */
  leyenda?: { nombre: string; color: string }[];
  descripcion: string;
  anchoEtiqueta?: string;
}

export function BarrasHorizontales({ filas, dominio, ticks, leyenda, descripcion, anchoEtiqueta = "11rem" }: Props) {
  const [activa, setActiva] = useState<string | number | null>(null);
  const idDesc = useId();
  return (
    <figure aria-describedby={idDesc} className="w-full">
      <figcaption id={idDesc} className="sr-only">{descripcion}</figcaption>
      {leyenda && leyenda.length > 1 && (
        <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-tinta-2">
          {leyenda.map((l) => (
            <li key={l.nombre} className="flex items-center gap-2"><span aria-hidden className="h-2.5 w-5 rounded-[2px]" style={{ background: l.color }} />{l.nombre}</li>
          ))}
        </ul>
      )}
      <div className="relative" style={{ ["--ancho-etiqueta" as string]: anchoEtiqueta }}>
        {/* Cuadrícula: hairline sólida, recesiva */}
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 left-0 md:left-[calc(var(--ancho-etiqueta)+0.75rem)]">
          {ticks.map((t) => (
            <div key={t.valor} className="absolute inset-y-0 w-px bg-linea" style={{ left: `${(t.valor / dominio) * 100}%` }}>
              <span className="absolute -top-6 -translate-x-1/2 text-xs text-tinta-3">{t.texto}</span>
            </div>
          ))}
        </div>
        <ol className="relative mt-7 flex flex-col">
          {filas.map((f) => {
            const total = f.segmentos.reduce((s, x) => s + x.valor, 0);
            const abierta = activa === f.id;
            return (
              <li key={f.id} className="relative" onMouseEnter={() => setActiva(f.id)} onMouseLeave={() => setActiva((a) => (a === f.id ? null : a))}>
                <div tabIndex={0} role="group" aria-label={`${f.etiqueta}: ${f.valorTexto}`}
                  onFocus={() => setActiva(f.id)} onBlur={() => setActiva((a) => (a === f.id ? null : a))}
                  className={clsx("grid min-h-10 grid-cols-1 items-center gap-x-3 rounded-md py-1 outline-offset-0 md:grid-cols-[var(--ancho-etiqueta)_1fr]", abierta && "bg-superficie-2")}>
                  <div className="min-w-0 pr-2 md:text-right">
                    <span className="block truncate text-[15px] text-tinta">{f.etiqueta}</span>
                    {f.subetiqueta && <span className="block truncate text-xs text-tinta-3">{f.subetiqueta}</span>}
                  </div>
                  <div className="relative h-5">
                    {/* Ancho = valor / dominio. La etiqueta va en posición absoluta: así no le quita espacio a la barra. */}
                    <div className="flex h-5 gap-[2px]" style={{ width: `${(total / dominio) * 100}%` }}>
                      {f.segmentos.map((s, i) => (
                        <span key={s.clave} className={clsx("h-full transition-[filter] duration-150", i === f.segmentos.length - 1 && "rounded-r-[4px]", abierta && "brightness-110")}
                          // flex-grow normalizado a suma 1: con una suma < 1 el navegador reparte solo esa fracción del espacio libre y la barra queda corta.
                          style={{ background: s.color, flexGrow: total > 0 ? s.valor / total : 0, flexBasis: 0, minWidth: s.valor > 0 ? 2 : 0 }} />
                      ))}
                    </div>
                    <span className="absolute top-1/2 -translate-y-1/2 text-sm font-semibold text-tinta" style={{ left: `calc(${(total / dominio) * 100}% + 0.5rem)` }}>{f.valorTexto}</span>
                  </div>
                </div>
                {abierta && (
                  <div role="tooltip" className="pointer-events-none absolute top-full left-4 z-20 -mt-1 min-w-52 rounded-control border border-linea-fuerte bg-superficie px-3 py-2 text-sm shadow-lg md:left-[calc(var(--ancho-etiqueta)+0.75rem)]">
                    <p className="font-semibold">{f.etiqueta}</p>
                    {f.segmentos.map((s) => (
                      <p key={s.clave} className="mt-1 flex items-center gap-2 text-tinta-2">
                        <span aria-hidden className="h-0.5 w-3.5 rounded" style={{ background: s.color, height: 3 }} />{s.nombre}<span className="ml-auto pl-4 font-semibold text-tinta">{s.texto}</span>
                      </p>
                    ))}
                    {f.extra?.map((t) => <p key={t} className="mt-1 text-tinta-3">{t}</p>)}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </figure>
  );
}

/** Alterna entre el gráfico y su tabla: toda cifra es alcanzable sin pasar el cursor. */
export function GraficoConTabla({ grafico, tabla, titulo, nota }: { grafico: ReactNode; tabla: ReactNode; titulo: string; nota?: ReactNode }) {
  const [vista, setVista] = useState<"grafico" | "tabla">("grafico");
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-2xl">{titulo}</h2>{nota && <p className="mt-0.5 text-sm text-tinta-2">{nota}</p>}</div>
        <div role="group" aria-label="Forma de ver los datos" className="flex rounded-control border border-linea-fuerte p-0.5 text-sm">
          {(["grafico", "tabla"] as const).map((v) => (
            <button key={v} type="button" aria-pressed={vista === v} onClick={() => setVista(v)}
              className={clsx("rounded-[8px] px-3 py-1", vista === v ? "bg-rol font-semibold text-rol-tinta" : "text-tinta-2 hover:text-tinta")}>{v === "grafico" ? "Gráfico" : "Tabla"}</button>
          ))}
        </div>
      </div>
      {vista === "grafico" ? grafico : tabla}
    </div>
  );
}
