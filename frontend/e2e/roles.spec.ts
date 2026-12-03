import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { CLAVE, NOMBRES, entrarComo, salir } from "./ayudas";

// Qué ve y adónde llega cada rol. La separación por roles es parte de la experiencia, no solo de la seguridad.
const ESPERADO: Record<string, { inicio: RegExp; nav: string[]; ausentes: string[] }> = {
  auxiliar: { inicio: /\/siniestros$/, nav: ["Siniestros", "Registrar"], ausentes: ["Vías críticas", "Intervenciones", "Catálogos"] },
  analista: { inicio: /\/vias$/, nav: ["Vías críticas", "Siniestros", "Intervenciones"], ausentes: ["Registrar", "Catálogos"] },
  secretario: { inicio: /\/intervenciones$/, nav: ["Intervenciones", "Vías críticas", "Siniestros"], ausentes: ["Registrar", "Catálogos"] },
  auditor: { inicio: /\/siniestros$/, nav: ["Siniestros", "Intervenciones", "Vías críticas"], ausentes: ["Registrar", "Catálogos"] },
  admin: { inicio: /\/siniestros$/, nav: ["Siniestros", "Vías críticas", "Intervenciones", "Catálogos"], ausentes: ["Registrar"] },
};

test.describe("entrada y separación por roles", () => {
  for (const [rol, e] of Object.entries(ESPERADO)) {
    test(`${rol}: llega a su espacio y ve solo sus destinos`, async ({ page }) => {
      await entrarComo(page, rol);
      await expect(page).toHaveURL(e.inicio);
      const nav = page.getByRole("navigation", { name: "Principal" }).first();
      for (const d of e.nav) await expect(nav.getByRole("link", { name: d })).toBeVisible();
      for (const d of e.ausentes) await expect(nav.getByRole("link", { name: d })).toHaveCount(0);
      await expect(page.locator("[data-rol]").first()).toHaveAttribute("data-rol", rol);   // el espacio de trabajo toma el color del rol
    });
  }

  test("una clave incorrecta explica qué hacer y no entra", async ({ page }) => {
    await page.goto("/entrar");
    await page.getByRole("radio", { name: /Auxiliar/ }).click();
    await page.getByLabel(/^Clave de/).fill("incorrecta");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.locator("p[role=alert]")).toContainText("La clave no es correcta");
    await expect(page).toHaveURL(/\/entrar/);
  });

  test("sin sesión se redirige a la entrada", async ({ page }) => {
    for (const ruta of ["/siniestros", "/vias", "/intervenciones", "/catalogos", "/siniestros/nuevo"]) {
      await page.goto(ruta);
      await expect(page).toHaveURL(/\/entrar/);
    }
  });

  test("un rol no puede abrir las rutas de otro: vuelve a su inicio", async ({ page }) => {
    await entrarComo(page, "auxiliar");
    for (const ruta of ["/catalogos", "/vias", "/intervenciones"]) {
      await page.goto(ruta);
      await expect(page).toHaveURL(/\/siniestros$/);
    }
    await salir(page);
    await entrarComo(page, "secretario");
    await page.goto("/siniestros/nuevo");
    await expect(page).toHaveURL(/\/intervenciones$|\/siniestros$/);
    await page.goto("/catalogos");
    await expect(page).not.toHaveURL(/catalogos/);
  });

  test("cerrar sesión borra la sesión", async ({ page }) => {
    await entrarComo(page, "admin");
    await salir(page);
    await page.goto("/catalogos");
    await expect(page).toHaveURL(/\/entrar/);
  });

  test("la ciudadanía ve las cifras públicas sin iniciar sesión", async ({ page }) => {
    await page.goto("/entrar");
    await page.getByRole("link", { name: /Ciudadanía/ }).click();
    await expect(page).toHaveURL(/\/publico/);
    await expect(page.getByRole("heading", { name: "Siniestros viales en Caldas" })).toBeVisible();
    await expect(page.getByText(/se registraron/)).toBeVisible();
    await page.getByRole("button", { name: "Tabla" }).first().click();
    await expect(page.getByRole("table").first()).toBeVisible();
  });

  test("solo el secretario ve los siniestros sin enlace al detalle de personas", async ({ page }) => {
    await entrarComo(page, "secretario");
    await page.goto("/siniestros");
    await expect(page.getByRole("table").first().locator("a")).toHaveCount(0);   // sin acceso a personas (privilegios de la entrega 6)
  });
});

test.describe("accesibilidad automática (axe)", () => {
  const paginas: [string, string][] = [["admin", "/siniestros"], ["analista", "/vias"], ["secretario", "/intervenciones"], ["admin", "/catalogos"], ["auxiliar", "/siniestros/nuevo"]];
  for (const [rol, ruta] of paginas) {
    test(`${ruta} como ${rol} no tiene violaciones graves`, async ({ page }) => {
      await entrarComo(page, rol as keyof typeof NOMBRES);
      await page.goto(ruta);
      await page.waitForLoadState("networkidle");
      const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      const graves = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(graves.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
    });
  }
  test("entrada y vista pública", async ({ page }) => {
    for (const ruta of ["/entrar", "/publico"]) {
      await page.goto(ruta);
      await page.waitForLoadState("networkidle");
      const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.help}`), ruta).toEqual([]);
    }
  });
});

void CLAVE;
