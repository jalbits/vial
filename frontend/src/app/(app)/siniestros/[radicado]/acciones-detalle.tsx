"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Alerta } from "@/components/ui/bloques";
import { Boton } from "@/components/ui/boton";
import { Campo, Entrada, Seleccion } from "@/components/ui/campos";
import { Dialogo } from "@/components/ui/dialogo";
import { Pencil, Trash2, X } from "@/components/ui/iconos";
import { MedidorGravedad } from "@/components/ui/insignias";
import { useToast } from "@/components/ui/toast";
import { ESTADOS_PERSONA, MAX_DIAS, gravedadDesde } from "@/lib/reglas";
import type { Persona, Problema } from "@/lib/tipos";
import { actualizarEstadoPersona, eliminarSiniestro, quitarHipotesis } from "../acciones";

const errorDe = (p: Problema | null, campo: string) => p?.errores.find((e) => e.campo === campo)?.mensaje;

/** Paso 9 del negocio: un herido fallece (o se recupera) durante los 30 días siguientes. La gravedad se recalcula sola. */
export function ActualizarEstado({ radicado, persona, otras, etiquetaPersona }: { radicado: string; persona: Persona; otras: Persona[]; etiquetaPersona: string }) {
  const router = useRouter();
  const toast = useToast();
  const [abierto, setAbierto] = useState(false);
  const [estado, setEstado] = useState<string>(persona.estado);
  const [dias, setDias] = useState(persona.diasHastaFallecimiento?.toString() ?? "");
  const [problema, setProblema] = useState<Problema | null>(null);
  const [errorDias, setErrorDias] = useState<string | undefined>();
  const [pendiente, empezar] = useTransition();

  const gravedadNueva = gravedadDesde([estado, ...otras.map((o) => o.estado)]);
  const cerrar = () => { setAbierto(false); setProblema(null); setErrorDias(undefined); setEstado(persona.estado); setDias(persona.diasHastaFallecimiento?.toString() ?? ""); };

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    setProblema(null);
    // Prevención (RN07): el mensaje es el mismo que daría la API; así no aparece el globo genérico del navegador.
    if (estado === "FALLECIDO" && (!/^\d+$/.test(dias.trim()) || Number(dias) > MAX_DIAS)) {
      setErrorDias(`Una persona fallecida debe indicar los días hasta el fallecimiento, entre 0 y ${MAX_DIAS}. Si murió después de ${MAX_DIAS} días no se cuenta como fallecida.`);
      return;
    }
    setErrorDias(undefined);
    empezar(async () => {
      const r = await actualizarEstadoPersona(radicado, persona.id, estado, estado === "FALLECIDO" && dias !== "" ? Number(dias) : null);
      if (!r.ok) { setProblema(r.problema); return; }
      toast.exito(r.datos.gravedad === "CON MUERTOS" && gravedadNueva === "CON MUERTOS" ? "Estado actualizado. La gravedad del siniestro es «con muertos»." : "Estado actualizado");
      setAbierto(false);
      router.refresh();
    });
  }

  return (
    <>
      <Boton tamano="sm" variante="secundario" icono={<Pencil aria-hidden className="size-3.5" />} onClick={() => setAbierto(true)}>Actualizar estado</Boton>
      <Dialogo abierto={abierto} onCerrar={cerrar} titulo="Actualizar estado" descripcion={`${etiquetaPersona}. El seguimiento de un herido dura 30 días.`}
        pie={<><Boton variante="fantasma" onClick={cerrar}>Cancelar</Boton><Boton type="submit" form={`f-estado-${persona.id}`} variante="primario" cargando={pendiente}>Actualizar estado</Boton></>}>
        <form id={`f-estado-${persona.id}`} onSubmit={guardar} noValidate className="flex flex-col gap-4 pt-1">
          {problema && !problema.errores.length && <Alerta titulo={problema.titulo}>{problema.detalle}</Alerta>}
          <Campo etiqueta="Estado de la persona" error={errorDe(problema, "estado")}>
            {(a) => <Seleccion {...a} value={estado} opciones={ESTADOS_PERSONA} onChange={(e) => { setEstado(e.target.value); setProblema(null); }} />}
          </Campo>
          {estado === "FALLECIDO" && (
            <Campo etiqueta="Días hasta el fallecimiento" ayuda={`Un número entero de 0 a ${MAX_DIAS}. Si murió después de ${MAX_DIAS} días no se cuenta como fallecido.`} error={errorDias ?? errorDe(problema, "diasHastaFallecimiento")}>
              {(a) => <Entrada {...a} type="number" inputMode="numeric" min={0} max={MAX_DIAS} step={1} value={dias} onChange={(e) => { setDias(e.target.value); setErrorDias(undefined); }} error={!!a["aria-invalid"]} autoFocus />}
            </Campo>
          )}
          <div className="flex items-center justify-between gap-3 rounded-control bg-superficie-2 px-3 py-2.5 text-sm text-tinta-2">
            <span>Gravedad del siniestro con este cambio</span>
            <MedidorGravedad gravedad={gravedadNueva} />
          </div>
        </form>
      </Dialogo>
    </>
  );
}

export function QuitarHipotesis({ radicado, codigo, nombre }: { radicado: string; codigo: string; nombre: string }) {
  const router = useRouter();
  const toast = useToast();
  const [pendiente, empezar] = useTransition();
  return (
    <button type="button" disabled={pendiente} aria-label={`Quitar la hipótesis ${codigo}, ${nombre}`} title="Quitar hipótesis"
      onClick={() => empezar(async () => {
        const r = await quitarHipotesis(radicado, codigo);
        if (!r.ok) { toast.error(r.problema.detalle); return; }
        toast.exito("Hipótesis quitada");
        router.refresh();
      })}
      className="-mr-1 grid size-6 place-items-center rounded-full text-tinta-3 hover:bg-peligro-suave hover:text-peligro disabled:opacity-50">
      <X aria-hidden className="size-3.5" />
    </button>
  );
}

export function EliminarSiniestro({ radicado }: { radicado: string }) {
  const router = useRouter();
  const toast = useToast();
  const [abierto, setAbierto] = useState(false);
  const [problema, setProblema] = useState<Problema | null>(null);
  const [pendiente, empezar] = useTransition();
  return (
    <>
      <Boton variante="secundario" tamano="sm" icono={<Trash2 aria-hidden className="size-4" />} onClick={() => setAbierto(true)}>Eliminar siniestro</Boton>
      <Dialogo abierto={abierto} onCerrar={() => { setAbierto(false); setProblema(null); }} titulo="Eliminar siniestro" ancho="sm"
        descripcion={`Se intentará eliminar el siniestro ${radicado}.`}
        pie={<><Boton variante="fantasma" onClick={() => { setAbierto(false); setProblema(null); }}>Cancelar</Boton>
          <Boton variante="peligro" cargando={pendiente} onClick={() => empezar(async () => {
            const r = await eliminarSiniestro(radicado);
            if (!r.ok) { setProblema(r.problema); return; }
            toast.exito("Siniestro eliminado");
            router.replace("/siniestros");
          })}>Eliminar</Boton></>}>
        <p className="text-[15px] text-tinta-2">Un registro con vehículos, personas o hipótesis asociados queda protegido: la base de datos impide borrarlo para no dejar datos huérfanos.</p>
        {problema && <Alerta className="mt-4" titulo={problema.titulo}>{problema.detalle}</Alerta>}
      </Dialogo>
    </>
  );
}
