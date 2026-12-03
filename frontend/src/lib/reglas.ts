// Listas cerradas de los catálogos oficiales del IPAT (RN03). Son las mismas que valida la API y que exigen los CHECK de la base:
// en la interfaz se ofrecen como listas para que el valor inválido ni siquiera pueda escribirse.
export const CLASES_SINIESTRO = ["CHOQUE", "ATROPELLO", "VOLCAMIENTO", "CAIDA DE OCUPANTE", "INCENDIO", "OTRO"] as const;
export const GRAVEDADES = ["SOLO DAÑOS", "CON HERIDOS", "CON MUERTOS"] as const;
export const DISENOS = ["GLORIETA", "INTERSECCION", "LOTE O PREDIO", "PASO A NIVEL", "PASO ELEVADO", "PASO INFERIOR", "PUENTE", "PONTON", "VIA PEATONAL", "TRAMO DE VIA", "TUNEL", "CICLO RUTA", "VIA TRONCAL"] as const;
export const ORIGENES = ["IPAT", "HISTORICO"] as const;
export const CLASES_VEHICULO = ["AUTOMOVIL", "BUS", "BUSETA", "CAMION", "CAMIONETA", "CAMPERO", "MICROBUS", "TRACTOCAMION", "MOTOCICLETA", "MOTOCARRO", "MOTOTRICICLO", "CUATRIMOTO", "VOLQUETA", "BICICLETA", "OTRO"] as const;
export const SERVICIOS = ["PARTICULAR", "PUBLICO", "DIPLOMATICO", "OFICIAL", "ESPECIAL", "OTRO"] as const;
export const ROLES_PERSONA = ["CONDUCTOR", "ACOMPANANTE", "PASAJERO", "PEATON"] as const;
export const SEXOS = ["HOMBRE", "MUJER", "INDETERMINADO"] as const;
export const ESTADOS_PERSONA = ["ILESO", "HERIDO", "FALLECIDO"] as const;
export const TIPOS_VIA = ["URBANA", "RURAL", "CARRETERA"] as const;
export const TIPOS_INTERVENCION = ["SEÑALIZACION", "PASO PEATONAL", "CONTROL DE VELOCIDAD", "CAMPAÑA DE EDUCACION VIAL", "CONTROL DE ALCOHOLEMIA", "FOTODETECCION"] as const;

export const EDAD_MAX = 120;
export const MAX_DIAS = 30;

/** RN06: la gravedad es la de la persona más afectada. La interfaz la calcula en vivo; nadie la digita. */
export function gravedadDesde(estados: readonly string[]): (typeof GRAVEDADES)[number] {
  if (estados.includes("FALLECIDO")) return "CON MUERTOS";
  if (estados.includes("HERIDO")) return "CON HERIDOS";
  return "SOLO DAÑOS";
}

/** RN04: lo desconocido se deja vacío; estos textos se rechazan. */
const PROHIBIDOS = ["DESCONOCIDO", "ZONA DESCONOCIDA", "SIN INFORMACION", "NO REPORTADO"];
export const esTextoProhibido = (t: string) =>
  PROHIBIDOS.includes(t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toUpperCase().trim());
