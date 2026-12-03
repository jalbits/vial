import type { NextConfig } from "next";

// Cache Components y partialPrefetching vienen activos en el scaffold de Next 16, pero VIAL es una aplicación
// autenticada con datos por usuario y por solicitud: no hay "cáscara estática" que cachear. Se dejan apagados y
// el streaming se resuelve con loading.tsx por ruta (esqueletos) en lugar de Suspense en cada lectura de cookies.
const nextConfig: NextConfig = {
  // Hay otro package-lock.json más arriba en el disco: se fija la raíz de este proyecto para que Next no la adivine.
  outputFileTracingRoot: process.cwd(),
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
