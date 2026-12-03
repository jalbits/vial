import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

/** Recrea vial_rtf6_test desde el volcado FINAL de la entrega 8: cada corrida parte del mismo estado de la base. */
export default function globalSetup() {
  const base = new URL(process.env.DATABASE_URL!);
  const nombre = `${base.pathname.replace(/^\//, "")}_test`;
  const entregas = resolve(__dirname, "../../../..");
  const carpeta8 = readdirSync(entregas).find((d) => d.startsWith("Trabajo8"));
  const dump = process.env.DUMP_BASE ?? (carpeta8 ? join(entregas, carpeta8, "base-final", "VIAL-BasePoblada-FINAL.sql") : "");
  if (!existsSync(dump)) throw new Error(`No se encontró el volcado de la base final: ${dump}`);
  const psql = process.env.PSQL ?? (existsSync("/opt/homebrew/opt/postgresql@18/bin/psql") ? "/opt/homebrew/opt/postgresql@18/bin/psql" : "psql");
  const conexion = ["-h", base.hostname || "localhost", "-p", base.port || "5432", "-U", decodeURIComponent(base.username)];
  const correr = (args: string[]) => {
    const r = spawnSync(psql, [...conexion, "-v", "ON_ERROR_STOP=1", "-q", ...args], { encoding: "utf8" });
    if (r.status !== 0) throw new Error(`psql falló: ${r.stderr || r.stdout}`);
  };
  correr(["-d", "postgres", "-c", `DROP DATABASE IF EXISTS "${nombre}" WITH (FORCE)`]);
  correr(["-d", "postgres", "-c", `CREATE DATABASE "${nombre}" ENCODING 'UTF8' TEMPLATE template0`]);
  correr(["-d", nombre, "-o", "/dev/null", "-f", dump]);
}
