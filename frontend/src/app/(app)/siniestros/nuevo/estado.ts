import { fecha as fechaLocal, hoyBogota, etiqueta } from "@/lib/formato";
import { EDAD_MAX, MAX_DIAS, esTextoProhibido, gravedadDesde } from "@/lib/reglas";
import type { Problema } from "@/lib/tipos";

// ---- Borrador del formulario (todo texto: los inputs son controlados) -------------------------------------------------
export interface VehiculoBorrador { ref: string; claseVehiculo: string; placa: string; servicio: string; seDioALaFuga: boolean }
export interface PersonaBorrador { clave: string; vehiculoRef: string; rol: string; edad: string; sexo: string; usabaProteccion: "" | "si" | "no"; estado: string; dias: string }
export interface Borrador {
  radicado: string; fecha: string; hora: string; direccion: string; latitud: string; longitud: string;
  clase: string; diseno: string; idBarrio: string; idVia: string; idAgente: string;
  vehiculos: VehiculoBorrador[]; personas: PersonaBorrador[]; hipotesis: string[];
  siguienteVehiculo: number; siguientePersona: number;
}

export const BORRADOR_VACIO: Borrador = {
  radicado: "", fecha: hoyBogota(), hora: "", direccion: "", latitud: "", longitud: "", clase: "", diseno: "", idBarrio: "", idVia: "", idAgente: "",
  vehiculos: [], personas: [], hipotesis: [], siguienteVehiculo: 1, siguientePersona: 1,
};

export const PASOS = ["Lugar y fecha", "Vehículos", "Personas", "Hipótesis", "Revisión"] as const;
export type Errores = Record<string, string>;

// Mensajes: son los mismos textos del catálogo de la API (VIAL-RNxx), para que la prevención y el rechazo digan lo mismo.
const MSG = {
  radicado: "El campo radicado es obligatorio. Es el número preimpreso del formulario IPAT.",
  rn02coord: "Ingrese latitud y longitud juntas, o deje ambas vacías.",
  rn04: "Si el dato no se conoce, deje el campo vacío. No escriba «DESCONOCIDO» ni «SIN INFORMACIÓN».",
  rn05: (hoy: string) => `La fecha del siniestro no puede ser posterior a hoy (${fechaLocal(hoy)}).`,
  rn07: "Una persona fallecida debe indicar los días hasta el fallecimiento, entre 0 y 30. Si murió después de 30 días no se cuenta como fallecida.",
  rn08: (rol: string) => `El ${rol} debe ir en un vehículo de este siniestro.`,
  rn09: (v: string) => `${v} ya tiene un conductor registrado. Registre a esta persona como acompañante o pasajero.`,
  rn10: "Registre al menos una hipótesis del siniestro (IPAT, campo 11).",
  rn11: `La edad debe estar entre 0 y ${EDAD_MAX} años.`,
};

const vacio = (v: string) => v.trim() === "";

export function nombreVehiculo(b: Borrador, ref: string): string {
  const i = b.vehiculos.findIndex((v) => v.ref === ref);
  const v = b.vehiculos[i];
  return v ? `Vehículo ${i + 1}${v.placa ? ` (${v.placa.toUpperCase()})` : ""}` : "Vehículo";
}

/** Validación PREVENTIVA por paso. Devuelve errores por campo; vacío = se puede avanzar. */
export function validarPaso(paso: number, b: Borrador): Errores {
  const e: Errores = {};
  if (paso === 0) {
    if (vacio(b.radicado)) e.radicado = MSG.radicado;
    else if (b.radicado.trim().length > 20) e.radicado = "El radicado admite hasta 20 caracteres.";
    const hoy = hoyBogota();
    if (vacio(b.fecha)) e.fecha = "Indique la fecha del siniestro.";
    else if (b.fecha > hoy) e.fecha = MSG.rn05(hoy);
    if (!vacio(b.direccion) && esTextoProhibido(b.direccion)) e.direccion = MSG.rn04;
    const lat = !vacio(b.latitud), lon = !vacio(b.longitud);
    if (lat !== lon) e[lat ? "longitud" : "latitud"] = MSG.rn02coord;
    if (lat && (Number.isNaN(Number(b.latitud)) || Math.abs(Number(b.latitud)) > 90)) e.latitud = "La latitud debe estar entre -90 y 90.";
    if (lon && (Number.isNaN(Number(b.longitud)) || Math.abs(Number(b.longitud)) > 180)) e.longitud = "La longitud debe estar entre -180 y 180.";
    // Cada campo dice qué elegir y por qué; el texto completo de la regla lo da la API si llegara a rechazar.
    if (!b.idVia) e.idVia = "Elija la vía: el IPAT exige agente, barrio y vía.";
    if (!b.idBarrio) e.idBarrio = "Elija el barrio: el IPAT exige agente, barrio y vía.";
    if (!b.idAgente) e.idAgente = "Elija el agente que atendió: el IPAT exige agente, barrio y vía.";
  }
  if (paso === 1) {
    b.vehiculos.forEach((v, i) => {
      if (!v.claseVehiculo) e[`vehiculos.${i}.claseVehiculo`] = "Elija la clase de vehículo.";
      if (v.placa.length > 10) e[`vehiculos.${i}.placa`] = "La placa admite hasta 10 caracteres.";
    });
  }
  if (paso === 2) {
    const conductores = new Map<string, number>();
    b.personas.forEach((p, i) => {
      const k = (c: string) => `personas.${i}.${c}`;
      if (!p.rol) e[k("rol")] = "Elija el rol de la persona.";
      if (p.rol && p.rol !== "PEATON") {
        if (!p.vehiculoRef) e[k("vehiculoRef")] = MSG.rn08(etiqueta(p.rol).toLowerCase());
        else if (p.rol === "CONDUCTOR") conductores.set(p.vehiculoRef, (conductores.get(p.vehiculoRef) ?? 0) + 1);
      }
      if (!vacio(p.edad) && (!/^\d+$/.test(p.edad.trim()) || Number(p.edad) > EDAD_MAX)) e[k("edad")] = MSG.rn11;
      if (!p.estado) e[k("estado")] = "Elija el estado de la persona.";
      if (p.estado === "FALLECIDO") {
        if (vacio(p.dias) || !/^\d+$/.test(p.dias.trim()) || Number(p.dias) > MAX_DIAS) e[k("dias")] = MSG.rn07;
      }
    });
    b.personas.forEach((p, i) => {
      if (p.rol === "CONDUCTOR" && p.vehiculoRef && (conductores.get(p.vehiculoRef) ?? 0) > 1) e[`personas.${i}.rol`] = MSG.rn09(nombreVehiculo(b, p.vehiculoRef));
    });
  }
  if (paso === 3 && b.hipotesis.length === 0) e.hipotesis = MSG.rn10;
  return e;
}

export const validarTodo = (b: Borrador): Errores => Object.assign({}, ...[0, 1, 2, 3].map((p) => validarPaso(p, b)));

/** A qué paso pertenece un campo (los nombres son los de la API). */
export function pasoDeCampo(campo: string): number {
  if (campo.startsWith("vehiculos")) return 1;
  if (campo.startsWith("personas")) return 2;
  if (campo.startsWith("hipotesis")) return 3;
  return 0;
}

/** Convierte el rechazo de la API en errores por campo del formulario (la API usa personas.0.diasHastaFallecimiento, el borrador personas.0.dias). */
export function erroresDeProblema(p: Problema): Errores {
  const e: Errores = {};
  for (const x of p.errores) {
    for (const campo of x.campo.split(",")) {
      const c = campo === "coordenadas" ? "latitud" : campo.replace(/diasHastaFallecimiento$/, "dias");
      if (c) e[c] ??= x.mensaje;
    }
  }
  return e;
}

export const gravedadDelBorrador = (b: Borrador) => gravedadDesde(b.personas.map((p) => p.estado).filter(Boolean));

const num = (t: string) => (t.trim() === "" ? undefined : Number(t));
const txt = (t: string) => (t.trim() === "" ? undefined : t.trim());

/** Cuerpo que espera POST /siniestros. La gravedad NO se envía: la deriva el servidor de las personas (RN06). */
export function construirCuerpo(b: Borrador) {
  return {
    radicado: b.radicado.trim(), fecha: b.fecha, hora: txt(b.hora), direccion: txt(b.direccion),
    latitud: num(b.latitud), longitud: num(b.longitud), clase: b.clase || undefined, diseno: b.diseno || undefined,
    idBarrio: num(b.idBarrio), idVia: num(b.idVia), idAgente: num(b.idAgente),
    vehiculos: b.vehiculos.map((v) => ({ ref: v.ref, claseVehiculo: v.claseVehiculo, placa: txt(v.placa)?.toUpperCase(), servicio: v.servicio || undefined, seDioALaFuga: v.seDioALaFuga })),
    personas: b.personas.map((p) => ({
      vehiculoRef: p.rol === "PEATON" ? undefined : p.vehiculoRef || undefined, rol: p.rol, edad: num(p.edad), sexo: p.sexo || undefined,
      usabaProteccion: p.usabaProteccion === "" ? undefined : p.usabaProteccion === "si", estado: p.estado,
      diasHastaFallecimiento: p.estado === "FALLECIDO" ? num(p.dias) : undefined,
    })),
    hipotesis: b.hipotesis,
  };
}
