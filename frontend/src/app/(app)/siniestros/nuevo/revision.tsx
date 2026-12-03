import { MedidorGravedad } from "@/components/ui/insignias";
import { etiqueta, fechaLarga } from "@/lib/formato";
import type { Borrador } from "./estado";
import { gravedadDelBorrador, nombreVehiculo } from "./estado";
import type { Catalogos } from "./pasos";

const minuscula = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

const Fila = ({ t, children }: { t: string; children: React.ReactNode }) => (
  <div className="grid grid-cols-[9rem_1fr] gap-3 py-2 text-[15px] sm:grid-cols-[11rem_1fr]">
    <dt className="text-tinta-3">{t}</dt>
    <dd className="min-w-0 break-words">{children || <span className="text-tinta-3">Sin dato</span>}</dd>
  </div>
);

/** Último paso: nada se escribe aquí, solo se confirma. La gravedad se muestra calculada, no se digita. */
export function PasoRevision({ b, catalogos }: { b: Borrador; catalogos: Catalogos }) {
  const via = catalogos.vias.find((v) => String(v.id) === b.idVia)?.nombre;
  const barrio = catalogos.barrios.find((x) => String(x.id) === b.idBarrio)?.nombre;
  const agente = catalogos.agentes.find((x) => String(x.id) === b.idAgente)?.codigo;
  const gravedad = gravedadDelBorrador(b);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-control bg-superficie-2 px-4 py-3">
        <div>
          <p className="font-medium">Gravedad del siniestro</p>
          <p className="text-sm text-tinta-2">Se calcula con el estado de las personas; no hay que digitarla.</p>
        </div>
        <MedidorGravedad gravedad={gravedad} className="text-lg" />
      </div>

      <dl className="divide-y divide-linea">
        <Fila t="Radicado"><span className="font-display text-lg font-semibold tracking-wide">{b.radicado.trim()}</span></Fila>
        <Fila t="Fecha y hora">{b.fecha ? `${fechaLarga(b.fecha)}${b.hora ? `, ${b.hora}` : ""}` : ""}</Fila>
        <Fila t="Lugar">{[via, barrio, b.direccion.trim()].filter(Boolean).join(", ")}</Fila>
        <Fila t="Clase y diseño">{[etiqueta(b.clase), etiqueta(b.diseno)].filter(Boolean).join(", ")}</Fila>
        <Fila t="Coordenadas">{b.latitud && b.longitud ? `${b.latitud}, ${b.longitud}` : ""}</Fila>
        <Fila t="Agente">{agente}</Fila>
        <Fila t={`Vehículos (${b.vehiculos.length})`}>
          {b.vehiculos.length ? <ul>{b.vehiculos.map((v, i) => <li key={v.ref}>Vehículo {i + 1}: {etiqueta(v.claseVehiculo)}{v.placa ? `, placa ${v.placa.toUpperCase()}` : ""}{v.seDioALaFuga ? ", se dio a la fuga" : ""}</li>)}</ul> : "Ninguno"}
        </Fila>
        <Fila t={`Personas (${b.personas.length})`}>
          {b.personas.length ? <ul>{b.personas.map((p) => (
            <li key={p.clave}>{etiqueta(p.rol)}{p.rol !== "PEATON" && p.vehiculoRef ? ` en ${minuscula(nombreVehiculo(b, p.vehiculoRef))}` : ""}, {etiqueta(p.estado).toLowerCase()}{p.estado === "FALLECIDO" ? ` a los ${p.dias} días` : ""}{p.edad ? `, ${p.edad} años` : ""}</li>
          ))}</ul> : "Ninguna"}
        </Fila>
        <Fila t={`Hipótesis (${b.hipotesis.length})`}>
          <ul>{b.hipotesis.map((c) => <li key={c}><span className="font-display font-semibold">{c}</span> {catalogos.factores.find((f) => f.codigoIpat === c)?.nombre}</li>)}</ul>
        </Fila>
      </dl>
    </div>
  );
}
