import type { PrismaClient } from './shared/db/prisma.js';
import { relojSistema, type Reloj } from './shared/domain/fecha.js';
import { ConsultarAnalitica } from './modules/analitica/application/casos-de-uso.js';
import { ConsultasAnaliticasPrisma } from './modules/analitica/infrastructure/consultas-prisma.js';
import { ConsultarCatalogos, CrearCatalogo, EliminarCatalogo } from './modules/catalogos/application/casos-de-uso.js';
import { RepositorioCatalogosPrisma } from './modules/catalogos/infrastructure/repositorio-prisma.js';
import { GestionarIntervenciones } from './modules/intervenciones/application/casos-de-uso.js';
import { RepositorioIntervencionesPrisma } from './modules/intervenciones/infrastructure/repositorio-prisma.js';
import {
  ActualizarEstadoPersona, ConsultarSiniestros, EliminarHipotesis, EliminarSiniestro, RegistrarSiniestro,
} from './modules/siniestros/application/casos-de-uso.js';
import { ConsultasSiniestrosPrisma, RepositorioSiniestrosPrisma } from './modules/siniestros/infrastructure/repositorio-prisma.js';

/**
 * Raíz de composición: el ÚNICO lugar donde se eligen las implementaciones concretas (Prisma, reloj del sistema)
 * y se inyectan en los casos de uso. Las pruebas pueden pasar un reloj fijo.
 */
export function crearContenedor(prisma: PrismaClient, reloj: Reloj = relojSistema) {
  const repoSiniestros = new RepositorioSiniestrosPrisma(prisma);
  const consultasSiniestros = new ConsultasSiniestrosPrisma(prisma);
  const repoCatalogos = new RepositorioCatalogosPrisma(prisma);

  return {
    siniestros: {
      registrar: new RegistrarSiniestro(repoSiniestros, consultasSiniestros, reloj),
      consultar: new ConsultarSiniestros(consultasSiniestros),
      actualizarEstado: new ActualizarEstadoPersona(repoSiniestros, consultasSiniestros),
      eliminarHipotesis: new EliminarHipotesis(repoSiniestros),
      eliminar: new EliminarSiniestro(repoSiniestros),
    },
    catalogos: {
      consultar: new ConsultarCatalogos(repoCatalogos),
      crear: new CrearCatalogo(repoCatalogos),
      eliminar: new EliminarCatalogo(repoCatalogos),
    },
    intervenciones: new GestionarIntervenciones(new RepositorioIntervencionesPrisma(prisma)),
    analitica: new ConsultarAnalitica(new ConsultasAnaliticasPrisma(prisma)),
  };
}

export type Contenedor = ReturnType<typeof crearContenedor>;
