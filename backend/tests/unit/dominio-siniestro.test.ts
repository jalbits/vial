import { describe, expect, it } from 'vitest';
import { Problema } from '../../src/shared/errors/problema.js';
import { gravedadDesde, registrarSiniestro, SiniestroRegistrado, validarEliminacion, type DatosRegistro } from '../../src/modules/siniestros/domain/siniestro.js';
import { HOY_FIJO, relojFijo } from '../ayudas.js';

const base = (sobre: Partial<DatosRegistro> = {}): DatosRegistro => ({
  radicado: 'T-1', fecha: '2026-11-19', idBarrio: 1, idVia: 1, idAgente: 1,
  vehiculos: [{ ref: 'v1', claseVehiculo: 'AUTOMOVIL', seDioALaFuga: false }],
  personas: [{ vehiculoRef: 'v1', rol: 'CONDUCTOR', estado: 'ILESO' }],
  hipotesis: ['116'],
  ...sobre,
});

function codigos(fn: () => unknown): string[] {
  try { fn(); } catch (e) {
    const p = e as Problema;
    return p.codigo === 'VIAL-VAL-02' ? p.errores.map((x) => x.codigo) : [p.codigo];
  }
  return [];
}

describe('registrarSiniestro (reglas del agregado)', () => {
  it('un siniestro válido se acepta y deriva la gravedad (RN06)', () => {
    const s = registrarSiniestro(base(), relojFijo);
    expect(s.gravedad).toBe('SOLO DAÑOS');
    expect(s.origen).toBe('IPAT');
  });

  it('RN06: la gravedad es la de la persona más afectada', () => {
    expect(gravedadDesde(['ILESO', 'ILESO'])).toBe('SOLO DAÑOS');
    expect(gravedadDesde(['ILESO', 'HERIDO'])).toBe('CON HERIDOS');
    expect(gravedadDesde(['HERIDO', 'FALLECIDO', 'ILESO'])).toBe('CON MUERTOS');
    expect(gravedadDesde([])).toBe('SOLO DAÑOS');
  });

  it('RN06: si se envía una gravedad que no coincide se rechaza con la esperada', () => {
    try { registrarSiniestro(base({ gravedad: 'CON MUERTOS' }), relojFijo); expect.unreachable(); }
    catch (e) { expect((e as Problema).codigo).toBe('VIAL-RN06-01'); expect((e as Problema).detalle).toContain('SOLO DAÑOS'); }
  });

  it('RN05: la fecha de hoy es válida (límite) y la de mañana no', () => {
    expect(codigos(() => registrarSiniestro(base({ fecha: HOY_FIJO }), relojFijo))).toEqual([]);
    expect(codigos(() => registrarSiniestro(base({ fecha: '2026-11-21' }), relojFijo))).toEqual(['VIAL-RN05-01']);
  });

  it('RN02: agente, barrio y vía son obligatorios; las coordenadas van en pareja', () => {
    expect(codigos(() => registrarSiniestro(base({ idVia: undefined }), relojFijo))).toEqual(['VIAL-RN02-01']);
    expect(codigos(() => registrarSiniestro(base({ latitud: 5.1 }), relojFijo))).toEqual(['VIAL-RN02-02']);
    expect(codigos(() => registrarSiniestro(base({ latitud: 5.1, longitud: -75 }), relojFijo))).toEqual([]);
  });

  it('RN10: al menos una hipótesis y sin repetidas', () => {
    expect(codigos(() => registrarSiniestro(base({ hipotesis: [] }), relojFijo))).toEqual(['VIAL-RN10-01']);
    expect(codigos(() => registrarSiniestro(base({ hipotesis: ['116', '116'] }), relojFijo))).toEqual(['VIAL-DUP-01']);
  });

  it('RN08: el peatón no lleva vehículo; los demás sí y del mismo siniestro', () => {
    const p = (o: object) => base({ personas: [{ rol: 'PEATON', estado: 'ILESO', ...o }] });
    expect(codigos(() => registrarSiniestro(p({ vehiculoRef: 'v1' }), relojFijo))).toEqual(['VIAL-RN08-01']);
    expect(codigos(() => registrarSiniestro(base({ personas: [{ rol: 'PASAJERO', estado: 'ILESO' }] }), relojFijo))).toEqual(['VIAL-RN08-02']);
    expect(codigos(() => registrarSiniestro(base({ personas: [{ rol: 'PASAJERO', vehiculoRef: 'otro', estado: 'ILESO' }] }), relojFijo))).toEqual(['VIAL-RN08-03']);
  });

  it('RN09: un solo conductor por vehículo; un pasajero más sí se permite', () => {
    const dos = base({ personas: [{ vehiculoRef: 'v1', rol: 'CONDUCTOR', estado: 'ILESO' }, { vehiculoRef: 'v1', rol: 'CONDUCTOR', estado: 'ILESO' }] });
    expect(codigos(() => registrarSiniestro(dos, relojFijo))).toEqual(['VIAL-RN09-01']);
    const ok = base({ personas: [{ vehiculoRef: 'v1', rol: 'CONDUCTOR', estado: 'ILESO' }, { vehiculoRef: 'v1', rol: 'PASAJERO', estado: 'ILESO' }] });
    expect(codigos(() => registrarSiniestro(ok, relojFijo))).toEqual([]);
  });

  it('RN07: fallecido exige 0 a 30 días (30 es válido, 31 no) y los demás no llevan días', () => {
    const f = (dias?: number, estado: 'FALLECIDO' | 'HERIDO' = 'FALLECIDO') =>
      base({ personas: [{ rol: 'PEATON', estado, diasHastaFallecimiento: dias }] });
    expect(codigos(() => registrarSiniestro(f(30), relojFijo))).toEqual([]);
    expect(codigos(() => registrarSiniestro(f(0), relojFijo))).toEqual([]);
    expect(codigos(() => registrarSiniestro(f(31), relojFijo))).toEqual(['VIAL-RN07-01']);
    expect(codigos(() => registrarSiniestro(f(undefined), relojFijo))).toEqual(['VIAL-RN07-01']);
    expect(codigos(() => registrarSiniestro(f(5, 'HERIDO'), relojFijo))).toEqual(['VIAL-RN07-02']);
  });

  it('agrupa varios errores en VIAL-VAL-02 con un error por campo', () => {
    const cods = codigos(() => registrarSiniestro(base({ fecha: '2099-01-01', hipotesis: [], idVia: undefined }), relojFijo));
    expect(cods.sort()).toEqual(['VIAL-RN02-01', 'VIAL-RN05-01', 'VIAL-RN10-01']);
  });
});

describe('SiniestroRegistrado (seguimiento a 30 días)', () => {
  const ipat = () => new SiniestroRegistrado('R', 'IPAT', 'CON HERIDOS',
    [{ id: 1, rol: 'CONDUCTOR', estado: 'HERIDO', dias: null }, { id: 2, rol: 'PEATON', estado: 'ILESO', dias: null }],
    [{ idFactor: 10, codigoIpat: '116' }, { idFactor: 11, codigoIpat: '121' }]);

  it('un herido que fallece sube la gravedad a CON MUERTOS (RN06 + RN07)', () => {
    const s = ipat();
    s.cambiarEstadoPersona(1, 'FALLECIDO', 12);
    expect(s.cambios.gravedad).toBe('CON MUERTOS');
    expect(s.cambios.personas).toEqual([{ id: 1, estado: 'FALLECIDO', dias: 12 }]);
  });

  it('si todos quedan ilesos la gravedad baja; si no cambia, no se escribe', () => {
    const s = ipat();
    s.cambiarEstadoPersona(1, 'ILESO', null);
    expect(s.cambios.gravedad).toBe('SOLO DAÑOS');
    const t = ipat();
    t.cambiarEstadoPersona(2, 'HERIDO', null);
    expect(t.cambios.gravedad).toBeUndefined();
  });

  it('RN07: 45 días se rechaza y no deja cambios', () => {
    const s = ipat();
    expect(() => s.cambiarEstadoPersona(1, 'FALLECIDO', 45)).toThrowError(expect.objectContaining({ codigo: 'VIAL-RN07-01' }));
    expect(s.cambios.personas).toEqual([]);
  });

  it('una persona que no pertenece al siniestro es 404', () => {
    expect(() => ipat().cambiarEstadoPersona(99, 'ILESO', null)).toThrowError(expect.objectContaining({ codigo: 'VIAL-404-01' }));
  });

  it('un registro HISTORICO no se modifica', () => {
    const h = new SiniestroRegistrado('H', 'HISTORICO', 'SOLO DAÑOS', [], []);
    expect(() => h.cambiarEstadoPersona(1, 'ILESO', null)).toThrowError(expect.objectContaining({ codigo: 'VIAL-HIST-01' }));
    expect(() => h.quitarHipotesis('116')).toThrowError(expect.objectContaining({ codigo: 'VIAL-HIST-01' }));
  });

  it('RN10: se puede quitar una hipótesis mientras quede otra, pero no la última', () => {
    const s = ipat();
    s.quitarHipotesis('116');
    expect(s.cambios.hipotesisEliminadas).toEqual([10]);
    expect(() => s.quitarHipotesis('121')).toThrowError(expect.objectContaining({ codigo: 'VIAL-RN10-01' }));
  });
});

describe('validarEliminacion', () => {
  it('protege históricos y siniestros con datos asociados, con cifras en el mensaje', () => {
    expect(() => validarEliminacion({ origen: 'HISTORICO', vehiculos: 0, personas: 0, hipotesis: 0 })).toThrowError(expect.objectContaining({ codigo: 'VIAL-HIST-01' }));
    try { validarEliminacion({ origen: 'IPAT', vehiculos: 2, personas: 1, hipotesis: 3 }); expect.unreachable(); }
    catch (e) { expect((e as Problema).detalle).toBe('No se puede eliminar el siniestro: tiene 1 persona, 2 vehículos, 3 hipótesis asociados. Puede consultarlo, pero no borrarlo.'); }
  });
});
