import Link from "next/link";
import clsx from "clsx";
import { Insignia, MedidorGravedad } from "@/components/ui/insignias";
import { Vacio } from "@/components/ui/bloques";
import { BotonEnlace } from "@/components/ui/boton";
import { etiqueta, fecha, hora, numero } from "@/lib/formato";
import type { Pagina, ResumenSiniestro } from "@/lib/tipos";

function Radicado({ s, enlace }: { s: ResumenSiniestro; enlace: boolean }) {
  const t = <span className="font-display text-lg font-semibold tracking-wide">{s.radicado}</span>;
  return enlace
    ? <Link href={`/siniestros/${encodeURIComponent(s.radicado)}`} className="underline-offset-4 hover:underline after:absolute after:inset-0 md:after:hidden">{t}</Link>
    : t;
}

export function TablaSiniestros({ pagina, enlaces }: { pagina: Pagina<ResumenSiniestro>; enlaces: boolean }) {
  if (pagina.datos.length === 0) {
    return (
      <Vacio titulo="Ningún siniestro coincide" accion={<BotonEnlace href="/siniestros" variante="secundario">Ver todos los siniestros</BotonEnlace>}>
        Pruebe con otro rango de fechas o quite algún filtro.
      </Vacio>
    );
  }
  return (
    <>
      <table className="hidden w-full text-[15px] md:table">
        <thead>
          <tr className="border-b border-linea text-left text-sm text-tinta-3">
            <th className="px-5 py-3 font-medium">Radicado</th>
            <th className="px-3 py-3 font-medium">Fecha</th>
            <th className="px-3 py-3 font-medium">Lugar</th>
            <th className="px-3 py-3 font-medium">Clase</th>
            <th className="px-3 py-3 font-medium">Gravedad</th>
            <th className="px-3 py-3 text-right font-medium">Vehículos</th>
            <th className="px-3 py-3 text-right font-medium">Personas</th>
            <th className="px-5 py-3 font-medium">Origen</th>
          </tr>
        </thead>
        <tbody>
          {pagina.datos.map((s) => (
            <tr key={s.radicado} className={clsx("border-b border-linea last:border-0", enlaces && "hover:bg-superficie-2")}>
              <td className="px-5 py-3"><Radicado s={s} enlace={enlaces} /></td>
              <td className="px-3 py-3 whitespace-nowrap">{fecha(s.fecha)}<span className="block text-sm text-tinta-3">{hora(s.hora)}</span></td>
              <td className="max-w-64 px-3 py-3">
                <span className="block truncate">{s.via?.nombre ?? <span className="text-tinta-3">Sin vía</span>}</span>
                <span className="block truncate text-sm text-tinta-3">{s.barrio?.nombre ?? "Sin barrio"}</span>
              </td>
              <td className="px-3 py-3">{s.clase ? etiqueta(s.clase) : <span className="text-tinta-3">Sin dato</span>}</td>
              <td className="px-3 py-3"><MedidorGravedad gravedad={s.gravedad} /></td>
              <td className="px-3 py-3 text-right">{s.vehiculos || <span className="text-tinta-3">0</span>}</td>
              <td className="px-3 py-3 text-right">{s.personas || <span className="text-tinta-3">0</span>}</td>
              <td className="px-5 py-3"><Insignia tono={s.origen === "IPAT" ? "rol" : "neutro"}>{etiqueta(s.origen)}</Insignia></td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="divide-y divide-linea md:hidden">
        {pagina.datos.map((s) => (
          <li key={s.radicado} className="relative flex flex-col gap-1.5 px-4 py-3.5">
            <div className="flex items-start justify-between gap-3">
              <Radicado s={s} enlace={enlaces} />
              <Insignia tono={s.origen === "IPAT" ? "rol" : "neutro"}>{etiqueta(s.origen)}</Insignia>
            </div>
            <MedidorGravedad gravedad={s.gravedad} />
            <p className="text-sm text-tinta-2">{fecha(s.fecha)} {hora(s.hora)} {s.via ? `en ${s.via.nombre}` : ""}{s.barrio ? `, ${s.barrio.nombre}` : ""}</p>
            <p className="text-sm text-tinta-3">{s.clase ? etiqueta(s.clase) : "Clase sin dato"}, {numero(s.vehiculos)} vehículos, {numero(s.personas)} personas</p>
          </li>
        ))}
      </ul>
    </>
  );
}
