import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { crearEntorno, radicadoNuevo, siniestroValido, type Entorno } from '../ayudas.js';

let env: Entorno;
let lineaBaseVias: { via: string; siniestros: number; conMuertos: number; frecuenciaRelativa: number; letalidadRelativa: number; indice: number }[] = [];
beforeAll(async () => {
  env = await crearEntorno();
  // Foto de las vías críticas ANTES de que cualquier prueba agregue siniestros: debe coincidir con la entrega 8
  lineaBaseVias = (await env.llamar('analista', 'GET', '/analitica/vias-criticas?umbral=50&limite=10')).json();
});
afterAll(async () => { await env.cerrar(); });

const crear = (cuerpo: object, rol = 'auxiliar') => env.llamar(rol, 'POST', '/siniestros', cuerpo);

describe('Autenticación y roles (nivel 1 de la propuesta)', () => {
  it('sin sesión: 401 VIAL-AUTH-01', async () => {
    const r = await env.llamar(null, 'GET', '/siniestros');
    expect(r.statusCode).toBe(401);
    expect(r.headers['content-type']).toContain('application/problem+json');
    expect(r.json()).toMatchObject({ code: 'VIAL-AUTH-01', status: 401 });
  });
  it('clave incorrecta: 401 VIAL-AUTH-02', async () => {
    const r = await env.app.inject({ method: 'POST', url: '/auth/login', payload: { usuario: 'admin', clave: 'mala' } });
    expect(r.statusCode).toBe(401);
    expect(r.json().code).toBe('VIAL-AUTH-02');
  });
  it('usuario inexistente da el MISMO error que clave incorrecta', async () => {
    const r = await env.app.inject({ method: 'POST', url: '/auth/login', payload: { usuario: 'nadie', clave: 'Vial2026!' } });
    expect(r.json().code).toBe('VIAL-AUTH-02');
  });
  it('/auth/yo devuelve el rol del token', async () => {
    const r = await env.llamar('analista', 'GET', '/auth/yo');
    expect(r.json()).toMatchObject({ usuario: 'analista', rol: 'analista' });
  });
  it('un token inválido es 401', async () => {
    const r = await env.app.inject({ method: 'GET', url: '/siniestros', headers: { authorization: 'Bearer abc.def.ghi' } });
    expect(r.statusCode).toBe(401);
  });

  it.each([
    ['analista', 'POST', '/siniestros'],
    ['secretario', 'POST', '/siniestros'],
    ['auditor', 'POST', '/siniestros'],
    ['auxiliar', 'DELETE', '/siniestros/X'],
    ['auxiliar', 'DELETE', '/catalogos/vias/1'],
    ['secretario', 'DELETE', '/intervenciones/1'],
    ['auxiliar', 'POST', '/intervenciones'],
    ['analista', 'POST', '/catalogos/barrios'],
    ['secretario', 'GET', '/siniestros/X'],   // el secretario no ve personas (privilegios de la entrega 6)
    ['auxiliar', 'GET', '/analitica/vias-criticas'],
  ] as const)('%s no puede %s %s: 403 VIAL-PERM-01', async (rol, metodo, url) => {
    const r = await env.llamar(rol, metodo, url, metodo === 'POST' ? {} : undefined);
    expect(r.statusCode).toBe(403);
    expect(r.json().code).toBe('VIAL-PERM-01');
  });
});

describe('CREATE: registrar un siniestro IPAT (RN01 a RN11)', () => {
  it('registra siniestro, vehículos, personas e hipótesis en una transacción y deriva la gravedad', async () => {
    const cuerpo = siniestroValido();
    const r = await crear(cuerpo);
    expect(r.statusCode).toBe(201);
    expect(r.headers.location).toBe(`/siniestros/${cuerpo.radicado}`);
    const s = r.json();
    expect(s).toMatchObject({ radicado: cuerpo.radicado, gravedad: 'CON HERIDOS', origen: 'IPAT' });
    expect(s.vehiculos).toHaveLength(2);
    expect(s.personas).toHaveLength(3);
    expect(s.hipotesis.map((h: { codigoIpat: string }) => h.codigoIpat)).toEqual(['116', '121']);
    // El conductor de v1 quedó asociado al vehículo creado (no a uno cualquiera)
    expect(s.personas[0].idVehiculo).toBe(s.vehiculos[0].id);
    // y se lee de verdad desde la base
    const fila = await env.prisma.siniestro.count({ where: { radicado: cuerpo.radicado } });
    expect(fila).toBe(1);
  });

  it('es atómico: si una persona viola una regla de la base no queda NADA del siniestro', async () => {
    const cuerpo = siniestroValido({ hipotesis: ['116', '999'] });   // la hipótesis 999 no existe: falla dentro de la transacción
    const r = await crear(cuerpo);
    expect(r.statusCode).toBe(422);
    expect(r.json().code).toBe('VIAL-RN03-02');
    expect(await env.prisma.siniestro.count({ where: { radicado: cuerpo.radicado } })).toBe(0);
    expect(await env.prisma.vehiculo.count({ where: { radicado: cuerpo.radicado } })).toBe(0);
  });

  const violaciones: [string, object, number, string, string][] = [
    ['RN01 radicado repetido', {}, 409, 'VIAL-RN01-01', 'radicado'],
    ['RN02 sin vía', { idVia: null }, 422, 'VIAL-RN02-01', 'idVia'],
    ['RN02 sin agente ni barrio', { idAgente: null, idBarrio: null }, 422, 'VIAL-RN02-01', 'idAgente,idBarrio'],
    ['RN02 latitud sin longitud', { longitud: null }, 422, 'VIAL-RN02-02', 'coordenadas'],
    ['RN03 clase fuera del catálogo', { clase: 'CHOQUE MULTIPLE' }, 422, 'VIAL-RN03-01', 'clase'],
    ['RN03 diseño fuera del catálogo', { diseno: 'HELIPUERTO' }, 422, 'VIAL-RN03-01', 'diseno'],
    ['RN03 clase de vehículo', { vehiculos: [{ ref: 'v1', claseVehiculo: 'NAVE' }], personas: [], hipotesis: ['116'] }, 422, 'VIAL-RN03-01', 'vehiculos.0.claseVehiculo'],
    ['RN03 hipótesis inexistente', { hipotesis: ['999'] }, 422, 'VIAL-RN03-02', 'hipotesis'],
    ['RN04 dirección "SIN INFORMACIÓN"', { direccion: 'sin información' }, 422, 'VIAL-RN04-01', 'direccion'],
    ['RN05 fecha futura', { fecha: '2026-11-21' }, 422, 'VIAL-RN05-01', 'fecha'],
    ['RN06 gravedad que no coincide', { gravedad: 'CON MUERTOS' }, 422, 'VIAL-RN06-01', 'gravedad'],
    ['RN07 fallecido a los 45 días', { personas: [{ rol: 'PEATON', estado: 'FALLECIDO', diasHastaFallecimiento: 45 }] }, 422, 'VIAL-RN07-01', 'personas.0.diasHastaFallecimiento'],
    ['RN07 fallecido sin días', { personas: [{ rol: 'PEATON', estado: 'FALLECIDO' }] }, 422, 'VIAL-RN07-01', 'personas.0.diasHastaFallecimiento'],
    ['RN07 herido con días', { personas: [{ rol: 'PEATON', estado: 'HERIDO', diasHastaFallecimiento: 3 }] }, 422, 'VIAL-RN07-02', 'personas.0.diasHastaFallecimiento'],
    ['RN08 peatón con vehículo', { personas: [{ rol: 'PEATON', vehiculoRef: 'v1', estado: 'ILESO' }] }, 422, 'VIAL-RN08-01', 'personas.0.vehiculoRef'],
    ['RN08 pasajero sin vehículo', { personas: [{ rol: 'PASAJERO', estado: 'ILESO' }] }, 422, 'VIAL-RN08-02', 'personas.0.vehiculoRef'],
    ['RN08 vehículo que no es de este siniestro', { personas: [{ rol: 'PASAJERO', vehiculoRef: 'zzz', estado: 'ILESO' }] }, 422, 'VIAL-RN08-03', 'personas.0.vehiculoRef'],
    ['RN09 dos conductores en un vehículo', { personas: [{ rol: 'CONDUCTOR', vehiculoRef: 'v1', estado: 'ILESO' }, { rol: 'CONDUCTOR', vehiculoRef: 'v1', estado: 'ILESO' }] }, 409, 'VIAL-RN09-01', 'personas'],
    ['RN10 sin hipótesis', { hipotesis: [] }, 422, 'VIAL-RN10-01', 'hipotesis'],
    ['RN11 edad 150', { personas: [{ rol: 'PEATON', estado: 'ILESO', edad: 150 }] }, 422, 'VIAL-RN11-01', 'personas.0.edad'],
    ['RN11 edad -1', { personas: [{ rol: 'PEATON', estado: 'ILESO', edad: -1 }] }, 422, 'VIAL-RN11-01', 'personas.0.edad'],
    ['latitud fuera de rango', { latitud: 95 }, 422, 'VIAL-DATO-01', 'latitud'],
  ];
  it.each(violaciones)('%s', async (_nombre, sobre, estado, codigo, campo) => {
    let cuerpo = siniestroValido(sobre as Record<string, unknown>);
    if (codigo === 'VIAL-RN01-01') {
      const existente = await env.prisma.siniestro.findFirstOrThrow({ where: { origen_registro: 'IPAT' }, select: { radicado: true } });
      cuerpo = siniestroValido({ radicado: existente.radicado });
    }
    const r = await crear(cuerpo);
    expect(r.statusCode).toBe(estado);
    const j = r.json();
    expect(j.code).toBe(codigo);
    expect(r.headers['content-type']).toContain('application/problem+json');
    expect(j.errors.map((e: { campo: string }) => e.campo).join(',')).toBe(campo);
    expect(j.detail).toMatch(/^[A-ZÁÉÍÓÚÑ«]/);                       // mensaje en lenguaje natural
    expect(j.detail).not.toMatch(/constraint|violates|_check|_fkey|SQL/i);
    // Nada quedó guardado
    expect(await env.prisma.siniestro.count({ where: { radicado: cuerpo.radicado, NOT: codigo === 'VIAL-RN01-01' ? { radicado: '' } : undefined } })).toBe(codigo === 'VIAL-RN01-01' ? 1 : 0);
  });

  it('varios errores a la vez: VIAL-VAL-02 con un error por campo y su código propio', async () => {
    const r = await crear(siniestroValido({ fecha: '2099-01-01', idVia: null, hipotesis: [] }));
    expect(r.statusCode).toBe(422);
    const j = r.json();
    expect(j.code).toBe('VIAL-VAL-02');
    expect(j.errors.map((e: { codigo: string }) => e.codigo).sort()).toEqual(['VIAL-RN02-01', 'VIAL-RN05-01', 'VIAL-RN10-01']);
  });

  it('formato inválido: 400 VIAL-VAL-01 (campo desconocido, JSON roto, obligatorio ausente)', async () => {
    const ext = await crear(siniestroValido({ gravedadx: 'CON MUERTOS' }));
    expect(ext.statusCode).toBe(400);
    expect(ext.json().code).toBe('VIAL-VAL-01');
    const sinRad = await crear({ fecha: '2026-11-01' });
    expect(sinRad.statusCode).toBe(400);
    expect(sinRad.json().errors[0]).toMatchObject({ campo: 'radicado', codigo: 'VIAL-OBLIG-01' });
    const roto = await env.app.inject({ method: 'POST', url: '/siniestros', headers: { authorization: `Bearer ${env.tokens.auxiliar}`, 'content-type': 'application/json' }, payload: '{"radicado":' });
    expect(roto.statusCode).toBe(400);
    expect(roto.json().code).toBe('VIAL-VAL-01');
  });

  it('RN04: una dirección vacía se guarda como vacía (NULL), no como texto', async () => {
    const c = siniestroValido({ direccion: '   ' });
    const r = await crear(c);
    expect(r.statusCode).toBe(201);
    expect(r.json().direccion).toBeNull();
  });

  it('RN05: la fecha de hoy (límite) es válida', async () => {
    expect((await crear(siniestroValido({ fecha: '2026-11-20' }))).statusCode).toBe(201);
  });

  it('el administrador también puede registrar', async () => {
    expect((await crear(siniestroValido(), 'admin')).statusCode).toBe(201);
  });
});

describe('READ: consulta, filtros y paginación', () => {
  it('lista paginada con el total real y los nombres de barrio, vía y agente', async () => {
    const r = await env.llamar('analista', 'GET', '/siniestros?porPagina=5&pagina=2');
    const j = r.json();
    expect(r.statusCode).toBe(200);
    expect(j.datos).toHaveLength(5);
    expect(j.pagina).toBe(2);
    expect(j.total).toBeGreaterThan(19_700);
    expect(j.paginas).toBe(Math.ceil(j.total / 5));
    expect(j.datos[0]).toHaveProperty('barrio');
  });

  it('filtra por gravedad, origen y fechas, y el orden es el más reciente primero', async () => {
    const r = await env.llamar('analista', 'GET', '/siniestros?gravedad=CON%20MUERTOS&origen=IPAT&desde=2025-01-01&hasta=2025-12-31&porPagina=100');
    const j = r.json();
    expect(j.datos.length).toBeGreaterThan(0);
    for (const s of j.datos) {
      expect(s.gravedad).toBe('CON MUERTOS');
      expect(s.origen).toBe('IPAT');
      expect(s.fecha >= '2025-01-01' && s.fecha <= '2025-12-31').toBe(true);
    }
    const fechas = j.datos.map((s: { fecha: string }) => s.fecha);
    expect([...fechas].sort().reverse()).toEqual(fechas);
    const real = await env.prisma.siniestro.count({ where: { gravedad: 'CON MUERTOS', origen_registro: 'IPAT', fecha: { gte: new Date('2025-01-01'), lte: new Date('2025-12-31') } } });
    expect(j.total).toBe(real);
  });

  it('el JOIN muestra la vía y el barrio por nombre; el filtro por vía coincide con la base', async () => {
    const via = await env.prisma.via.findFirstOrThrow({ where: { nombre: 'CARRERA 19' } });
    const r = await env.llamar('auditor', 'GET', `/siniestros?idVia=${via.id_via}&porPagina=1`);
    const real = await env.prisma.siniestro.count({ where: { id_via: via.id_via } });
    expect(r.json().total).toBe(real);
    expect(r.json().datos[0].via.nombre).toBe('CARRERA 19');
  });

  it('filtros inválidos: 400, y límite de página', async () => {
    const catalogo = await env.llamar('analista', 'GET', '/siniestros?gravedad=MUY%20GRAVE');
    expect(catalogo.statusCode).toBe(422);                       // valor fuera del catálogo oficial (RN03)
    expect(catalogo.json().code).toBe('VIAL-RN03-01');
    expect(catalogo.json().detail).toContain('SOLO DAÑOS, CON HERIDOS, CON MUERTOS');
    expect((await env.llamar('analista', 'GET', '/siniestros?porPagina=1000')).statusCode).toBe(400);
    expect((await env.llamar('analista', 'GET', '/siniestros?desde=2026-13-45')).statusCode).toBe(400);
  });

  it('detalle con vehículos, personas e hipótesis; inexistente es 404', async () => {
    const c = siniestroValido();
    await crear(c);
    const r = await env.llamar('auditor', 'GET', `/siniestros/${c.radicado}`);
    expect(r.statusCode).toBe(200);
    expect(r.json().personas).toHaveLength(3);
    const n = await env.llamar('auditor', 'GET', '/siniestros/NO-EXISTE');
    expect(n.statusCode).toBe(404);
    expect(n.json().code).toBe('VIAL-404-01');
  });

  it('RN14: la respuesta de personas no trae ningún dato de identidad', async () => {
    const c = siniestroValido();
    await crear(c);
    const p = (await env.llamar('auditor', 'GET', `/siniestros/${c.radicado}`)).json().personas[0];
    expect(Object.keys(p).sort()).toEqual(['diasHastaFallecimiento', 'edad', 'estado', 'id', 'idVehiculo', 'rol', 'sexo', 'usabaProteccion']);
  });

  it('catálogos disponibles para los formularios', async () => {
    const f = (await env.llamar('auxiliar', 'GET', '/catalogos/factores')).json();
    expect(f).toHaveLength(109);
    expect(f.find((x: { codigoIpat: string }) => x.codigoIpat === '116').nombre).toBe('Exceso de velocidad');
    expect((await env.llamar('auxiliar', 'GET', '/catalogos/vias')).json()).toHaveLength(31);
  });
});

describe('UPDATE: un herido fallece (pasos 9 del modelo verbal; RN06 y RN07)', () => {
  async function nuevoConHerido() {
    const c = siniestroValido();
    const s = (await crear(c)).json();
    return { c, s, herido: s.personas[0], ileso: s.personas[1] };
  }

  it('al fallecer, la persona cambia y la gravedad del siniestro sube a CON MUERTOS en la misma transacción', async () => {
    const { c, herido } = await nuevoConHerido();
    const r = await env.llamar('auxiliar', 'PATCH', `/siniestros/${c.radicado}/personas/${herido.id}/estado`, { estado: 'FALLECIDO', diasHastaFallecimiento: 12 });
    expect(r.statusCode).toBe(200);
    expect(r.json().gravedad).toBe('CON MUERTOS');
    expect(r.json().personas[0]).toMatchObject({ estado: 'FALLECIDO', diasHastaFallecimiento: 12 });
    const enBase = await env.prisma.siniestro.findUniqueOrThrow({ where: { radicado: c.radicado } });
    expect(enBase.gravedad).toBe('CON MUERTOS');
  });

  it('RN07: 45 días se rechaza y NO cambia ni la persona ni la gravedad', async () => {
    const { c, herido } = await nuevoConHerido();
    const r = await env.llamar('auxiliar', 'PATCH', `/siniestros/${c.radicado}/personas/${herido.id}/estado`, { estado: 'FALLECIDO', diasHastaFallecimiento: 45 });
    expect(r.statusCode).toBe(422);
    expect(r.json().code).toBe('VIAL-RN07-01');
    const p = await env.prisma.persona.findUniqueOrThrow({ where: { id_persona: herido.id } });
    expect(p.estado).toBe('HERIDO');
    expect((await env.prisma.siniestro.findUniqueOrThrow({ where: { radicado: c.radicado } })).gravedad).toBe('CON HERIDOS');
  });

  it('RN07: 30 días (límite) es válido; fallecido sin días y herido con días se rechazan', async () => {
    const { c, herido, ileso } = await nuevoConHerido();
    expect((await env.llamar('auxiliar', 'PATCH', `/siniestros/${c.radicado}/personas/${herido.id}/estado`, { estado: 'FALLECIDO', diasHastaFallecimiento: 30 })).statusCode).toBe(200);
    expect((await env.llamar('auxiliar', 'PATCH', `/siniestros/${c.radicado}/personas/${ileso.id}/estado`, { estado: 'FALLECIDO' })).json().code).toBe('VIAL-RN07-01');
    expect((await env.llamar('auxiliar', 'PATCH', `/siniestros/${c.radicado}/personas/${ileso.id}/estado`, { estado: 'HERIDO', diasHastaFallecimiento: 4 })).json().code).toBe('VIAL-RN07-02');
  });

  it('si el herido resulta ileso la gravedad baja (RN06 es el máximo de las personas)', async () => {
    const { c, herido } = await nuevoConHerido();
    const r = await env.llamar('auxiliar', 'PATCH', `/siniestros/${c.radicado}/personas/${herido.id}/estado`, { estado: 'ILESO' });
    expect(r.json().gravedad).toBe('SOLO DAÑOS');
  });

  it('una persona de OTRO siniestro no se puede modificar por esta ruta (404)', async () => {
    const a = await nuevoConHerido();
    const b = await nuevoConHerido();
    const r = await env.llamar('auxiliar', 'PATCH', `/siniestros/${a.c.radicado}/personas/${b.herido.id}/estado`, { estado: 'ILESO' });
    expect(r.statusCode).toBe(404);
  });

  it('los registros HISTORICO no se modifican (VIAL-HIST-01)', async () => {
    const h = await env.prisma.siniestro.findFirstOrThrow({ where: { origen_registro: 'HISTORICO' }, select: { radicado: true } });
    const r = await env.llamar('auxiliar', 'PATCH', `/siniestros/${h.radicado}/personas/1/estado`, { estado: 'ILESO' });
    expect(r.statusCode).toBe(409);
    expect(r.json().code).toBe('VIAL-HIST-01');
  });

  it('RN06 sin carreras: dos actualizaciones simultáneas del mismo siniestro terminan con la gravedad correcta', async () => {
    for (let i = 0; i < 5; i++) {
      const { c, herido, ileso } = await nuevoConHerido();
      const url = (id: number) => `/siniestros/${c.radicado}/personas/${id}/estado`;
      const [a, b] = await Promise.all([
        env.llamar('auxiliar', 'PATCH', url(herido.id), { estado: 'FALLECIDO', diasHastaFallecimiento: 3 }),
        env.llamar('auxiliar', 'PATCH', url(ileso.id), { estado: 'HERIDO' }),
      ]);
      expect([a.statusCode, b.statusCode]).toEqual([200, 200]);
      expect((await env.prisma.siniestro.findUniqueOrThrow({ where: { radicado: c.radicado } })).gravedad).toBe('CON MUERTOS');
    }
  });
});

describe('DELETE: integridad referencial protegida (opción híbrida)', () => {
  it('una vía con siniestros e intervenciones NO se elimina y el mensaje trae las cifras', async () => {
    const via = await env.prisma.via.findFirstOrThrow({ where: { nombre: 'CARRERA 19' } });
    const r = await env.llamar('admin', 'DELETE', `/catalogos/vias/${via.id_via}`);
    expect(r.statusCode).toBe(409);
    expect(r.json().code).toBe('VIAL-FK-01');
    expect(r.json().detail).toMatch(/^No se puede eliminar la vía \d+: tiene [\d.]+ siniestros/);
    expect(await env.prisma.via.count({ where: { id_via: via.id_via } })).toBe(1);
  });

  it('la llave foránea sigue siendo la garantía final aunque se llame al repositorio sin el conteo previo', async () => {
    const { RepositorioCatalogosPrisma } = await import('../../src/modules/catalogos/infrastructure/repositorio-prisma.js');
    const via = await env.prisma.via.findFirstOrThrow({ where: { nombre: 'CARRERA 19' } });
    await expect(new RepositorioCatalogosPrisma(env.prisma).eliminarVia(via.id_via)).rejects.toMatchObject({ codigo: 'VIAL-FK-01' });
  });

  it('un barrio nuevo sin datos asociados SÍ se elimina (borrado físico permitido)', async () => {
    const creado = await env.llamar('admin', 'POST', '/catalogos/barrios', { nombre: `BARRIO PRUEBA ${Date.now()}` });
    expect(creado.statusCode).toBe(201);
    const r = await env.llamar('admin', 'DELETE', `/catalogos/barrios/${creado.json().id}`);
    expect(r.statusCode).toBe(204);
    expect(await env.prisma.barrio.count({ where: { id_barrio: creado.json().id } })).toBe(0);
  });

  it('eliminar algo inexistente es 404', async () => {
    expect((await env.llamar('admin', 'DELETE', '/catalogos/barrios/999999')).json().code).toBe('VIAL-404-01');
  });

  it('un siniestro IPAT con vehículos, personas e hipótesis queda protegido, con cifras', async () => {
    const c = siniestroValido();
    await crear(c);
    const r = await env.llamar('admin', 'DELETE', `/siniestros/${c.radicado}`);
    expect(r.statusCode).toBe(409);
    expect(r.json().detail).toBe('No se puede eliminar el siniestro: tiene 3 personas, 2 vehículos, 2 hipótesis asociados. Puede consultarlo, pero no borrarlo.');
    expect(await env.prisma.siniestro.count({ where: { radicado: c.radicado } })).toBe(1);
  });

  it('un siniestro HISTORICO no se elimina', async () => {
    const h = await env.prisma.siniestro.findFirstOrThrow({ where: { origen_registro: 'HISTORICO' }, select: { radicado: true } });
    const r = await env.llamar('admin', 'DELETE', `/siniestros/${h.radicado}`);
    expect(r.json().code).toBe('VIAL-HIST-01');
  });

  it('RN10: se puede quitar una hipótesis mientras quede otra; la última no', async () => {
    const c = siniestroValido();
    await crear(c);
    expect((await env.llamar('admin', 'DELETE', `/siniestros/${c.radicado}/hipotesis/121`)).statusCode).toBe(204);
    const ultima = await env.llamar('admin', 'DELETE', `/siniestros/${c.radicado}/hipotesis/116`);
    expect(ultima.statusCode).toBe(422);
    expect(ultima.json().code).toBe('VIAL-RN10-01');
    expect(await env.prisma.hipotesis.count({ where: { radicado: c.radicado } })).toBe(1);
  });

  it('quitar una hipótesis que el siniestro no tiene es 404', async () => {
    const c = siniestroValido();
    await crear(c);
    expect((await env.llamar('admin', 'DELETE', `/siniestros/${c.radicado}/hipotesis/306`)).statusCode).toBe(404);
  });
});

describe('Catálogos: RN04, RN11 y unicidad', () => {
  it('RN04: no se crea un barrio llamado «DESCONOCIDO»', async () => {
    const r = await env.llamar('admin', 'POST', '/catalogos/barrios', { nombre: 'Desconocido' });
    expect(r.statusCode).toBe(422);
    expect(r.json().code).toBe('VIAL-RN04-01');
  });
  it('RN11: límite de velocidad fuera de 10 a 120', async () => {
    for (const limite of [5, 130]) {
      const r = await env.llamar('admin', 'POST', '/catalogos/vias', { nombre: `VIA X ${limite}`, tipoVia: 'URBANA', limiteVelocidadKmh: limite });
      expect(r.json().code).toBe('VIAL-RN11-02');
    }
    expect((await env.llamar('admin', 'POST', '/catalogos/vias', { nombre: `VIA OK ${Date.now()}`, tipoVia: 'URBANA', limiteVelocidadKmh: 10 })).statusCode).toBe(201);
  });
  it('un nombre repetido es 409 VIAL-DUP-01', async () => {
    const r = await env.llamar('admin', 'POST', '/catalogos/barrios', { nombre: 'CENTRO' });
    expect(r.statusCode).toBe(409);
    expect(r.json().code).toBe('VIAL-DUP-01');
  });
});

describe('Intervenciones (RN11, RN12)', () => {
  const via = async () => (await env.prisma.via.findFirstOrThrow({ where: { nombre: 'CARRERA 19' } })).id_via;
  const barrio = async () => (await env.prisma.barrio.findFirstOrThrow({ where: { nombre: 'CENTRO' } })).id_barrio;

  it('ciclo completo: crear, leer, actualizar y eliminar', async () => {
    const creada = await env.llamar('secretario', 'POST', '/intervenciones', { idVia: await via(), tipo: 'CONTROL DE VELOCIDAD', descripcion: 'Reductores de velocidad', fechaInicio: '2026-11-01', costo: 15000000 });
    expect(creada.statusCode).toBe(201);
    const id = creada.json().id;
    expect(creada.json()).toMatchObject({ tipo: 'CONTROL DE VELOCIDAD', fechaFin: null, costo: 15000000 });
    expect((await env.llamar('analista', 'GET', `/intervenciones/${id}`)).json().via.nombre).toBe('CARRERA 19');
    const upd = await env.llamar('secretario', 'PATCH', `/intervenciones/${id}`, { fechaFin: '2026-11-15', costo: 16000000 });
    expect(upd.json()).toMatchObject({ fechaFin: '2026-11-15', costo: 16000000 });
    expect((await env.llamar('secretario', 'DELETE', `/intervenciones/${id}`)).statusCode).toBe(403);
    expect((await env.llamar('admin', 'DELETE', `/intervenciones/${id}`)).statusCode).toBe(204);
    expect((await env.llamar('admin', 'GET', `/intervenciones/${id}`)).statusCode).toBe(404);
  });

  it('RN12: vía y barrio a la vez, o ninguno', async () => {
    const base = { tipo: 'SEÑALIZACION', descripcion: 'x', fechaInicio: '2026-11-01' };
    const ambos = await env.llamar('secretario', 'POST', '/intervenciones', { ...base, idVia: await via(), idBarrio: await barrio() });
    expect(ambos.json().code).toBe('VIAL-RN12-02');
    const ninguno = await env.llamar('secretario', 'POST', '/intervenciones', base);
    expect(ninguno.json().code).toBe('VIAL-RN12-02');
  });

  it('RN12: la fecha de fin no puede ser anterior al inicio (también al actualizar)', async () => {
    const base = { idVia: await via(), tipo: 'SEÑALIZACION', descripcion: 'x', fechaInicio: '2026-11-10' };
    expect((await env.llamar('secretario', 'POST', '/intervenciones', { ...base, fechaFin: '2026-11-01' })).json().code).toBe('VIAL-RN12-01');
    const ok = (await env.llamar('secretario', 'POST', '/intervenciones', base)).json();
    const r = await env.llamar('secretario', 'PATCH', `/intervenciones/${ok.id}`, { fechaFin: '2026-11-09' });
    expect(r.statusCode).toBe(422);
    expect(r.json().code).toBe('VIAL-RN12-01');
  });

  it('RN11: costo negativo; costo cero es válido; tipo fuera del catálogo', async () => {
    const base = { idVia: await via(), tipo: 'SEÑALIZACION', descripcion: 'x', fechaInicio: '2026-11-10' };
    expect((await env.llamar('secretario', 'POST', '/intervenciones', { ...base, costo: -5000 })).json().code).toBe('VIAL-RN11-03');
    expect((await env.llamar('secretario', 'POST', '/intervenciones', { ...base, costo: 0 })).statusCode).toBe(201);
    expect((await env.llamar('secretario', 'POST', '/intervenciones', { ...base, tipo: 'CAMARAS' })).json().code).toBe('VIAL-RN03-01');
  });

  it('una vía inexistente: VIAL-REF-01 traducido desde la llave foránea de la base', async () => {
    const r = await env.llamar('secretario', 'POST', '/intervenciones', { idVia: 999999, tipo: 'SEÑALIZACION', descripcion: 'x', fechaInicio: '2026-11-10' });
    expect(r.statusCode).toBe(422);
    expect(r.json().code).toBe('VIAL-REF-01');
  });
});

describe('Analítica (RN13) y estadísticas públicas', () => {
  it('vías críticas sobre la base limpia: coincide con el resultado de la entrega 8 (Carrera 19 primero, índice 0,755)', () => {
    expect(lineaBaseVias[0]).toMatchObject({ via: 'CARRERA 19', siniestros: 1237, conMuertos: 24, frecuenciaRelativa: 1, letalidadRelativa: 0.511, indice: 0.755 });
    expect(lineaBaseVias[1]).toMatchObject({ via: 'VIA ANGELOPOLIS', siniestros: 79, conMuertos: 3, indice: 0.532 });
    expect(lineaBaseVias).toHaveLength(10);
  });

  it('vías críticas con los datos actuales: coincide con un recálculo independiente en JavaScript', async () => {
    const grupos = await env.prisma.siniestro.groupBy({ by: ['id_via'], where: { origen_registro: 'IPAT', id_via: { not: null } }, _count: { _all: true } });
    const muertos = await env.prisma.siniestro.groupBy({ by: ['id_via'], where: { origen_registro: 'IPAT', id_via: { not: null }, gravedad: 'CON MUERTOS' }, _count: { _all: true } });
    const mapaM = new Map(muertos.map((m) => [m.id_via, m._count._all]));
    const filas = grupos.map((g) => ({ id: g.id_via!, n: g._count._all, m: mapaM.get(g.id_via) ?? 0 }));
    const maxN = Math.max(...filas.map((f) => f.n));
    const maxL = Math.max(...filas.map((f) => f.m / f.n));
    const esperado = filas.map((f) => ({ id: f.id, n: f.n, indice: Math.round((0.5 * f.n / maxN + 0.5 * (f.m / f.n) / maxL) * 1000) / 1000 }))
      .filter((f) => f.n >= 50).sort((a, b) => b.indice - a.indice).slice(0, 5);
    const api = (await env.llamar('analista', 'GET', '/analitica/vias-criticas?umbral=50&limite=5')).json();
    expect(api.map((v: { idVia: number }) => v.idVia)).toEqual(esperado.map((e) => e.id));
    expect(api.map((v: { indice: number }) => v.indice)).toEqual(esperado.map((e) => e.indice));
  });
  it('el umbral es un parámetro: con 1.000 solo entra la Carrera 19', async () => {
    const j = (await env.llamar('analista', 'GET', '/analitica/vias-criticas?umbral=1000')).json();
    expect(j.map((v: { via: string }) => v.via)).toEqual(['CARRERA 19']);
  });
  it('las estadísticas públicas no requieren sesión y no traen radicado, dirección, placa ni personas', async () => {
    const r = await env.llamar(null, 'GET', '/estadisticas/publicas?anio=2024');
    expect(r.statusCode).toBe(200);
    expect(Object.keys(r.json()[0]).sort()).toEqual(['anio', 'barrio', 'clase', 'gravedad', 'siniestros']);
    const total = r.json().reduce((s: number, f: { siniestros: number }) => s + f.siniestros, 0);
    const real = await env.prisma.siniestro.count({ where: { fecha: { gte: new Date('2024-01-01'), lte: new Date('2024-12-31') } } });
    expect(total).toBe(real);
  });
});

describe('Conducta general', () => {
  it('una ruta inexistente es 404 con formato de problema', async () => {
    const r = await env.llamar('admin', 'GET', '/no-existe');
    expect(r.statusCode).toBe(404);
    expect(r.json().code).toBe('VIAL-404-01');
  });
  it('/salud no requiere sesión', async () => {
    expect((await env.llamar(null, 'GET', '/salud')).json()).toEqual({ estado: 'ok' });
  });
  it('radicado generado por las pruebas no choca con el histórico', () => {
    expect(radicadoNuevo()).toMatch(/^TEST-/);
  });
});
