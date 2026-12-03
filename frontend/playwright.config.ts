import { defineConfig, devices } from "@playwright/test";

// Las pruebas E2E usan su propia API (3101) y su propia base (<base>_test, restaurada del volcado final) para no tocar
// los datos de desarrollo. Se ejecutan contra la versión de producción (next build + next start): también prueban el build.
const DB = process.env.DATABASE_URL ?? `postgresql://${process.env.USER ?? "postgres"}@localhost:5432/vial_rtf6?options=-c%20TimeZone%3DAmerica%2FBogota`;
process.env.DATABASE_URL = DB;
const urlPrueba = DB.replace("/vial_rtf6?", "/vial_rtf6_test?");

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/preparar.ts",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:3100", locale: "es-CO", timezoneId: "America/Bogota", trace: "retain-on-failure" },
  projects: [{ name: "escritorio", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 860 } } }],
  webServer: [
    {
      command: "npm --prefix ../backend run start",
      url: "http://localhost:3101/salud",
      env: { DATABASE_URL: urlPrueba, JWT_SECRET: "secreto-e2e-de-al-menos-32-caracteres-aleatorios", PORT: "3101", CORS_ORIGIN: "http://localhost:3100" },
      reuseExistingServer: !!process.env.REUTILIZAR, timeout: 60_000,
    },
    {
      command: "npm run build && npx next start -p 3100",
      url: "http://localhost:3100/entrar",
      env: { BACKEND_URL: "http://localhost:3101" },
      reuseExistingServer: !!process.env.REUTILIZAR, timeout: 240_000,
    },
  ],
});
