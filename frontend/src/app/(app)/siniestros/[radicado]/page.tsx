import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Alerta, Panel } from "@/components/ui/bloques";
import { ArrowLeft } from "@/components/ui/iconos";
import { EstadoPersona, Insignia, MedidorGravedad } from "@/components/ui/insignias";
import { leer } from "@/lib/api";
import { etiqueta, fechaLarga, hora } from "@/lib/formato";
import { puede } from "@/lib/roles";
import { leerSesion } from "@/lib/sesion";
import type { DetalleSiniestro } from "@/lib/tipos";
import { ActualizarEstado, EliminarSiniestro, QuitarHipotesis } from "./acciones-detalle";

export async function generateMetadata({ params }: { params: Promise<{ radicado: string }> }): Promise<Metadata> {
  return { title: decodeURIComponent((await params).radicado) };
}

const Dato = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
  <div className="min-w-0"><dt className="text-sm text-tinta-3">{titulo}</dt><dd className="mt-0.5 break-words">{children || <span className="text-tinta-3">Sin dato</span>}</dd></div>
);

export default async function DetalleSiniestroPagina({ params }: { params: Promise<{ radicado: string }> }) {
  const sesion = await leerSesion();
  if (!sesion) redirect("/entrar");
  const radicado = decodeURIComponent((await params).radicado);
  if (!puede(sesion.rol, "verDetalle")) redirect("/siniestros");

  const r = await leer<DetalleSiniestro>(`/siniestros/${encodeURIComponent(radicado)}`);
  if (!r.ok) {
    if (r.problema.estado === 404) notFound();
    return <Alerta titulo={r.problema.titulo}>{r.problema.detalle}</Alerta>;
  }
  const s = r.datos;
  const edita = puede(sesion.rol, "actualizarEstado") && s.origen === "IPAT";
  const esAdmin = sesion.rol === "admin";
  const etiquetaVehiculo = (id: number | null) => {
    if (id === null) return "Sin vehículo";
    const i = s.vehiculos.findIndex((v) => v.id === id);
    const v = s.vehiculos[i];
    return v ? `Vehículo ${i + 1}, ${etiqueta(v.claseVehiculo).toLowerCase()}` : `Vehículo ${id}`;
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/siniestros" className="mb-3 inline-flex items-center gap-1.5 text-sm text-tinta-2 hover:text-tinta"><ArrowLeft aria-hidden className="size-4" />Siniestros</Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[2.2rem] tracking-wide md:text-5xl">{s.radicado}</h1>
            <p className="mt-1 text-tinta-2">{fechaLarga(s.fecha)}{s.hora ? `, ${hora(s.hora)}` : ""}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <MedidorGravedad gravedad={s.gravedad} className="rounded-control border border-linea bg-superficie px-3 py-2" />
            <Insignia tono={s.origen === "IPAT" ? "rol" : "neutro"}>{etiqueta(s.origen)}</Insignia>
          </div>
        </div>
      </div>

      {s.origen === "HISTORICO" && <Alerta tono="lectura" titulo="Registro histórico">Se migró desde la hoja de cálculo anterior. No tiene personas, vehículos ni hipótesis y no se modifica.</Alerta>}
      {sesion.rol === "auditor" && <Alerta tono="lectura" titulo="Modo lectura">Puede revisar este registro, pero no modificarlo.</Alerta>}

      <Panel className="p-5 md:p-6">
        <h2 className="mb-4 text-2xl">Lugar y circunstancias</h2>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4">
          <Dato titulo="Vía">{s.via?.nombre}</Dato>
          <Dato titulo="Barrio">{s.barrio?.nombre}</Dato>
          <Dato titulo="Dirección">{s.direccion}</Dato>
          <Dato titulo="Coordenadas">{s.latitud !== null && s.longitud !== null ? `${s.latitud}, ${s.longitud}` : ""}</Dato>
          <Dato titulo="Clase de siniestro">{etiqueta(s.clase)}</Dato>
          <Dato titulo="Diseño del lugar">{etiqueta(s.diseno)}</Dato>
          <Dato titulo="Agente que atendió">{s.agente?.codigo}</Dato>
          <Dato titulo="Hipótesis registradas">{String(s.hipotesis.length)}</Dato>
        </dl>
      </Panel>

      {s.origen === "IPAT" && (
        <>
          <Panel>
            <h2 className="px-5 pt-5 pb-3 text-2xl md:px-6">Vehículos <span className="text-tinta-3">({s.vehiculos.length})</span></h2>
            {s.vehiculos.length === 0 ? <p className="px-6 pb-5 text-tinta-2">Este siniestro no tiene vehículos involucrados.</p> : (
              <div className="overflow-x-auto">
                <table className="w-full text-[15px]">
                  <thead><tr className="border-y border-linea text-left text-sm text-tinta-3">
                    <th className="px-5 py-2.5 font-medium md:px-6">Vehículo</th><th className="px-3 py-2.5 font-medium">Clase</th><th className="px-3 py-2.5 font-medium">Placa</th><th className="px-3 py-2.5 font-medium">Servicio</th><th className="px-5 py-2.5 font-medium md:px-6">Se dio a la fuga</th>
                  </tr></thead>
                  <tbody>{s.vehiculos.map((v, i) => (
                    <tr key={v.id} className="border-b border-linea last:border-0">
                      <td className="px-5 py-3 font-medium md:px-6">Vehículo {i + 1}</td><td className="px-3 py-3">{etiqueta(v.claseVehiculo)}</td>
                      <td className="px-3 py-3">{v.placa ?? <span className="text-tinta-3">Sin placa</span>}</td><td className="px-3 py-3">{v.servicio ? etiqueta(v.servicio) : <span className="text-tinta-3">Sin dato</span>}</td>
                      <td className="px-5 py-3 md:px-6">{v.seDioALaFuga ? <Insignia tono="peligro">Sí</Insignia> : "No"}</td>
                    </tr>))}</tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel>
            <div className="flex flex-wrap items-end justify-between gap-2 px-5 pt-5 pb-3 md:px-6">
              <h2 className="text-2xl">Personas <span className="text-tinta-3">({s.personas.length})</span></h2>
              <p className="text-sm text-tinta-3">Por privacidad (Ley 1581), VIAL no guarda nombre ni documento.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[15px]">
                <thead><tr className="border-y border-linea text-left text-sm text-tinta-3">
                  <th className="px-5 py-2.5 font-medium md:px-6">Rol</th><th className="px-3 py-2.5 font-medium">En</th><th className="px-3 py-2.5 font-medium">Edad</th><th className="px-3 py-2.5 font-medium">Sexo</th><th className="px-3 py-2.5 font-medium">Protección</th><th className="px-3 py-2.5 font-medium">Estado</th>{edita && <th className="px-5 py-2.5 md:px-6"><span className="sr-only">Acción</span></th>}
                </tr></thead>
                <tbody>{s.personas.map((p) => (
                  <tr key={p.id} className="border-b border-linea last:border-0">
                    <td className="px-5 py-3 font-medium md:px-6">{etiqueta(p.rol)}</td>
                    <td className="px-3 py-3 text-tinta-2">{etiquetaVehiculo(p.idVehiculo)}</td>
                    <td className="px-3 py-3">{p.edad ?? <span className="text-tinta-3">Sin dato</span>}</td>
                    <td className="px-3 py-3">{p.sexo ? etiqueta(p.sexo) : <span className="text-tinta-3">Sin dato</span>}</td>
                    <td className="px-3 py-3">{p.usabaProteccion === null ? <span className="text-tinta-3">Sin dato</span> : p.usabaProteccion ? "Sí" : "No"}</td>
                    <td className="px-3 py-3"><div className="flex items-center gap-2"><EstadoPersona estado={p.estado} />{p.diasHastaFallecimiento !== null && <span className="text-sm text-tinta-3">a los {p.diasHastaFallecimiento} días</span>}</div></td>
                    {edita && <td className="px-5 py-2 text-right md:px-6"><ActualizarEstado radicado={s.radicado} persona={p} otras={s.personas.filter((o) => o.id !== p.id)} etiquetaPersona={`${etiqueta(p.rol)}, ${etiquetaVehiculo(p.idVehiculo).toLowerCase()}`} /></td>}
                  </tr>))}</tbody>
              </table>
            </div>
          </Panel>

          <Panel className="p-5 md:p-6">
            <h2 className="mb-1 text-2xl">Hipótesis del siniestro <span className="text-tinta-3">({s.hipotesis.length})</span></h2>
            <p className="mb-4 text-sm text-tinta-3">Códigos oficiales del IPAT. Todo siniestro debe conservar al menos una.</p>
            <ul className="flex flex-wrap gap-2">
              {s.hipotesis.map((h) => (
                <li key={h.codigoIpat} className="flex items-center gap-2 rounded-control border border-linea-fuerte bg-superficie-2 py-1.5 pr-1.5 pl-3 text-[15px]">
                  <span className="font-display font-semibold">{h.codigoIpat}</span><span>{h.nombre}</span><span className="text-sm text-tinta-3">{etiqueta(h.categoria)}</span>
                  {esAdmin && <QuitarHipotesis radicado={s.radicado} codigo={h.codigoIpat} nombre={h.nombre} />}
                </li>))}
            </ul>
          </Panel>
        </>
      )}

      {esAdmin && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-panel border border-linea bg-superficie px-5 py-4">
          <div><p className="font-semibold">Eliminar este siniestro</p><p className="text-sm text-tinta-2">Solo el administrador puede intentarlo. La base protege los registros con datos asociados.</p></div>
          <EliminarSiniestro radicado={s.radicado} />
        </div>
      )}
    </div>
  );
}
