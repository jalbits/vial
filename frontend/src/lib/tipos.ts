// Formas de las respuestas de la API (backend/src/modules/*/application/puertos.ts).
export interface ErrorCampo { campo: string; codigo: string; mensaje: string }
export interface Problema { codigo: string; titulo: string; estado: number; detalle: string; errores: ErrorCampo[] }
export type Resultado<T> = { ok: true; datos: T } | { ok: false; problema: Problema };

export interface ResumenSiniestro {
  radicado: string; fecha: string; hora: string | null; direccion: string | null; clase: string | null;
  gravedad: Gravedad; diseno: string | null; origen: "IPAT" | "HISTORICO";
  barrio: { id: number; nombre: string } | null; via: { id: number; nombre: string } | null; agente: { id: number; codigo: string } | null;
  vehiculos: number; personas: number; hipotesis: number;
}
export type Gravedad = "SOLO DAÑOS" | "CON HERIDOS" | "CON MUERTOS";
export interface Vehiculo { id: number; claseVehiculo: string; placa: string | null; servicio: string | null; seDioALaFuga: boolean }
export interface Persona { id: number; idVehiculo: number | null; rol: string; edad: number | null; sexo: string | null; usabaProteccion: boolean | null; estado: "ILESO" | "HERIDO" | "FALLECIDO"; diasHastaFallecimiento: number | null }
export interface HipotesisSiniestro { codigoIpat: string; nombre: string; categoria: string }
export interface DetalleSiniestro extends Omit<ResumenSiniestro, "vehiculos" | "personas" | "hipotesis"> {
  latitud: number | null; longitud: number | null; vehiculos: Vehiculo[]; personas: Persona[]; hipotesis: HipotesisSiniestro[];
}
export interface Pagina<T> { datos: T[]; total: number; pagina: number; porPagina: number; paginas: number }

export interface Barrio { id: number; nombre: string }
export interface Via { id: number; nombre: string; tipoVia: string | null; limiteVelocidadKmh: number | null }
export interface Agente { id: number; codigo: string; nombre: string; entidad: string }
export interface Factor { id: number; codigoIpat: string; nombre: string; categoria: string }

export interface ViaCritica { idVia: number; via: string; siniestros: number; conMuertos: number; frecuenciaRelativa: number; letalidadRelativa: number; indice: number; entraAlListado: boolean }
export interface Intervencion {
  id: number; via: { id: number; nombre: string } | null; barrio: { id: number; nombre: string } | null;
  tipo: string; descripcion: string; fechaInicio: string; fechaFin: string | null; costo: number | null;
}
export interface FilaEstadistica { anio: number; clase: string | null; gravedad: Gravedad; barrio: string | null; siniestros: number }
