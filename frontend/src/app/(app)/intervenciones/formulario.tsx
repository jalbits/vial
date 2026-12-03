"use client";
import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Alerta } from "@/components/ui/bloques";
import { Boton } from "@/components/ui/boton";
import { AreaTexto, Campo, Entrada, Seleccion } from "@/components/ui/campos";
import { Dialogo } from "@/components/ui/dialogo";
import { Pencil, Plus, Trash2 } from "@/components/ui/iconos";
import { useToast } from "@/components/ui/toast";
import { hoyBogota } from "@/lib/formato";
import { TIPOS_INTERVENCION } from "@/lib/reglas";
import type { Barrio, Intervencion, Problema, Via } from "@/lib/tipos";
import { actualizarIntervencion, crearIntervencion, eliminarIntervencion } from "./acciones";

type Lugar = "via" | "barrio";
const errorDe = (p: Problema | null, ...campos: string[]) => p?.errores.find((e) => campos.includes(e.campo))?.mensaje;

export function FormularioIntervencion({ vias, barrios, existente }: { vias: Via[]; barrios: Barrio[]; existente?: Intervencion }) {
  const router = useRouter();
  const toast = useToast();
  const edita = !!existente;
  const [abierto, setAbierto] = useState(false);
  const [lugar, setLugar] = useState<Lugar>(existente?.barrio ? "barrio" : "via");
  const [idLugar, setIdLugar] = useState(String(existente?.via?.id ?? existente?.barrio?.id ?? ""));
  const [tipo, setTipo] = useState(existente?.tipo ?? "");
  const [descripcion, setDescripcion] = useState(existente?.descripcion ?? "");
  const [inicio, setInicio] = useState(existente?.fechaInicio ?? hoyBogota());
  const [fin, setFin] = useState(existente?.fechaFin ?? "");
  const [costo, setCosto] = useState(existente?.costo?.toString() ?? "");
  const [problema, setProblema] = useState<Problema | null>(null);
  const [local, setLocal] = useState<Record<string, string>>({});
  const [pendiente, empezar] = useTransition();

  const cerrar = () => { setAbierto(false); setProblema(null); setLocal({}); };

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    // Prevención: lo que la interfaz ya puede detectar no necesita viajar al servidor.
    const v: Record<string, string> = {};
    if (!edita && !idLugar) v.lugar = lugar === "via" ? "Elija la vía donde se interviene." : "Elija el barrio donde se interviene.";
    if (!tipo) v.tipo = "Elija el tipo de intervención.";
    if (!descripcion.trim()) v.descripcion = "Describa brevemente la intervención.";
    if (!inicio) v.inicio = "Indique la fecha de inicio.";
    if (fin && inicio && fin < inicio) v.fin = "La fecha de fin no puede ser anterior a la de inicio.";
    if (costo !== "" && Number(costo) < 0) v.costo = "El costo no puede ser negativo.";
    setLocal(v);
    if (Object.keys(v).length) return;
    setProblema(null);

    const base = { tipo, descripcion: descripcion.trim(), fechaInicio: inicio, fechaFin: fin || (edita ? null : undefined), costo: costo === "" ? (edita ? null : undefined) : Number(costo) };
    empezar(async () => {
      const r = edita
        ? await actualizarIntervencion(existente.id, base)
        : await crearIntervencion({ ...base, ...(lugar === "via" ? { idVia: Number(idLugar) } : { idBarrio: Number(idLugar) }) });
      if (!r.ok) { setProblema(r.problema); return; }
      toast.exito(edita ? "Cambios guardados" : "Intervención registrada");
      cerrar();
      router.refresh();
    });
  }

  const e = (clave: string, ...api: string[]) => local[clave] ?? errorDe(problema, ...api);
  const formId = `f-interv-${existente?.id ?? "nueva"}`;
  return (
    <>
      {edita
        ? <Boton variante="fantasma" tamano="sm" icono={<Pencil aria-hidden className="size-4" />} onClick={() => setAbierto(true)} aria-label={`Editar la intervención ${existente.id}`}>Editar</Boton>
        : <Boton variante="primario" icono={<Plus aria-hidden className="size-[18px]" />} onClick={() => setAbierto(true)}>Registrar intervención</Boton>}
      <Dialogo abierto={abierto} onCerrar={cerrar} titulo={edita ? "Editar intervención" : "Registrar intervención"} ancho="md"
        descripcion={edita ? "El lugar no se cambia: para otro lugar, registre otra intervención." : "Una intervención se hace sobre una vía o sobre un barrio, no sobre ambos."}
        pie={<><Boton variante="fantasma" onClick={cerrar}>Cancelar</Boton><Boton type="submit" form={formId} variante="primario" cargando={pendiente}>{edita ? "Guardar cambios" : "Registrar intervención"}</Boton></>}>
        <form id={formId} onSubmit={enviar} noValidate className="flex flex-col gap-4 pt-1">
          {problema && !problema.errores.length && <Alerta titulo={problema.titulo}>{problema.detalle}</Alerta>}

          {edita ? (
            <p className="rounded-control bg-superficie-2 px-3 py-2 text-[15px]"><span className="text-tinta-3">{existente.via ? "Vía" : "Barrio"}: </span>{existente.via?.nombre ?? existente.barrio?.nombre}</p>
          ) : (
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">Dónde se interviene</legend>
              <div role="radiogroup" className="mb-3 inline-flex rounded-control border border-linea-fuerte p-0.5">
                {(["via", "barrio"] as const).map((l) => (
                  <button key={l} type="button" role="radio" aria-checked={lugar === l} onClick={() => { setLugar(l); setIdLugar(""); setLocal((x) => ({ ...x, lugar: "" })); }}
                    className={clsx("rounded-[8px] px-4 py-1.5 text-[15px]", lugar === l ? "bg-rol font-semibold text-rol-tinta" : "text-tinta-2 hover:text-tinta")}>{l === "via" ? "En una vía" : "En un barrio"}</button>
                ))}
              </div>
              <Campo etiqueta={lugar === "via" ? "Vía" : "Barrio"} error={e("lugar", "lugar", "idVia", "idBarrio")}>
                {(a) => <Seleccion {...a} vacio={lugar === "via" ? "Elija la vía" : "Elija el barrio"} value={idLugar} error={!!a["aria-invalid"]} onChange={(ev) => setIdLugar(ev.target.value)}
                  opciones={(lugar === "via" ? vias : barrios).map((x) => ({ valor: "id" in x ? x.id : 0, texto: x.nombre }))} />}
              </Campo>
            </fieldset>
          )}

          <Campo etiqueta="Tipo de intervención" error={e("tipo", "tipo")}>
            {(a) => <Seleccion {...a} vacio="Elija el tipo" value={tipo} error={!!a["aria-invalid"]} opciones={TIPOS_INTERVENCION} onChange={(ev) => setTipo(ev.target.value)} />}
          </Campo>
          <Campo etiqueta="Descripción" error={e("descripcion", "descripcion")} ayuda={`${descripcion.length} de 200 caracteres`}>
            {(a) => <AreaTexto {...a} value={descripcion} maxLength={200} rows={3} error={!!a["aria-invalid"]} onChange={(ev) => setDescripcion(ev.target.value)} />}
          </Campo>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Campo etiqueta="Fecha de inicio" error={e("inicio", "fechaInicio")}>
              {(a) => <Entrada {...a} type="date" value={inicio} error={!!a["aria-invalid"]} onChange={(ev) => setInicio(ev.target.value)} />}
            </Campo>
            <Campo etiqueta="Fecha de fin" opcional error={e("fin", "fechaFin")} ayuda="Déjela vacía si sigue en curso.">
              {(a) => <Entrada {...a} type="date" value={fin} min={inicio || undefined} error={!!a["aria-invalid"]} onChange={(ev) => setFin(ev.target.value)} />}
            </Campo>
          </div>
          <Campo etiqueta="Costo en pesos" opcional error={e("costo", "costo")}>
            {(a) => <Entrada {...a} type="number" inputMode="numeric" min={0} step={1000} value={costo} placeholder="15000000" error={!!a["aria-invalid"]} onChange={(ev) => setCosto(ev.target.value)} />}
          </Campo>
        </form>
      </Dialogo>
    </>
  );
}

export function EliminarIntervencion({ id, descripcion }: { id: number; descripcion: string }) {
  const router = useRouter();
  const toast = useToast();
  const [abierto, setAbierto] = useState(false);
  const [problema, setProblema] = useState<Problema | null>(null);
  const [pendiente, empezar] = useTransition();
  const cerrar = () => { setAbierto(false); setProblema(null); };
  return (
    <>
      <Boton variante="fantasma" tamano="sm" icono={<Trash2 aria-hidden className="size-4" />} onClick={() => setAbierto(true)} aria-label={`Eliminar la intervención ${id}`}>Eliminar</Boton>
      <Dialogo abierto={abierto} onCerrar={cerrar} titulo="Eliminar intervención" ancho="sm" descripcion={`«${descripcion}»`}
        pie={<><Boton variante="fantasma" onClick={cerrar}>Cancelar</Boton>
          <Boton variante="peligro" cargando={pendiente} onClick={() => empezar(async () => {
            const r = await eliminarIntervencion(id);
            if (!r.ok) { setProblema(r.problema); return; }
            toast.exito("Intervención eliminada"); cerrar(); router.refresh();
          })}>Eliminar</Boton></>}>
        <p className="text-[15px] text-tinta-2">Se borra del historial y deja de contar en la comparación de siniestros antes y después. No se puede deshacer.</p>
        {problema && <Alerta className="mt-4" titulo={problema.titulo}>{problema.detalle}</Alerta>}
      </Dialogo>
    </>
  );
}
