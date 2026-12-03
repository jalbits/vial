"use client";
import clsx from "clsx";
import { useId, type InputHTMLAttributes, type Ref, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { CircleAlert } from "./iconos";
import { etiqueta as legible } from "@/lib/formato";

export const estiloControl = (conError?: boolean) =>
  clsx(
    "w-full rounded-control border bg-superficie px-3 text-[15px] text-tinta placeholder:text-tinta-3 transition-colors",
    "h-10 disabled:bg-superficie-2 disabled:text-tinta-3",
    conError ? "border-peligro ring-1 ring-peligro" : "border-linea-fuerte hover:border-tinta-3 focus-visible:border-foco",
  );

interface CampoProps {
  etiqueta: string;
  ayuda?: ReactNode;
  error?: string | undefined;
  /** Se marca lo opcional, que es lo menos frecuente: un campo sin marca es obligatorio. */
  opcional?: boolean;
  className?: string;
  /** Recibe los atributos de accesibilidad para pegarlos al control. */
  children: (a: { id: string; "aria-invalid": boolean | undefined; "aria-describedby": string | undefined }) => ReactNode;
}

/** Etiqueta + control + ayuda + error. El mensaje de error explica la regla y cómo corregir, y se anuncia a lectores de pantalla. */
export function Campo({ etiqueta, ayuda, error, opcional, className, children }: CampoProps) {
  const id = useId();
  const idMsg = `${id}-m`;
  return (
    <div className={clsx("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium text-tinta">
        {etiqueta}
        {opcional && <span className="text-tinta-3 font-normal"> (opcional)</span>}
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": error || ayuda ? idMsg : undefined })}
      {error ? (
        <p id={idMsg} role="alert" className="flex items-start gap-1.5 text-sm text-peligro">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
          <span>{error}</span>
        </p>
      ) : ayuda ? (
        <p id={idMsg} className="text-sm text-tinta-3">{ayuda}</p>
      ) : null}
    </div>
  );
}

export function Entrada({ error, className, ...p }: InputHTMLAttributes<HTMLInputElement> & { error?: boolean; ref?: Ref<HTMLInputElement> }) {
  return <input {...p} className={clsx(estiloControl(error), className)} />;
}

export function AreaTexto({ error, className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: boolean }) {
  return <textarea {...p} className={clsx(estiloControl(error), "h-auto min-h-20 py-2", className)} />;
}

interface SeleccionProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  error?: boolean;
  opciones: readonly (string | { valor: string | number; texto: string; deshabilitada?: boolean })[];
  vacio?: string;
}

/** Lista cerrada: el valor inválido no se puede escribir (RN03). Los valores IPAT se muestran legibles. */
export function Seleccion({ error, opciones, vacio, className, ...p }: SeleccionProps) {
  return (
    <select {...p} className={clsx(estiloControl(error), "appearance-none bg-no-repeat pr-9", className)}
      style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%2369717a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E\")", backgroundPosition: "right 0.75rem center" }}>
      {vacio !== undefined && <option value="">{vacio}</option>}
      {opciones.map((o) => {
        const valor = typeof o === "string" ? o : o.valor;
        const texto = typeof o === "string" ? legible(o) : o.texto;
        const deshabilitada = typeof o === "string" ? false : !!o.deshabilitada;
        return <option key={valor} value={valor} disabled={deshabilitada}>{texto}</option>;
      })}
    </select>
  );
}
