import { expect, type Page } from "@playwright/test";

export const CLAVE = "Vial2026!";
export const NOMBRES: Record<string, string> = {
  auxiliar: "Auxiliar de registro", analista: "Analista de seguridad vial", secretario: "Secretario(a) de Movilidad", auditor: "Auditor", admin: "Administrador",
};

/** Entra como la persona lo hace: elige su placa, escribe la clave y pulsa Entrar. */
/** Cierra sesión como lo hace la persona y espera a llegar a la entrada (si no, el siguiente goto corta la acción en curso). */
export async function salir(page: Page) {
  await page.getByRole("button", { name: /Cambiar de rol/ }).click();
  await expect(page).toHaveURL(/\/entrar/);
}

export async function entrarComo(page: Page, rol: keyof typeof NOMBRES) {
  await page.goto("/entrar");
  await page.getByRole("radio", { name: NOMBRES[rol]!, exact: false }).click();
  await page.getByLabel(/^Clave de/).fill(CLAVE);
  await page.getByRole("button", { name: "Entrar" }).click();
  // La marca también existe en /entrar: la señal de que se entró es salir de /entrar y ver la barra de navegación.
  await page.waitForURL((u) => !u.pathname.startsWith("/entrar"));
  await expect(page.getByRole("button", { name: /Cambiar de rol/ })).toBeVisible();
}

let n = 0;
export const radicadoUnico = () => `E2E-${Date.now().toString(36).toUpperCase()}-${++n}`;

/** Llena el asistente de registro hasta la revisión, con un herido y un peatón. */
export async function llenarAsistente(page: Page, radicado: string, opciones: { hipotesis?: string[] } = {}) {
  await page.goto("/siniestros/nuevo");
  // El asistente guarda un borrador en la pestaña; cada caso de prueba parte de uno limpio.
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await page.getByLabel(/^Radicado/).fill(radicado);
  await page.getByLabel(/^Vía/).selectOption({ label: "CARRERA 19" });
  await page.getByLabel(/^Barrio/).selectOption({ label: "SALINAS" });
  await page.getByLabel(/^Agente/).selectOption({ index: 2 });
  await page.getByRole("button", { name: /^Siguiente/ }).click();
  await page.getByRole("button", { name: "Agregar vehículo" }).click();
  await page.getByLabel(/^Clase de vehículo/).selectOption("MOTOCICLETA");
  await page.getByRole("button", { name: /^Siguiente/ }).click();
  await page.getByRole("button", { name: "Agregar persona" }).click();
  const f = page.locator("fieldset").first();
  await f.getByLabel(/^Rol/).selectOption("CONDUCTOR");
  await f.getByLabel(/^Va en/).selectOption({ index: 1 });
  await f.getByLabel(/^Estado/).selectOption("HERIDO");
  await page.getByRole("button", { name: /^Siguiente/ }).click();
  for (const c of opciones.hipotesis ?? ["116"]) await page.getByRole("button", { name: new RegExp(`^${c}`) }).click();
  await page.getByRole("button", { name: /^Siguiente/ }).click();
  await expect(page.getByRole("heading", { name: "Revisión" })).toBeVisible();
}
