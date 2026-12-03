"use client";
import { Vacio } from "@/components/ui/bloques";
import { Boton, BotonEnlace } from "@/components/ui/boton";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <Vacio titulo="Algo salió mal" accion={<div className="flex gap-2"><Boton variante="primario" onClick={reset}>Intentar de nuevo</Boton><BotonEnlace href="/" variante="secundario">Ir al inicio</BotonEnlace></div>}>
        No se pudo mostrar esta pantalla. Sus datos no se perdieron. Si el problema continúa, avise al administrador.
      </Vacio>
    </div>
  );
}
