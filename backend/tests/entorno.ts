import 'dotenv/config';

/** URL de la base de PRUEBA: la misma de desarrollo con el nombre cambiado. Nunca se prueba sobre vial_rtf6. */
export function urlBasePrueba(): { url: string; nombre: string; admin: URL } {
  const origen = process.env.DATABASE_URL;
  if (!origen) throw new Error('Falta DATABASE_URL (copie .env.example a .env)');
  const u = new URL(origen);
  const nombre = `${u.pathname.replace(/^\//, '')}_test`;
  const prueba = new URL(origen);
  prueba.pathname = `/${nombre}`;
  const admin = new URL(origen);
  admin.pathname = '/postgres';
  return { url: prueba.toString(), nombre, admin };
}
