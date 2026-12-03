"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Alerta, Vacio } from "@/components/ui/bloques";
import { Boton } from "@/components/ui/boton";
import { Campo, Entrada, Seleccion } from "@/components/ui/campos";
import { Dialogo } from "@/components/ui/dialogo";
import { Plus, Search, Trash2 } from "@/components/ui/iconos";
import { useToast } from "@/components/ui/toast";
import { VELOCIDAD_MAX_UI, VELOCIDAD_MIN_UI } from "./constantes";
import { TIPOS_VIA, esTextoProhibido } from "@/lib/reglas";
import type { Problema } from "@/lib/tipos";
import { crearCatalogo, eliminarCatalogo } from "./acciones";

export interface FilaCatalogo { id: number; nombre: string; celdas: string[] }
type Editable = "barrios" | "vias" | null;

const errorDe = (p: Problema | null, campo: string) => p?.errores.find((e) => e.campo === campo)?.mensaje;
const singular = { barrios: "barrio", vias: "vía" } as const;

export function TablaCatalogo({ editable, columnas, filas }: { editable: Editable; columnas: string[]; filas: FilaCatalogo[] }) {
  const router = useRouter();
  const toast = useToast();
  const [consulta, setConsulta] = useState("");
  const [nuevo, setNuevo] = useState(false);
  const [aBorrar, setABorrar] = useState<FilaCatalogo | null>(null);
  const [problema, setProblema] = useState<Problema | null>(null);
  const [nombre, setNombre] = useState("");
  const [tipoVia, setTipoVia] = useState("");
  const [limite, setLimite] = useState("");
  const [local, setLocal] = useState<Record<string, string>>({});
  const [pendiente, empezar] = useTransition();

  const visibles = useMemo(() => {
    const q = consulta.trim().toLowerCase();
    return q ? filas.filter((f) => f.nombre.toLowerCase().includes(q) || f.celdas.some((c) => c.toLowerCase().includes(q))) : filas;
  }, [consulta, filas]);

  const cerrar = () => { setNuevo(false); setABorrar(null); setProblema(null); setLocal({}); setNombre(""); setTipoVia(""); setLimite(""); };

  function crear(e: React.FormEvent) {
    e.preventDefault();
    const v: Record<string, string> = {};
    if (!nombre.trim()) v.nombre = `Escriba el nombre del ${singular[editable!]}.`;
    else if (esTextoProhibido(nombre)) v.nombre = "Si el dato no se conoce, deje el campo vacío. No escriba «DESCONOCIDO» ni «SIN INFORMACIÓN».";
    if (editable === "vias" && limite !== "" && (Number(limite) < VELOCIDAD_MIN_UI || Number(limite) > VELOCIDAD_MAX_UI)) v.limiteVelocidadKmh = `El límite de velocidad debe estar entre ${VELOCIDAD_MIN_UI} y ${VELOCIDAD_MAX_UI} km/h.`;
    setLocal(v);
    if (Object.keys(v).length) return;
    setProblema(null);
    empezar(async () => {
      const cuerpo = editable === "barrios" ? { nombre: nombre.trim() } : { nombre: nombre.trim(), tipoVia: tipoVia || undefined, limiteVelocidadKmh: limite === "" ? undefined : Number(limite) };
      const r = await crearCatalogo(editable!, cuerpo);
      if (!r.ok) { setProblema(r.problema); return; }
      toast.exito(`${editable === "barrios" ? "Barrio" : "Vía"} creado${editable === "barrios" ? "" : "a"}`);
      cerrar(); router.refresh();
    });
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-linea px-4 py-3 md:px-5">
        <label className="relative w-full sm:w-72">
          <span className="sr-only">Buscar en el catálogo</span>
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-tinta-3" />
          <Entrada value={consulta} onChange={(e) => setConsulta(e.target.value)} placeholder="Buscar" className="pl-9" autoComplete="off" />
        </label>
        {editable
          ? <Boton variante="primario" icono={<Plus aria-hidden className="size-[18px]" />} onClick={() => setNuevo(true)}>Agregar {singular[editable]}</Boton>
          : <p className="text-sm text-tinta-3">Catálogo oficial: solo lectura.</p>}
      </div>

      {visibles.length === 0 ? <Vacio titulo="Sin resultados">Ninguna fila coincide con «{consulta}».</Vacio> : (
        <div className="max-h-[32rem] overflow-auto">
          <table className="w-full text-[15px]">
            <thead className="sticky top-0 bg-superficie"><tr className="border-b border-linea text-left text-sm text-tinta-3">
              <th className="px-5 py-2.5 font-medium">Nombre</th>
              {columnas.map((c) => <th key={c} className="px-3 py-2.5 font-medium">{c}</th>)}
              {editable && <th className="px-5 py-2.5"><span className="sr-only">Acciones</span></th>}
            </tr></thead>
            <tbody>{visibles.map((f) => (
              <tr key={f.id} className="border-b border-linea last:border-0 hover:bg-superficie-2">
                <td className="px-5 py-2.5 font-medium">{f.nombre}</td>
                {f.celdas.map((c, i) => <td key={i} className="px-3 py-2.5 text-tinta-2">{c || <span className="text-tinta-3">Sin dato</span>}</td>)}
                {editable && <td className="px-5 py-1.5 text-right"><Boton variante="fantasma" tamano="sm" icono={<Trash2 aria-hidden className="size-4" />} onClick={() => setABorrar(f)} aria-label={`Eliminar ${f.nombre}`}>Eliminar</Boton></td>}
              </tr>))}</tbody>
          </table>
        </div>
      )}

      <Dialogo abierto={nuevo} onCerrar={cerrar} titulo={`Agregar ${editable ? singular[editable] : ""}`} ancho="sm"
        pie={<><Boton variante="fantasma" onClick={cerrar}>Cancelar</Boton><Boton type="submit" form="f-catalogo" variante="primario" cargando={pendiente}>Agregar {editable ? singular[editable] : ""}</Boton></>}>
        <form id="f-catalogo" onSubmit={crear} noValidate className="flex flex-col gap-4 pt-1">
          {problema && !problema.errores.length && <Alerta titulo={problema.titulo}>{problema.detalle}</Alerta>}
          <Campo etiqueta="Nombre" error={local.nombre ?? errorDe(problema, "nombre")}>
            {(a) => <Entrada {...a} value={nombre} maxLength={editable === "barrios" ? 60 : 80} autoComplete="off" error={!!a["aria-invalid"]} onChange={(e) => setNombre(e.target.value)} autoFocus />}
          </Campo>
          {editable === "vias" && (
            <>
              <Campo etiqueta="Tipo de vía" opcional>{(a) => <Seleccion {...a} value={tipoVia} vacio="Sin dato" opciones={TIPOS_VIA} onChange={(e) => setTipoVia(e.target.value)} />}</Campo>
              <Campo etiqueta="Límite de velocidad (km/h)" opcional ayuda={`De ${VELOCIDAD_MIN_UI} a ${VELOCIDAD_MAX_UI}.`} error={local.limiteVelocidadKmh ?? errorDe(problema, "limiteVelocidadKmh")}>
                {(a) => <Entrada {...a} inputMode="numeric" value={limite} error={!!a["aria-invalid"]} onChange={(e) => setLimite(e.target.value)} />}
              </Campo>
            </>
          )}
        </form>
      </Dialogo>

      <Dialogo abierto={!!aBorrar} onCerrar={cerrar} titulo={`Eliminar ${editable ? singular[editable] : ""}`} ancho="sm" descripcion={aBorrar ? `«${aBorrar.nombre}»` : undefined}
        pie={<><Boton variante="fantasma" onClick={cerrar}>Cancelar</Boton>
          <Boton variante="peligro" cargando={pendiente} onClick={() => empezar(async () => {
            const r = await eliminarCatalogo(editable!, aBorrar!.id);
            if (!r.ok) { setProblema(r.problema); return; }
            toast.exito(`${editable === "barrios" ? "Barrio" : "Vía"} eliminad${editable === "barrios" ? "o" : "a"}`); cerrar(); router.refresh();
          })}>Eliminar</Boton></>}>
        <p className="text-[15px] text-tinta-2">Solo se pueden eliminar los registros que ningún siniestro ni intervención usa. Si tiene datos asociados, la base de datos lo impide para no dejarlos huérfanos.</p>
        {problema && <Alerta className="mt-4" titulo={problema.titulo}>{problema.detalle}</Alerta>}
      </Dialogo>
    </>
  );
}
