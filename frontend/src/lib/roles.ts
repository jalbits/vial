// Roles y permisos de la INTERFAZ. La API vuelve a verificar cada operación (403 VIAL-PERM-01): esto solo decide
// qué se muestra, para que cada persona vea únicamente lo que puede hacer.
export type Rol = "admin" | "auxiliar" | "analista" | "secretario" | "auditor";
export type RolPlaca = Rol | "ciudadania";

export interface Destino {
  href: string;
  etiqueta: string;
  icono: "siniestros" | "registrar" | "vias" | "intervenciones" | "catalogos";
}

export interface InfoRol {
  clave: Rol;
  nombre: string;
  resumen: string;
  inicio: string;
  nav: Destino[];
}

const SINIESTROS: Destino = { href: "/siniestros", etiqueta: "Siniestros", icono: "siniestros" };
const REGISTRAR: Destino = { href: "/siniestros/nuevo", etiqueta: "Registrar", icono: "registrar" };
const VIAS: Destino = { href: "/vias", etiqueta: "Vías críticas", icono: "vias" };
const INTERVENCIONES: Destino = { href: "/intervenciones", etiqueta: "Intervenciones", icono: "intervenciones" };
const CATALOGOS: Destino = { href: "/catalogos", etiqueta: "Catálogos", icono: "catalogos" };

export const ROLES: Record<Rol, InfoRol> = {
  auxiliar: { clave: "auxiliar", nombre: "Auxiliar de registro", resumen: "Radica el IPAT y sigue a los heridos durante 30 días.", inicio: "/siniestros", nav: [SINIESTROS, REGISTRAR] },
  analista: { clave: "analista", nombre: "Analista de seguridad vial", resumen: "Consulta, calcula las vías críticas y compara intervenciones.", inicio: "/vias", nav: [VIAS, SINIESTROS, INTERVENCIONES] },
  secretario: { clave: "secretario", nombre: "Secretario(a) de Movilidad", resumen: "Decide y registra las intervenciones en las vías.", inicio: "/intervenciones", nav: [INTERVENCIONES, VIAS, SINIESTROS] },
  auditor: { clave: "auditor", nombre: "Auditor", resumen: "Revisa los registros sin modificar nada.", inicio: "/siniestros", nav: [SINIESTROS, INTERVENCIONES, VIAS] },
  admin: { clave: "admin", nombre: "Administrador", resumen: "Mantiene los datos y los catálogos.", inicio: "/siniestros", nav: [SINIESTROS, VIAS, INTERVENCIONES, CATALOGOS] },
};

export const ORDEN_PLACAS: RolPlaca[] = ["auxiliar", "analista", "secretario", "auditor", "admin", "ciudadania"];

export const esRol = (v: unknown): v is Rol => typeof v === "string" && v in ROLES;

const permisos = {
  registrar: ["admin", "auxiliar"],
  actualizarEstado: ["admin", "auxiliar"],
  verDetalle: ["admin", "auxiliar", "analista", "auditor"],
  gestionarIntervenciones: ["admin", "secretario"],
  eliminarIntervencion: ["admin"],
  verIntervenciones: ["admin", "secretario", "analista", "auditor"],
  verVias: ["admin", "analista", "secretario", "auditor"],
  administrar: ["admin"],
} as const satisfies Record<string, readonly Rol[]>;

export type Permiso = keyof typeof permisos;
export const puede = (rol: Rol, permiso: Permiso): boolean => (permisos[permiso] as readonly Rol[]).includes(rol);

/** Qué permiso exige cada ruta; lo usa el proxy y cada página. */
export function permisoDeRuta(ruta: string): Permiso | null {
  if (ruta.startsWith("/siniestros/nuevo")) return "registrar";
  if (ruta.startsWith("/vias")) return "verVias";
  if (ruta.startsWith("/intervenciones")) return "verIntervenciones";
  if (ruta.startsWith("/catalogos")) return "administrar";
  return null;
}
