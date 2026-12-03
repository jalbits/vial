"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "./iconos";

interface Props {
  abierto: boolean;
  onCerrar: () => void;
  titulo: string;
  descripcion?: string;
  children: ReactNode;
  /** Botones de acción; van fijos abajo. */
  pie?: ReactNode;
  ancho?: "sm" | "md" | "lg";
}

/** Diálogo modal con <dialog> nativo: atrapa el foco, cierra con Esc y devuelve el foco a quien lo abrió. */
export function Dialogo({ abierto, onCerrar, titulo, descripcion, children, pie, ancho = "md" }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);

  const maxW = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl" }[ancho];
  return (
    <dialog ref={ref} aria-labelledby={`${id}-t`} aria-describedby={descripcion ? `${id}-d` : undefined}
      onClose={onCerrar}
      onClick={(e) => { if (e.target === ref.current) onCerrar(); }}
      className={`m-auto w-[calc(100%-2rem)] ${maxW} rounded-panel border border-linea bg-superficie p-0 text-start text-tinta shadow-[0_24px_60px_-12px_rgb(0_0_0/0.35)]`}>
      <div className="flex max-h-[85dvh] flex-col">
        <header className="flex items-start justify-between gap-4 px-6 pt-5 pb-3">
          <div>
            <h2 id={`${id}-t`} className="text-2xl">{titulo}</h2>
            {descripcion && <p id={`${id}-d`} className="mt-1 text-[15px] text-tinta-2">{descripcion}</p>}
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="-mr-2 rounded-control p-2 text-tinta-3 hover:bg-superficie-2 hover:text-tinta">
            <X aria-hidden className="size-5" />
          </button>
        </header>
        <div className="overflow-y-auto px-6 pb-4">{children}</div>
        {pie && <footer className="flex flex-wrap justify-end gap-2 border-t border-linea bg-superficie-2 px-6 py-3">{pie}</footer>}
      </div>
    </dialog>
  );
}
