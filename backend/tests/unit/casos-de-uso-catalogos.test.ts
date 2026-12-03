import { describe, expect, it } from 'vitest';
import { textoDependientes } from '../../src/modules/catalogos/application/casos-de-uso.js';

describe('textoDependientes (mensaje de borrado protegido)', () => {
  it('separa los miles con punto, como se lee en Colombia', () => {
    expect(textoDependientes({ siniestros: 1238, intervenciones: 1 })).toBe('1.238 siniestros y 1 intervención');
  });

  it('mantiene singular y plural sin separador en cifras pequeñas', () => {
    expect(textoDependientes({ siniestros: 1, intervenciones: 0 })).toBe('1 siniestro');
    expect(textoDependientes({ siniestros: 0, intervenciones: 3 })).toBe('3 intervenciones');
    expect(textoDependientes({ siniestros: 0, intervenciones: 0 })).toBe('');
  });
});
