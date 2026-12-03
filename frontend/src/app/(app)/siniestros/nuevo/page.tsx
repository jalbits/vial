import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Alerta, EncabezadoPagina } from "@/components/ui/bloques";
import { leer } from "@/lib/api";
import { puede } from "@/lib/roles";
import { leerSesion } from "@/lib/sesion";
import type { Agente, Barrio, Factor, Via } from "@/lib/tipos";
import { AsistenteRegistro } from "./asistente";

export const metadata: Metadata = { title: "Registrar siniestro" };

export default async function Nuevo() {
  const sesion = await leerSesion();
  if (!sesion || !puede(sesion.rol, "registrar")) redirect("/siniestros");
  const [barrios, vias, agentes, factores] = await Promise.all([
    leer<Barrio[]>("/catalogos/barrios"), leer<Via[]>("/catalogos/vias"), leer<Agente[]>("/catalogos/agentes"), leer<Factor[]>("/catalogos/factores"),
  ]);
  const falla = [barrios, vias, agentes, factores].find((r) => !r.ok);
  if (falla && !falla.ok) return <Alerta titulo="No se pueden cargar los catálogos">{falla.problema.detalle}</Alerta>;
  if (!barrios.ok || !vias.ok || !agentes.ok || !factores.ok) return null;

  return (
    <>
      <EncabezadoPagina titulo="Registrar siniestro" descripcion="Transcriba el IPAT en cinco pasos. Todo se guarda junto, o no se guarda nada." />
      <AsistenteRegistro catalogos={{ barrios: barrios.datos, vias: vias.datos, agentes: agentes.datos, factores: factores.datos }} />
    </>
  );
}
