import { expect, test } from "@playwright/test";
import { entrarComo, llenarAsistente, radicadoUnico, salir } from "./ayudas";

// El CRUD completo a través de la interfaz, con las reglas de negocio y sus mensajes.
test.describe.configure({ mode: "serial" });

test.describe("CREATE · registrar un siniestro", () => {
  test("el asistente valida por paso, calcula la gravedad y registra todo junto", async ({ page }) => {
    await entrarComo(page, "auxiliar");
    await page.goto("/siniestros/nuevo");
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();

    // Prevención: no deja avanzar sin los obligatorios y dice por qué
    await page.getByRole("button", { name: /^Siguiente/ }).click();
    await expect(page.getByText("El campo radicado es obligatorio")).toBeVisible();
    await expect(page.getByText(/Elija la vía: el IPAT exige agente, barrio y vía/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Lugar y fecha" })).toBeVisible();

    // RN05: la fecha no puede ser futura (el control ya tiene el tope; si se fuerza, el mensaje lo explica)
    await page.getByLabel(/^Fecha/).evaluate((el: HTMLInputElement) => { el.max = ""; });
    await page.getByLabel(/^Fecha/).fill("2099-01-01");
    await page.getByRole("button", { name: /^Siguiente/ }).click();
    await expect(page.getByText(/La fecha del siniestro no puede ser posterior a hoy/)).toBeVisible();

    const radicado = radicadoUnico();
    await llenarAsistente(page, radicado, { hipotesis: ["116", "121"] });
    await expect(page.getByText("Con heridos").first()).toBeVisible();   // RN06: la gravedad se calcula, no se digita
    await page.getByRole("button", { name: "Registrar siniestro" }).click();
    await expect(page).toHaveURL(new RegExp(`/siniestros/${radicado}`));
    await expect(page.getByRole("heading", { name: radicado })).toBeVisible();
    await expect(page.getByText("Con heridos").first()).toBeVisible();
    await expect(page.getByText("Siniestro registrado")).toBeVisible();
  });

  test("RN08, RN09 y RN07 se previenen en el formulario de personas", async ({ page }) => {
    await entrarComo(page, "auxiliar");
    await page.goto("/siniestros/nuevo");
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await page.getByLabel(/^Radicado/).fill(radicadoUnico());
    await page.getByLabel(/^Vía/).selectOption({ index: 1 });
    await page.getByLabel(/^Barrio/).selectOption({ index: 1 });
    await page.getByLabel(/^Agente/).selectOption({ index: 1 });
    await page.getByRole("button", { name: /^Siguiente/ }).click();
    await page.getByRole("button", { name: "Agregar vehículo" }).click();
    await page.getByLabel(/^Clase de vehículo/).selectOption("AUTOMOVIL");
    await page.getByRole("button", { name: /^Siguiente/ }).click();

    await page.getByRole("button", { name: "Agregar persona" }).click();
    await page.getByRole("button", { name: "Agregar persona" }).click();
    const [a, b] = [page.locator("fieldset").nth(0), page.locator("fieldset").nth(1)];
    await a.getByLabel(/^Rol/).selectOption("CONDUCTOR");
    await a.getByLabel(/^Va en/).selectOption({ index: 1 });
    // RN09: con un conductor ya asignado, la opción «Conductor» queda deshabilitada para el mismo vehículo
    await expect(b.getByLabel(/^Va en/)).toBeDisabled();                                       // sin rol, no se elige vehículo
    await expect(b.getByLabel(/^Rol/).locator('option[value="CONDUCTOR"]')).toBeEnabled();     // sin vehículo elegido aún
    await b.getByLabel(/^Rol/).selectOption("PASAJERO");
    await b.getByLabel(/^Va en/).selectOption({ index: 1 });
    await expect(b.getByLabel(/^Rol/).locator('option[value="CONDUCTOR"]')).toBeDisabled();

    // RN08: un peatón no pide vehículo
    await b.getByLabel(/^Rol/).selectOption("PEATON");
    await expect(b.getByText("Un peatón no ocupa vehículo.")).toBeVisible();
    await expect(b.getByLabel(/^Va en/)).toHaveCount(0);

    // RN07: «días» solo aparece para un fallecido y exige 0 a 30
    await expect(b.getByLabel(/^Días hasta/)).toHaveCount(0);
    await b.getByLabel(/^Estado/).selectOption("FALLECIDO");
    await expect(b.getByLabel(/^Días hasta/)).toBeVisible();
    await b.getByLabel(/^Días hasta/).fill("45");
    await page.getByRole("button", { name: /^Siguiente/ }).click();
    await expect(b.getByText(/entre 0 y 30\. Si murió después de 30 días/)).toBeVisible();
    await expect(page.getByText("Con muertos").first()).toBeVisible();   // la gravedad se actualiza en vivo
  });

  test("RN01: un radicado repetido lo rechaza la API y el mensaje aparece en el campo, en el paso correcto", async ({ page }) => {
    await entrarComo(page, "auxiliar");
    const radicado = radicadoUnico();
    await llenarAsistente(page, radicado);
    await page.getByRole("button", { name: "Registrar siniestro" }).click();
    await expect(page).toHaveURL(new RegExp(radicado));

    await llenarAsistente(page, radicado);   // el mismo radicado otra vez
    await page.getByRole("button", { name: "Registrar siniestro" }).click();
    await expect(page.getByRole("heading", { name: "Lugar y fecha" })).toBeVisible();       // la vista salta al paso con el error
    await expect(page.getByText(`El radicado ${radicado} ya está registrado`).first()).toBeVisible();
    await expect(page.getByText("Código VIAL-RN01-01")).toBeVisible();
    await expect(page.getByLabel(/^Radicado/)).toHaveAttribute("aria-invalid", "true");
  });
});

test.describe("READ · consulta y filtros", () => {
  test("el listado filtra por gravedad y la URL conserva el filtro", async ({ page }) => {
    await entrarComo(page, "analista");
    await page.goto("/siniestros");
    await page.getByLabel("Gravedad").selectOption("CON MUERTOS");
    await expect(page).toHaveURL(/gravedad=CON(%20|\+)MUERTOS/);
    const filas = page.getByRole("table").first().locator("tbody tr");
    await expect(filas.first()).toBeVisible();
    for (const t of await filas.locator("td:nth-child(5)").allTextContents()) expect(t).toContain("Con muertos");
    await page.reload();
    await expect(page.getByLabel("Gravedad")).toHaveValue("CON MUERTOS");
    await page.getByRole("button", { name: "Limpiar filtros" }).click();
    await expect(page).not.toHaveURL(/gravedad/);
  });

  test("buscar un radicado y abrir su detalle", async ({ page }) => {
    await entrarComo(page, "auditor");
    await page.goto("/siniestros");
    await page.getByPlaceholder("Buscar radicado").fill("IPAT-2026-0148");
    await expect(page).toHaveURL(/radicado=IPAT-2026-0148/);
    await page.getByRole("table").first().getByRole("link").first().click();
    await expect(page.getByText("Modo lectura").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Actualizar estado" })).toHaveCount(0);   // el auditor no modifica
  });

  test("el gráfico no miente: el final visible de cada barra coincide con su valor en el eje", async ({ page }) => {
    await entrarComo(page, "analista");
    await expect(page.getByRole("group", { name: /CARRERA 19/ })).toBeVisible();
    // Se mide el RELLENO de color (el último segmento), no el contenedor: con flex-grow < 1 el relleno queda corto y el contenedor no lo delata.
    const filas = await page.evaluate(() => {
      const t = [...document.querySelectorAll("figure [aria-hidden] > div.absolute")].map((x) => ({ n: parseFloat(x.textContent!.trim().replace(",", ".")), x: x.getBoundingClientRect().left }));
      const t0 = t.find((q) => q.n === 0)!, t1 = t.find((q) => q.n === 0.2)!;
      const porUnidad = (t1.x - t0.x) / 0.2;
      return [...document.querySelectorAll("figure ol > li")].slice(0, 6).map((li) => {
        const hijos = [...li.querySelector("div.flex.h-5")!.children] as HTMLElement[];
        const fin = hijos[hijos.length - 1]!.getBoundingClientRect().right;
        const valor = parseFloat(li.querySelector("span.font-semibold")!.textContent!.replace(",", "."));
        return { valor, finEnEje: (fin - t0.x) / porUnidad };
      });
    });
    expect(filas.length).toBeGreaterThan(3);
    for (const f of filas) expect(Math.abs(f.finEnEje - f.valor)).toBeLessThan(0.004);
  });

  test("las vías críticas coinciden con la entrega 8 y se ven como gráfico y como tabla", async ({ page }) => {
    await entrarComo(page, "analista");
    await expect(page).toHaveURL(/\/vias$/);
    await expect(page.getByRole("heading", { name: /Las 12 vías con mayor índice/ })).toBeVisible();
    await expect(page.getByRole("group", { name: /CARRERA 19/ })).toContainText("0,755");
    await page.getByRole("button", { name: "Tabla" }).click();
    // 1.237 en la base limpia de la entrega 8; las pruebas de crear de este mismo archivo ya sumaron algunos
    await expect(page.getByRole("row", { name: /CARRERA 19/ })).toContainText(/1\.2[3-9]\d/);
    await page.getByRole("button", { name: "1000", exact: true }).click();
    await expect(page).toHaveURL(/umbral=1000/);
    await expect(page.getByText(/1 vías cumplen el mínimo de 1\.000/)).toBeVisible();
  });
});

test.describe("UPDATE · un herido fallece (RN06 y RN07)", () => {
  test("la API rechaza 45 días con su mensaje; con 12 días la gravedad sube a «con muertos»", async ({ page }) => {
    await entrarComo(page, "auxiliar");
    const radicado = radicadoUnico();
    await llenarAsistente(page, radicado);
    await page.getByRole("button", { name: "Registrar siniestro" }).click();
    await expect(page).toHaveURL(new RegExp(radicado));

    await page.getByRole("button", { name: "Actualizar estado" }).first().click();
    const dlg = page.getByRole("dialog");
    await expect(dlg).toHaveCSS("text-align", "start");                              // no hereda el text-right de la celda de la tabla
    await dlg.getByLabel("Estado de la persona").selectOption("FALLECIDO");
    await expect(dlg.getByText("Con muertos")).toBeVisible();                       // vista previa de la gravedad (RN06)
    await dlg.getByLabel(/^Días hasta/).fill("45");
    await dlg.getByRole("button", { name: "Actualizar estado" }).click();
    await expect(dlg.getByRole("alert").first()).toContainText("entre 0 y 30");     // mensaje de la API en el campo
    await dlg.getByLabel(/^Días hasta/).fill("12");
    await dlg.getByRole("button", { name: "Actualizar estado" }).click();
    await expect(page.getByText(/La gravedad del siniestro es «con muertos»/)).toBeVisible();
    await expect(page.getByText("a los 12 días")).toBeVisible();
    await expect(page.getByText("Con muertos").first()).toBeVisible();
  });
});

test.describe("DELETE · integridad referencial protegida", () => {
  test("el administrador no puede borrar un siniestro con datos asociados y ve por qué", async ({ page }) => {
    await entrarComo(page, "admin");
    await page.goto("/siniestros/IPAT-2026-01480");
    await page.getByRole("button", { name: "Eliminar siniestro" }).click();
    const dlg = page.getByRole("dialog");
    await dlg.getByRole("button", { name: "Eliminar", exact: true }).click();
    await expect(dlg.getByRole("alert")).toContainText("No se puede eliminar el siniestro: tiene");
    await expect(dlg.getByRole("alert")).toContainText("asociados");
  });

  test("RN10: no se puede quitar la última hipótesis, pero sí una de dos", async ({ page }) => {
    await entrarComo(page, "auxiliar");
    const radicado = radicadoUnico();
    await llenarAsistente(page, radicado, { hipotesis: ["116", "121"] });
    await page.getByRole("button", { name: "Registrar siniestro" }).click();
    await expect(page).toHaveURL(new RegExp(radicado));
    await salir(page);

    await entrarComo(page, "admin");
    await page.goto(`/siniestros/${radicado}`);
    await page.getByRole("button", { name: /Quitar la hipótesis 121/ }).click();
    await expect(page.getByText("Hipótesis quitada")).toBeVisible();
    await page.getByRole("button", { name: /Quitar la hipótesis 116/ }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Registre al menos una hipótesis" })).toBeVisible();
  });

  test("una vía con siniestros no se elimina; un barrio nuevo sí", async ({ page }) => {
    await entrarComo(page, "admin");
    await page.goto("/catalogos?tab=vias");
    await page.getByRole("button", { name: "Eliminar CARRERA 19" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Eliminar", exact: true }).click();
    await expect(page.getByRole("dialog").getByRole("alert")).toContainText(/No se puede eliminar la vía \d+: tiene/);
    await page.getByRole("dialog").getByRole("button", { name: "Cancelar" }).click();

    await page.goto("/catalogos?tab=barrios");
    const nombre = `BARRIO E2E ${Date.now()}`;
    await page.getByRole("button", { name: "Agregar barrio" }).click();
    await page.getByRole("dialog").getByLabel("Nombre").fill("Desconocido");                 // RN04
    await page.getByRole("dialog").getByRole("button", { name: "Agregar barrio" }).click();
    await expect(page.getByRole("dialog").getByText(/No escriba «DESCONOCIDO»/)).toBeVisible();
    await page.getByRole("dialog").getByLabel("Nombre").fill(nombre);
    await page.getByRole("dialog").getByRole("button", { name: "Agregar barrio" }).click();
    await expect(page.getByText("Barrio creado")).toBeVisible();
    await page.getByPlaceholder("Buscar").fill(nombre);
    await page.getByRole("button", { name: `Eliminar ${nombre}` }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Eliminar", exact: true }).click();
    await expect(page.getByText("Barrio eliminado")).toBeVisible();
  });
});

test.describe("Intervenciones (RN11, RN12)", () => {
  test("el secretario registra, edita y el administrador elimina", async ({ page }) => {
    await entrarComo(page, "secretario");
    await expect(page).toHaveURL(/\/intervenciones$/);
    await page.getByRole("button", { name: "Registrar intervención" }).first().click();
    const dlg = page.getByRole("dialog");

    // RN12: vía o barrio, nunca ambos: es un control excluyente
    await expect(dlg.getByRole("radio", { name: "En una vía" })).toHaveAttribute("aria-checked", "true");
    await dlg.getByRole("button", { name: "Registrar intervención" }).click();
    await expect(dlg.getByText("Elija la vía donde se interviene.")).toBeVisible();
    await dlg.getByLabel("Vía").selectOption({ label: "CARRERA 19" });
    await dlg.getByLabel("Tipo de intervención").selectOption("CONTROL DE VELOCIDAD");
    await dlg.getByLabel("Descripción").fill("Reductores de velocidad frente al colegio");
    await dlg.getByLabel("Fecha de inicio").fill("2026-11-01");
    await dlg.getByLabel(/^Fecha de fin/).fill("2026-10-01");
    await dlg.getByRole("button", { name: "Registrar intervención" }).click();
    await expect(dlg.getByText("La fecha de fin no puede ser anterior a la de inicio.")).toBeVisible();   // RN12
    await dlg.getByLabel(/^Fecha de fin/).fill("");
    await dlg.getByLabel(/^Costo/).fill("-5");
    await dlg.getByRole("button", { name: "Registrar intervención" }).click();
    await expect(dlg.getByText("El costo no puede ser negativo.")).toBeVisible();                           // RN11
    await dlg.getByLabel(/^Costo/).fill("15000000");
    await dlg.getByRole("button", { name: "Registrar intervención" }).click();
    await expect(page.getByText("Intervención registrada")).toBeVisible();
    await expect(page.getByRole("row", { name: /Reductores de velocidad frente al colegio/ })).toContainText("$ 15.000.000");

    await page.getByRole("row", { name: /Reductores de velocidad frente al colegio/ }).getByRole("button", { name: /Editar/ }).click();
    await page.getByRole("dialog").getByLabel(/^Fecha de fin/).fill("2026-11-15");
    await page.getByRole("dialog").getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.getByText("Cambios guardados")).toBeVisible();
    await expect(page.getByRole("row", { name: /Reductores de velocidad frente al colegio/ })).toContainText("a 15/11/2026");
    await expect(page.getByRole("button", { name: /Eliminar la intervención/ })).toHaveCount(0);            // el secretario no elimina

    await salir(page);
    await entrarComo(page, "admin");
    await page.goto("/intervenciones");
    await page.getByRole("row", { name: /Reductores de velocidad frente al colegio/ }).getByRole("button", { name: /Eliminar/ }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Eliminar", exact: true }).click();
    await expect(page.getByText("Intervención eliminada")).toBeVisible();
  });
});
