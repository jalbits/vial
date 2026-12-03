// Puerto del reloj: permite probar la RN05 (fecha no futura) sin depender de la hora real.
export interface Reloj {
  /** Fecha de hoy en Colombia, formato AAAA-MM-DD. */
  hoy(): string;
}

const ZONA = 'America/Bogota';

export const relojSistema: Reloj = {
  hoy: () => new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()),
};

export function aFechaSql(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

export function aHoraSql(hhmm: string): Date {
  const t = hhmm.length === 5 ? `${hhmm}:00` : hhmm;
  return new Date(`1970-01-01T${t}Z`);
}

export function deFechaSql(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function deHoraSql(d: Date | null): string | null {
  return d ? d.toISOString().slice(11, 19) : null;
}

export function fechaFormatoLocal(iso: string): string {
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}
