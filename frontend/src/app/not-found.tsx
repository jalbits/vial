import { Vacio } from "@/components/ui/bloques";
import { BotonEnlace } from "@/components/ui/boton";

export default function NoEncontrado() {
  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <Vacio titulo="Esta página no existe" accion={<BotonEnlace href="/" variante="primario">Ir al inicio</BotonEnlace>}>La dirección puede estar mal escrita o la página se movió.</Vacio>
    </div>
  );
}
