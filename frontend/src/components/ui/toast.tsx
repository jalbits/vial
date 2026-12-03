"use client";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import clsx from "clsx";
import { CircleAlert, CircleCheck, X } from "./iconos";

interface Aviso { id: number; tipo: "exito" | "error"; texto: string }
const Contexto = createContext<{ exito: (t: string) => void; error: (t: string) => void } | null>(null);

export function useToast() {
  const c = useContext(Contexto);
  if (!c) throw new Error("useToast debe usarse dentro de <ProveedorToast>");
  return c;
}

/** Avisos breves que confirman una acción con el mismo verbo del botón ("Registrar" → "Siniestro registrado"). */
export function ProveedorToast({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const quitar = useCallback((id: number) => setAvisos((a) => a.filter((x) => x.id !== id)), []);
  const agregar = useCallback((tipo: Aviso["tipo"], texto: string) => {
    const id = Date.now() + Math.random();
    setAvisos((a) => [...a, { id, tipo, texto }]);
    setTimeout(() => quitar(id), tipo === "error" ? 8000 : 4500);
  }, [quitar]);
  const api = useMemo(() => ({ exito: (t: string) => agregar("exito", t), error: (t: string) => agregar("error", t) }), [agregar]);

  return (
    <Contexto value={api}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6">
        {avisos.map((a) => (
          <div key={a.id} role={a.tipo === "error" ? "alert" : "status"}
            className={clsx("pointer-events-auto flex max-w-md items-start gap-3 rounded-control border bg-superficie px-4 py-3 text-[15px] shadow-lg",
              a.tipo === "error" ? "border-peligro" : "border-linea-fuerte")}>
            {a.tipo === "error" ? <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-peligro" /> : <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-exito" />}
            <span>{a.texto}</span>
            <button type="button" onClick={() => quitar(a.id)} aria-label="Cerrar aviso" className="-mr-1 ml-1 rounded p-0.5 text-tinta-3 hover:text-tinta"><X aria-hidden className="size-4" /></button>
          </div>
        ))}
      </div>
    </Contexto>
  );
}
