export interface ViaCritica {
  idVia: number;
  via: string;
  siniestros: number;
  conMuertos: number;
  frecuenciaRelativa: number;
  letalidadRelativa: number;
  indice: number;
  entraAlListado: boolean;
}

export interface FilaEstadistica { anio: number; clase: string | null; gravedad: string; barrio: string | null; siniestros: number }

export interface ConsultasAnaliticas {
  viasCriticas(umbral: number, limite: number): Promise<ViaCritica[]>;
  estadisticasPublicas(anio?: number): Promise<FilaEstadistica[]>;
}

/** RN13: el umbral de siniestros es parámetro (por defecto 50, el valor escrito en la regla). */
export class ConsultarAnalitica {
  constructor(private readonly consultas: ConsultasAnaliticas) {}
  viasCriticas(umbral = 50, limite = 20) { return this.consultas.viasCriticas(umbral, limite); }
  estadisticasPublicas(anio?: number) { return this.consultas.estadisticasPublicas(anio); }
}
