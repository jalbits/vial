import { z } from 'zod';
import { TEXTOS_PROHIBIDOS_RN04 } from '../domain/valores.js';

const sinTilde = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toUpperCase().trim();

/** Vacío = desconocido (RN04): '' y null se vuelven undefined; «DESCONOCIDO» y similares se rechazan. */
export const textoOpcional = (max: number) =>
  z.preprocess(
    (v) => (typeof v === 'string' ? (v.trim() === '' ? undefined : v.trim()) : v ?? undefined),
    z.string().max(max, 'VIAL-LONG-01')
      .refine((t) => !(TEXTOS_PROHIBIDOS_RN04 as readonly string[]).includes(sinTilde(t)), { message: 'VIAL-RN04-01' })
      .optional(),
  );

export const textoObligatorio = (max: number) =>
  z.string().trim().min(1, 'VIAL-OBLIG-01').max(max, 'VIAL-LONG-01')
    .refine((t) => !(TEXTOS_PROHIBIDOS_RN04 as readonly string[]).includes(sinTilde(t)), { message: 'VIAL-RN04-01' });

export const fechaIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener el formato AAAA-MM-DD.')
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }, 'La fecha no es válida.');

export const horaHHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, 'La hora debe tener el formato HH:MM.');

export const enteroEnRango = (min: number, max: number, codigo: string) =>
  z.number('Debe ser un número.').int('Debe ser un número entero.').refine((n) => n >= min && n <= max, { message: codigo });

export const numeroEnRango = (min: number, max: number, codigo: string) =>
  z.number('Debe ser un número.').refine((n) => n >= min && n <= max, { message: codigo });

export const idEntero = z.coerce.number().int().positive();

/** Normaliza null → undefined para campos opcionales del cuerpo JSON. */
export const nullishAUndefined = <T extends z.ZodType>(t: T) => z.preprocess((v) => (v === null ? undefined : v), t.optional());
