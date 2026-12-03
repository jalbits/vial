import type { Rol } from './roles.js';

/**
 * Usuarios de DEMOSTRACIÓN (nivel 1 de la propuesta de roles: sin tabla de usuarios, sin registro ni
 * recuperación de clave). No viven en la base de datos para no alterar el modelo de las entregas anteriores.
 * Clave de todos: «Vial2026!» (solo hashes aquí). Para generar otro hash: npm run hash -- "clave"
 */
export interface UsuarioDemo {
  usuario: string;
  nombre: string;
  rol: Rol;
  hash: string;
}

export const USUARIOS_DEMO: readonly UsuarioDemo[] = [
  { usuario: 'admin', nombre: 'Administrador VIAL', rol: 'admin', hash: 'scrypt$N15/z2AlxYdku7piNDRndA==$iS+eWCaDC1u2m2lkUU+AZd40kn6DUR3tmQjD5NQEpZA=' },
  { usuario: 'auxiliar', nombre: 'Auxiliar de registro', rol: 'auxiliar', hash: 'scrypt$/GSsfGt2LS/EvbK55H5muw==$AZTVZpsaUDBZWCwA6FBRV0ZdLhsZPcQxRQPKrY4MN9Y=' },
  { usuario: 'analista', nombre: 'Analista de seguridad vial', rol: 'analista', hash: 'scrypt$Sp4QQkiAcJav20kZuRW+ew==$oP2hwce43PUZqGwoIvFLWDlByB+HroAO63lxMDazEpI=' },
  { usuario: 'secretario', nombre: 'Secretario(a) de Movilidad', rol: 'secretario', hash: 'scrypt$SfOQF3a4wfR6LINJQHWJ8Q==$OwL2Ty1HnVDeUpXUs/SEmnJN4MuvVbw6bkNQfBsbh3g=' },
  { usuario: 'auditor', nombre: 'Auditor de control interno', rol: 'auditor', hash: 'scrypt$bNjlY/JecbXMBVPHJHdqiw==$mYqfdoYztQIKgojWDY/J3AczaPTSoQoIrRtO66HnDyY=' },
];
