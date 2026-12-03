import { Vacio } from "@/components/ui/bloques";
import { BotonEnlace } from "@/components/ui/boton";

export default function NoEncontrado() {
  return <Vacio titulo="No existe ese siniestro" accion={<BotonEnlace href="/siniestros" variante="primario">Volver al listado</BotonEnlace>}>Revise el radicado. Puede buscarlo desde el listado.</Vacio>;
}
