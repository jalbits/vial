import { problema } from '../../../shared/errors/catalogo.js';
import type { Reloj } from '../../../shared/domain/fecha.js';
import type { EstadoPersona } from '../../../shared/domain/valores.js';
import { registrarSiniestro, validarEliminacion, type DatosRegistro } from '../domain/siniestro.js';
import type { ConsultasSiniestros, DetalleSiniestro, FiltrosSiniestros, Paginacion, RepositorioSiniestros } from './puertos.js';

// Cada caso de uso depende de PUERTOS (interfaces), no de Prisma ni de HTTP (principios S y D de SOLID).

export class RegistrarSiniestro {
  constructor(private readonly repo: RepositorioSiniestros, private readonly consultas: ConsultasSiniestros, private readonly reloj: Reloj) {}

  async ejecutar(datos: DatosRegistro): Promise<DetalleSiniestro> {
    const nuevo = registrarSiniestro(datos, this.reloj);
    await this.repo.registrar(nuevo);
    return (await this.consultas.obtener(nuevo.radicado))!;
  }
}

export class ConsultarSiniestros {
  constructor(private readonly consultas: ConsultasSiniestros) {}

  listar(filtros: FiltrosSiniestros, paginacion: Paginacion) {
    return this.consultas.listar(filtros, paginacion);
  }

  async obtener(radicado: string): Promise<DetalleSiniestro> {
    const s = await this.consultas.obtener(radicado);
    if (!s) throw problema('VIAL-404-01', { recurso: `el siniestro ${radicado}` });
    return s;
  }
}

/** Paso 9 del modelo verbal: actualizar el estado de un herido durante los 30 días siguientes. */
export class ActualizarEstadoPersona {
  constructor(private readonly repo: RepositorioSiniestros, private readonly consultas: ConsultasSiniestros) {}

  async ejecutar(radicado: string, idPersona: number, estado: EstadoPersona, dias: number | null): Promise<DetalleSiniestro> {
    await this.repo.modificar(radicado, (s) => s.cambiarEstadoPersona(idPersona, estado, dias));
    return (await this.consultas.obtener(radicado))!;
  }
}

export class EliminarHipotesis {
  constructor(private readonly repo: RepositorioSiniestros) {}

  async ejecutar(radicado: string, codigoIpat: string): Promise<void> {
    await this.repo.modificar(radicado, (s) => s.quitarHipotesis(codigoIpat));
  }
}

export class EliminarSiniestro {
  constructor(private readonly repo: RepositorioSiniestros) {}

  async ejecutar(radicado: string): Promise<void> {
    const info = await this.repo.infoEliminacion(radicado);
    if (!info) throw problema('VIAL-404-01', { recurso: `el siniestro ${radicado}` });
    validarEliminacion(info);
    await this.repo.eliminar(radicado);
  }
}
