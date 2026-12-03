import { redirect } from "next/navigation";
import { Marca } from "@/components/marca";
import { PestanaNav } from "@/components/nav-pestana";
import { Boton } from "@/components/ui/boton";
import { LogOut } from "@/components/ui/iconos";
import { Placa } from "@/components/ui/placa";
import { ProveedorToast } from "@/components/ui/toast";
import { ROLES } from "@/lib/roles";
import { leerSesion } from "@/lib/sesion";
import { salir } from "../acciones/sesion";

/**
 * Marco de la aplicación. data-rol tiñe TODO el espacio de trabajo con el color del rol (placa, pestaña activa,
 * botón principal). Arriba se navega en escritorio; abajo, en el móvil. Cada rol solo ve sus destinos.
 */
export default async function MarcoApp({ children }: { children: React.ReactNode }) {
  const sesion = await leerSesion();
  if (!sesion) redirect("/entrar");
  const info = ROLES[sesion.rol];

  return (
    <ProveedorToast>
      <div data-rol={sesion.rol} className="min-h-dvh pb-20 md:pb-0">
        <header className="sticky top-0 z-30 border-b border-linea bg-superficie/92 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 md:gap-8 md:px-8">
            <Marca href={info.inicio} className="py-3" />
            <nav aria-label="Principal" className="-mb-px hidden items-center md:flex">
              {info.nav.map((d) => <PestanaNav key={d.href} destino={d} variante="arriba" />)}
            </nav>
            <div className="ml-auto flex items-center gap-2">
              <Placa rol={sesion.rol} compacta>
                <span className="hidden sm:inline">{info.nombre}</span>
                <span className="sr-only sm:hidden">{info.nombre}</span>
              </Placa>
              <form action={salir}>
                <Boton type="submit" variante="fantasma" tamano="sm" icono={<LogOut aria-hidden className="size-4" />} title="Cerrar sesión y cambiar de rol">
                  <span className="hidden lg:inline">Cambiar de rol</span>
                  <span className="sr-only lg:hidden">Cambiar de rol</span>
                </Boton>
              </form>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">{children}</main>

        <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-linea bg-superficie md:hidden">
          {info.nav.map((d) => <PestanaNav key={d.href} destino={d} variante="abajo" />)}
        </nav>
      </div>
    </ProveedorToast>
  );
}
