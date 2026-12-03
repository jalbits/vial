// Roles de la aplicación = roles de grupo de la entrega 6 (VIAL-DCL.sql). La ciudadanía no inicia sesión:
// solo consulta las estadísticas públicas.
export const ROLES = ['admin', 'auxiliar', 'analista', 'secretario', 'auditor'] as const;
export type Rol = (typeof ROLES)[number];

export const NOMBRE_ROL: Record<Rol, string> = {
  admin: 'administrador',
  auxiliar: 'auxiliar de registro',
  analista: 'analista de seguridad vial',
  secretario: 'secretario(a) de Movilidad',
  auditor: 'auditor',
};
