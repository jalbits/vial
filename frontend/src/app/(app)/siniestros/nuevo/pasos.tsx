"use client";
import { useMemo, useState } from "react";
import clsx from "clsx";
import { Boton } from "@/components/ui/boton";
import { Alerta } from "@/components/ui/bloques";
import { Campo, Entrada, Seleccion } from "@/components/ui/campos";
import { Check, Minus, Plus, Search, Trash2, X } from "@/components/ui/iconos";
import { EDAD_MAX, MAX_DIAS, CLASES_SINIESTRO, CLASES_VEHICULO, DISENOS, ESTADOS_PERSONA, ROLES_PERSONA, SERVICIOS, SEXOS } from "@/lib/reglas";
import { etiqueta, hoyBogota } from "@/lib/formato";
import type { Agente, Barrio, Factor, Via } from "@/lib/tipos";
import { nombreVehiculo, type Borrador, type Errores } from "./estado";

export interface PropsPaso { b: Borrador; cambiar: (parche: Partial<Borrador>) => void; errores: Errores }
export interface Catalogos { barrios: Barrio[]; vias: Via[]; agentes: Agente[]; factores: Factor[] }

const grupo = "grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2";

export function PasoLugar({ b, cambiar, errores, catalogos }: PropsPaso & { catalogos: Catalogos }) {
  return (
    <div className="flex flex-col gap-6">
      <div className={grupo}>
        <Campo etiqueta="Radicado" error={errores.radicado} ayuda="El número preimpreso del formulario IPAT.">
          {(a) => <Entrada {...a} value={b.radicado} maxLength={30} autoComplete="off" placeholder="IPAT-2026-00001" error={!!errores.radicado} onChange={(e) => cambiar({ radicado: e.target.value })} />}
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo etiqueta="Fecha" error={errores.fecha}>
            {(a) => <Entrada {...a} type="date" value={b.fecha} max={hoyBogota()} error={!!errores.fecha} onChange={(e) => cambiar({ fecha: e.target.value })} />}
          </Campo>
          <Campo etiqueta="Hora" opcional>
            {(a) => <Entrada {...a} type="time" value={b.hora} onChange={(e) => cambiar({ hora: e.target.value })} />}
          </Campo>
        </div>
      </div>

      <div className={grupo}>
        <Campo etiqueta="Vía" error={errores.idVia}>
          {(a) => <Seleccion {...a} vacio="Elija la vía" value={b.idVia} error={!!errores.idVia} opciones={catalogos.vias.map((v) => ({ valor: v.id, texto: v.nombre }))} onChange={(e) => cambiar({ idVia: e.target.value })} />}
        </Campo>
        <Campo etiqueta="Barrio" error={errores.idBarrio}>
          {(a) => <Seleccion {...a} vacio="Elija el barrio" value={b.idBarrio} error={!!errores.idBarrio} opciones={catalogos.barrios.map((x) => ({ valor: x.id, texto: x.nombre }))} onChange={(e) => cambiar({ idBarrio: e.target.value })} />}
        </Campo>
        <Campo etiqueta="Agente que atendió" error={errores.idAgente}>
          {(a) => <Seleccion {...a} vacio="Elija el agente" value={b.idAgente} error={!!errores.idAgente} opciones={catalogos.agentes.map((x) => ({ valor: x.id, texto: `${x.codigo}, ${etiqueta(x.entidad).toLowerCase()}` }))} onChange={(e) => cambiar({ idAgente: e.target.value })} />}
        </Campo>
        <Campo etiqueta="Dirección" opcional error={errores.direccion} ayuda="Si no se conoce, déjela vacía.">
          {(a) => <Entrada {...a} value={b.direccion} maxLength={150} autoComplete="off" error={!!errores.direccion} onChange={(e) => cambiar({ direccion: e.target.value })} />}
        </Campo>
      </div>

      <div className={grupo}>
        <Campo etiqueta="Clase de siniestro" opcional>
          {(a) => <Seleccion {...a} vacio="Sin dato" value={b.clase} opciones={CLASES_SINIESTRO} onChange={(e) => cambiar({ clase: e.target.value })} />}
        </Campo>
        <Campo etiqueta="Diseño del lugar" opcional>
          {(a) => <Seleccion {...a} vacio="Sin dato" value={b.diseno} opciones={DISENOS} onChange={(e) => cambiar({ diseno: e.target.value })} />}
        </Campo>
      </div>

      <fieldset className={grupo}>
        <legend className="mb-2 text-sm font-medium">Coordenadas <span className="font-normal text-tinta-3">(opcionales; si anota una, anote las dos)</span></legend>
        <Campo etiqueta="Latitud" opcional error={errores.latitud}>
          {(a) => <Entrada {...a} inputMode="decimal" value={b.latitud} placeholder="6.0902" error={!!errores.latitud} onChange={(e) => cambiar({ latitud: e.target.value })} />}
        </Campo>
        <Campo etiqueta="Longitud" opcional error={errores.longitud}>
          {(a) => <Entrada {...a} inputMode="decimal" value={b.longitud} placeholder="-75.6330" error={!!errores.longitud} onChange={(e) => cambiar({ longitud: e.target.value })} />}
        </Campo>
      </fieldset>
    </div>
  );
}

export function PasoVehiculos({ b, cambiar, errores }: PropsPaso) {
  const actualizar = (i: number, parche: Partial<Borrador["vehiculos"][number]>) =>
    cambiar({ vehiculos: b.vehiculos.map((v, j) => (j === i ? { ...v, ...parche } : v)) });
  const agregar = () => cambiar({ vehiculos: [...b.vehiculos, { ref: `v${b.siguienteVehiculo}`, claseVehiculo: "", placa: "", servicio: "", seDioALaFuga: false }], siguienteVehiculo: b.siguienteVehiculo + 1 });
  const quitar = (i: number) => {
    const ref = b.vehiculos[i]!.ref;
    cambiar({ vehiculos: b.vehiculos.filter((_, j) => j !== i), personas: b.personas.map((p) => (p.vehiculoRef === ref ? { ...p, vehiculoRef: "" } : p)) });
  };
  return (
    <div className="flex flex-col gap-4">
      {b.vehiculos.length === 0 && (
        <p className="rounded-control border border-dashed border-linea-fuerte px-4 py-5 text-center text-tinta-2">
          Ningún vehículo agregado. Si el siniestro solo involucra peatones, puede continuar sin vehículos.
        </p>
      )}
      {b.vehiculos.map((v, i) => (
        <fieldset key={v.ref} className="rounded-panel border border-linea bg-superficie-2 p-4">
          <div className="mb-3 flex items-center justify-between">
            <legend className="font-display text-xl font-semibold">Vehículo {i + 1}</legend>
            <Boton variante="fantasma" tamano="sm" icono={<Trash2 aria-hidden className="size-4" />} onClick={() => quitar(i)} aria-label={`Quitar el vehículo ${i + 1}`}>Quitar</Boton>
          </div>
          <div className={grupo}>
            <Campo etiqueta="Clase de vehículo" error={errores[`vehiculos.${i}.claseVehiculo`]}>
              {(a) => <Seleccion {...a} vacio="Elija la clase" value={v.claseVehiculo} error={!!a["aria-invalid"]} opciones={CLASES_VEHICULO} onChange={(e) => actualizar(i, { claseVehiculo: e.target.value })} />}
            </Campo>
            <Campo etiqueta="Placa" opcional error={errores[`vehiculos.${i}.placa`]} ayuda="Si no se conoce, déjela vacía.">
              {(a) => <Entrada {...a} value={v.placa} maxLength={10} autoComplete="off" className="uppercase" error={!!a["aria-invalid"]} onChange={(e) => actualizar(i, { placa: e.target.value })} />}
            </Campo>
            <Campo etiqueta="Servicio" opcional>
              {(a) => <Seleccion {...a} vacio="Sin dato" value={v.servicio} opciones={SERVICIOS} onChange={(e) => actualizar(i, { servicio: e.target.value })} />}
            </Campo>
            <label className="flex items-center gap-2.5 self-end pb-2.5 text-[15px]">
              <input type="checkbox" checked={v.seDioALaFuga} onChange={(e) => actualizar(i, { seDioALaFuga: e.target.checked })} className="size-4 accent-[var(--rol)]" />
              Se dio a la fuga
            </label>
          </div>
        </fieldset>
      ))}
      <div><Boton icono={<Plus aria-hidden className="size-4" />} onClick={agregar}>Agregar vehículo</Boton></div>
    </div>
  );
}

export function PasoPersonas({ b, cambiar, errores }: PropsPaso) {
  const actualizar = (i: number, parche: Partial<Borrador["personas"][number]>) =>
    cambiar({ personas: b.personas.map((p, j) => (j === i ? { ...p, ...parche } : p)) });
  const agregar = () => cambiar({ personas: [...b.personas, { clave: `p${b.siguientePersona}`, vehiculoRef: "", rol: "", edad: "", sexo: "", usabaProteccion: "", estado: "ILESO", dias: "" }], siguientePersona: b.siguientePersona + 1 });
  // Prevención de RN09: no se ofrece "Conductor" si el vehículo elegido ya tiene otro conductor.
  const yaTieneConductor = (ref: string, exceptoI: number) => !!ref && b.personas.some((p, j) => j !== exceptoI && p.rol === "CONDUCTOR" && p.vehiculoRef === ref);
  const vehiculos = b.vehiculos.map((v) => ({ valor: v.ref, texto: nombreVehiculo(b, v.ref) + (v.claseVehiculo ? `, ${etiqueta(v.claseVehiculo).toLowerCase()}` : "") }));

  return (
    <div className="flex flex-col gap-4">
      {errores.personas && <Alerta titulo="Revise las personas">{errores.personas}</Alerta>}
      {b.personas.length === 0 && (
        <p className="rounded-control border border-dashed border-linea-fuerte px-4 py-5 text-center text-tinta-2">Ninguna persona agregada. Registre conductores, acompañantes, pasajeros y peatones involucrados.</p>
      )}
      {b.personas.map((p, i) => {
        const k = (c: string) => `personas.${i}.${c}`;
        const esPeaton = p.rol === "PEATON";
        return (
          <fieldset key={p.clave} className="rounded-panel border border-linea bg-superficie-2 p-4">
            <div className="mb-3 flex items-center justify-between">
              <legend className="font-display text-xl font-semibold">Persona {i + 1}</legend>
              <Boton variante="fantasma" tamano="sm" icono={<Trash2 aria-hidden className="size-4" />} onClick={() => cambiar({ personas: b.personas.filter((_, j) => j !== i) })} aria-label={`Quitar la persona ${i + 1}`}>Quitar</Boton>
            </div>
            <div className={clsx(grupo, "lg:grid-cols-3")}>
              <Campo etiqueta="Rol" error={errores[k("rol")]}>
                {(a) => (
                  <Seleccion {...a} vacio="Elija el rol" value={p.rol} error={!!a["aria-invalid"]}
                    opciones={ROLES_PERSONA.map((r) => ({ valor: r, texto: etiqueta(r), deshabilitada: r === "CONDUCTOR" && yaTieneConductor(p.vehiculoRef, i) }))}
                    onChange={(e) => actualizar(i, { rol: e.target.value, ...(e.target.value === "PEATON" ? { vehiculoRef: "" } : {}) })} />
                )}
              </Campo>
              {esPeaton ? (
                <p className="self-end pb-2.5 text-[15px] text-tinta-3">Un peatón no ocupa vehículo.</p>
              ) : (
                <Campo etiqueta="Va en" error={errores[k("vehiculoRef")]}
                  ayuda={b.vehiculos.length === 0 ? "Primero agregue el vehículo en el paso anterior." : undefined}>
                  {(a) => <Seleccion {...a} vacio="Elija el vehículo" value={p.vehiculoRef} error={!!a["aria-invalid"]} disabled={!p.rol || b.vehiculos.length === 0} opciones={vehiculos}
                    onChange={(e) => actualizar(i, { vehiculoRef: e.target.value, ...(p.rol === "CONDUCTOR" && yaTieneConductor(e.target.value, i) ? { rol: "" } : {}) })} />}
                </Campo>
              )}
              <Campo etiqueta="Estado" error={errores[k("estado")]}>
                {(a) => <Seleccion {...a} value={p.estado} error={!!a["aria-invalid"]} opciones={ESTADOS_PERSONA} onChange={(e) => actualizar(i, { estado: e.target.value, ...(e.target.value !== "FALLECIDO" ? { dias: "" } : {}) })} />}
              </Campo>
              <Campo etiqueta="Edad" opcional error={errores[k("edad")]} ayuda={`De 0 a ${EDAD_MAX} años.`}>
                {(a) => <Entrada {...a} inputMode="numeric" value={p.edad} error={!!a["aria-invalid"]} onChange={(e) => actualizar(i, { edad: e.target.value })} />}
              </Campo>
              <Campo etiqueta="Sexo" opcional>
                {(a) => <Seleccion {...a} vacio="Sin dato" value={p.sexo} opciones={SEXOS} onChange={(e) => actualizar(i, { sexo: e.target.value })} />}
              </Campo>
              <Campo etiqueta="Usaba protección" opcional>
                {(a) => <Seleccion {...a} vacio="Sin dato" value={p.usabaProteccion} opciones={[{ valor: "si", texto: "Sí" }, { valor: "no", texto: "No" }]} onChange={(e) => actualizar(i, { usabaProteccion: e.target.value as "" | "si" | "no" })} />}
              </Campo>
              {p.estado === "FALLECIDO" && (
                <Campo etiqueta="Días hasta el fallecimiento" error={errores[k("dias")]} ayuda={`De 0 a ${MAX_DIAS}.`} className="sm:col-span-2 lg:col-span-2">
                  {(a) => <Entrada {...a} inputMode="numeric" value={p.dias} error={!!a["aria-invalid"]} onChange={(e) => actualizar(i, { dias: e.target.value })} />}
                </Campo>
              )}
            </div>
          </fieldset>
        );
      })}
      <div><Boton icono={<Plus aria-hidden className="size-4" />} onClick={agregar}>Agregar persona</Boton></div>
    </div>
  );
}

const sinTilde = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Selector con búsqueda sobre las 109 hipótesis oficiales del IPAT, agrupadas por categoría. */
export function PasoHipotesis({ b, cambiar, errores, catalogos }: PropsPaso & { catalogos: Catalogos }) {
  const [consulta, setConsulta] = useState("");
  const elegidas = useMemo(() => new Set(b.hipotesis), [b.hipotesis]);
  const resultados = useMemo(() => {
    const q = sinTilde(consulta.trim());
    const lista = q ? catalogos.factores.filter((f) => f.codigoIpat.startsWith(q) || sinTilde(f.nombre).includes(q) || sinTilde(f.categoria).includes(q)) : catalogos.factores;
    const grupos = new Map<string, Factor[]>();
    for (const f of lista) grupos.set(f.categoria, [...(grupos.get(f.categoria) ?? []), f]);
    return [...grupos];
  }, [consulta, catalogos.factores]);
  const alternar = (codigo: string) => cambiar({ hipotesis: elegidas.has(codigo) ? b.hipotesis.filter((c) => c !== codigo) : [...b.hipotesis, codigo] });
  const nombre = (c: string) => catalogos.factores.find((f) => f.codigoIpat === c)?.nombre ?? "";

  return (
    <div className="flex flex-col gap-4">
      <div aria-live="polite">
        <p className="mb-2 text-sm font-medium">Hipótesis elegidas <span className="font-normal text-tinta-3">({b.hipotesis.length})</span></p>
        {b.hipotesis.length === 0 ? (
          <p className={clsx("rounded-control border border-dashed px-4 py-3 text-[15px]", errores.hipotesis ? "border-peligro text-peligro" : "border-linea-fuerte text-tinta-2")} role={errores.hipotesis ? "alert" : undefined}>
            {errores.hipotesis ?? "Elija al menos una hipótesis de la lista. Todo siniestro IPAT debe tener una."}
          </p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {b.hipotesis.map((c) => (
              <li key={c} className="flex items-center gap-2 rounded-control border border-rol bg-rol-suave py-1 pr-1 pl-3 text-[15px]">
                <span className="font-display font-semibold">{c}</span><span>{nombre(c)}</span>
                <button type="button" onClick={() => alternar(c)} aria-label={`Quitar la hipótesis ${c}`} className="grid size-6 place-items-center rounded-full hover:bg-superficie"><X aria-hidden className="size-3.5" /></button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <label className="relative block">
        <span className="sr-only">Buscar hipótesis por código o nombre</span>
        <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-tinta-3" />
        <Entrada value={consulta} onChange={(e) => setConsulta(e.target.value)} placeholder="Buscar por código o nombre, por ejemplo 116 o velocidad" className="pl-9" autoComplete="off" />
      </label>

      <div className="max-h-[22rem] overflow-y-auto rounded-control border border-linea bg-superficie" role="group" aria-label="Hipótesis oficiales del IPAT">
        {resultados.length === 0 && <p className="px-4 py-6 text-center text-tinta-2">Ninguna hipótesis coincide con «{consulta}».</p>}
        {resultados.map(([categoria, lista]) => (
          <div key={categoria}>
            <p className="sticky top-0 border-b border-linea bg-superficie-2 px-4 py-1.5 text-sm font-semibold text-tinta-2">{etiqueta(categoria)}</p>
            <ul>
              {lista.map((f) => {
                const sel = elegidas.has(f.codigoIpat);
                return (
                  <li key={f.codigoIpat}>
                    <button type="button" aria-pressed={sel} onClick={() => alternar(f.codigoIpat)}
                      className={clsx("flex w-full items-center gap-3 px-4 py-2 text-left text-[15px] hover:bg-superficie-2", sel && "bg-rol-suave")}>
                      <span className={clsx("grid size-5 shrink-0 place-items-center rounded border", sel ? "border-rol bg-rol text-rol-tinta" : "border-linea-fuerte")}>
                        {sel ? <Check aria-hidden className="size-3.5" strokeWidth={3} /> : <Minus aria-hidden className="size-3 opacity-0" />}
                      </span>
                      <span className="w-9 shrink-0 font-display font-semibold">{f.codigoIpat}</span>
                      <span>{f.nombre}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
