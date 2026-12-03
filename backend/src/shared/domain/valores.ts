// Valores permitidos por el modelo (RN03). Son EXACTAMENTE los de los CHECK del DDL
// (04-sql/02-modelo-fisico/VIAL-ModeloFisico.sql). Un test compara estas listas con la base real.

export const CLASES_SINIESTRO = ['CHOQUE', 'ATROPELLO', 'VOLCAMIENTO', 'CAIDA DE OCUPANTE', 'INCENDIO', 'OTRO'] as const;
export const GRAVEDADES = ['SOLO DAÑOS', 'CON HERIDOS', 'CON MUERTOS'] as const;
export const DISENOS = ['GLORIETA', 'INTERSECCION', 'LOTE O PREDIO', 'PASO A NIVEL', 'PASO ELEVADO', 'PASO INFERIOR', 'PUENTE', 'PONTON', 'VIA PEATONAL', 'TRAMO DE VIA', 'TUNEL', 'CICLO RUTA', 'VIA TRONCAL'] as const;
export const ORIGENES = ['HISTORICO', 'IPAT'] as const;
export const CLASES_VEHICULO = ['AUTOMOVIL', 'BUS', 'BUSETA', 'CAMION', 'CAMIONETA', 'CAMPERO', 'MICROBUS', 'TRACTOCAMION', 'MOTOCICLETA', 'MOTOCARRO', 'MOTOTRICICLO', 'CUATRIMOTO', 'VOLQUETA', 'BICICLETA', 'OTRO'] as const;
export const SERVICIOS = ['PARTICULAR', 'PUBLICO', 'DIPLOMATICO', 'OFICIAL', 'ESPECIAL', 'OTRO'] as const;
export const ROLES_PERSONA = ['CONDUCTOR', 'ACOMPANANTE', 'PASAJERO', 'PEATON'] as const;
export const SEXOS = ['HOMBRE', 'MUJER', 'INDETERMINADO'] as const;
export const ESTADOS_PERSONA = ['ILESO', 'HERIDO', 'FALLECIDO'] as const;
export const TIPOS_VIA = ['URBANA', 'RURAL', 'CARRETERA'] as const;
export const ENTIDADES_AGENTE = ['TRANSITO MUNICIPAL', 'POLICIA DE TRANSITO'] as const;
export const TIPOS_INTERVENCION = ['SEÑALIZACION', 'PASO PEATONAL', 'CONTROL DE VELOCIDAD', 'CAMPAÑA DE EDUCACION VIAL', 'CONTROL DE ALCOHOLEMIA', 'FOTODETECCION'] as const;

export type ClaseSiniestro = (typeof CLASES_SINIESTRO)[number];
export type Gravedad = (typeof GRAVEDADES)[number];
export type Diseno = (typeof DISENOS)[number];
export type Origen = (typeof ORIGENES)[number];
export type ClaseVehiculo = (typeof CLASES_VEHICULO)[number];
export type Servicio = (typeof SERVICIOS)[number];
export type RolPersona = (typeof ROLES_PERSONA)[number];
export type Sexo = (typeof SEXOS)[number];
export type EstadoPersona = (typeof ESTADOS_PERSONA)[number];
export type TipoIntervencion = (typeof TIPOS_INTERVENCION)[number];

// RN04: valores que NO deben escribirse: lo desconocido se deja vacío.
export const TEXTOS_PROHIBIDOS_RN04 = ['DESCONOCIDO', 'ZONA DESCONOCIDA', 'SIN INFORMACION', 'NO REPORTADO'] as const;

// RN07 / RN11: límites numéricos.
export const MAX_DIAS_FALLECIMIENTO = 30;
export const EDAD_MIN = 0;
export const EDAD_MAX = 120;
export const VELOCIDAD_MIN = 10;
export const VELOCIDAD_MAX = 120;
