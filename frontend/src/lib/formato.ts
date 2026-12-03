const ETIQUETAS: Record<string, string> = {
  "SOLO DAÑOS": "Solo daños", "CON HERIDOS": "Con heridos", "CON MUERTOS": "Con muertos",
  "CAIDA DE OCUPANTE": "Caída de ocupante", INTERSECCION: "Intersección", "TRAMO DE VIA": "Tramo de vía", "LOTE O PREDIO": "Lote o predio",
  "PASO A NIVEL": "Paso a nivel", "PASO ELEVADO": "Paso elevado", "PASO INFERIOR": "Paso inferior", "VIA PEATONAL": "Vía peatonal",
  "VIA TRONCAL": "Vía troncal", "CICLO RUTA": "Ciclorruta", TUNEL: "Túnel", PONTON: "Pontón",
  AUTOMOVIL: "Automóvil", MICROBUS: "Microbús", CAMION: "Camión", PUBLICO: "Público", DIPLOMATICO: "Diplomático",
  ACOMPANANTE: "Acompañante", PEATON: "Peatón", "SEÑALIZACION": "Señalización", "PASO PEATONAL": "Paso peatonal",
  "CONTROL DE VELOCIDAD": "Control de velocidad", "CAMPAÑA DE EDUCACION VIAL": "Campaña de educación vial",
  "CONTROL DE ALCOHOLEMIA": "Control de alcoholemia", FOTODETECCION: "Fotodetección",
  "TRANSITO MUNICIPAL": "Tránsito municipal", "POLICIA DE TRANSITO": "Policía de tránsito", HISTORICO: "Histórico", IPAT: "IPAT",
  "CICLISTA O MOTOCICLISTA": "Ciclista o motociclista", "PASAJERO O ACOMPANANTE": "Pasajero o acompañante",
  CONDUCTOR: "Conductor", VEHICULO: "Vehículo", VIA: "Vía",
};

/** Los valores de la base van en MAYÚSCULAS sin tildes (formato IPAT); a la persona se le muestran legibles. */
export function etiqueta(valor: string | null | undefined): string {
  if (!valor) return "";
  return ETIQUETAS[valor] ?? valor.charAt(0) + valor.slice(1).toLowerCase();
}

const fechaCO = new Intl.DateTimeFormat("es-CO", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });
const fechaLargaCO = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const fecha = (iso: string) => fechaCO.format(new Date(`${iso}T00:00:00Z`));
export const fechaLarga = (iso: string) => fechaLargaCO.format(new Date(`${iso}T00:00:00Z`));
export const hora = (h: string | null) => (h ? h.slice(0, 5) : "");

const numeroCO = new Intl.NumberFormat("es-CO");
export const numero = (n: number) => numeroCO.format(n);
const monedaCO = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
export const moneda = (n: number) => monedaCO.format(n);
export const decimal = (n: number, d = 3) => n.toLocaleString("es-CO", { minimumFractionDigits: d, maximumFractionDigits: d });

/** Hoy en Colombia (AAAA-MM-DD): el tope de la fecha del siniestro (RN05). */
export const hoyBogota = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
