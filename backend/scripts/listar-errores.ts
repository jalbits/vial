import { CATALOGO } from '../src/shared/errors/catalogo.js';

// Imprime el catálogo de errores como tabla Markdown para el informe (sección 6 de la propuesta).
console.log('| Código | HTTP | Título | Mensaje |');
console.log('|---|---|---|---|');
for (const [codigo, d] of Object.entries(CATALOGO)) {
  const def = d as { estado: number; titulo: string; plantilla: string };
  console.log(`| ${codigo} | ${def.estado} | ${def.titulo} | ${def.plantilla.replace(/\|/g, '\\|')} |`);
}
