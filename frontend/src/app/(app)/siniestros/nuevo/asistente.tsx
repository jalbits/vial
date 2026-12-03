"use client";
import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Alerta, Panel } from "@/components/ui/bloques";
import { Boton } from "@/components/ui/boton";
import { Check, ChevronLeft, ChevronRight } from "@/components/ui/iconos";
import { MedidorGravedad } from "@/components/ui/insignias";
import { useToast } from "@/components/ui/toast";
import type { Problema } from "@/lib/tipos";
import { registrarSiniestro } from "../acciones";
import { BORRADOR_VACIO, PASOS, construirCuerpo, erroresDeProblema, gravedadDelBorrador, pasoDeCampo, validarPaso, validarTodo, type Borrador, type Errores } from "./estado";
import { PasoHipotesis, PasoLugar, PasoPersonas, PasoVehiculos, type Catalogos } from "./pasos";
import { PasoRevision } from "./revision";

const CLAVE_BORRADOR = "vial-borrador-siniestro";
const SUBTITULOS = [
  "Dónde y cuándo ocurrió, y quién atendió.",
  "Los vehículos que participaron. Puede no haber ninguno.",
  "Quiénes participaron, y en qué estado quedaron. Sin nombre ni documento.",
  "Por qué ocurrió, con los códigos oficiales del IPAT.",
  "Confirme los datos antes de registrar.",
];

/** El avance es la línea central de la calzada: discontinua donde falta recorrer, continua donde ya se pasó. */
function Avance({ actual, alcanzado, ir }: { actual: number; alcanzado: number; ir: (n: number) => void }) {
  return (
    <ol className="flex flex-col">
      {PASOS.map((nombre, i) => {
        const hecho = i < actual;
        const esActual = i === actual;
        const puedeIr = i <= alcanzado;
        return (
          <li key={nombre} className="relative pb-7 pl-11 last:pb-0">
            {i < PASOS.length - 1 && <span aria-hidden className={clsx("absolute top-8 bottom-0 left-[15px] w-0.5", hecho ? "bg-rol" : "calzada-v")} />}
            <button type="button" disabled={!puedeIr} onClick={() => ir(i)} aria-current={esActual ? "step" : undefined}
              className={clsx("group flex min-h-8 items-center text-left text-[15px]", esActual ? "font-semibold text-tinta" : puedeIr ? "text-tinta-2 hover:text-tinta" : "cursor-not-allowed text-tinta-3")}>
              <span aria-hidden className={clsx("absolute top-0 left-0 grid size-8 place-items-center rounded-full border-2 text-sm font-semibold transition-colors",
                esActual ? "border-rol bg-rol text-rol-tinta" : hecho ? "border-rol bg-superficie text-tinta" : "border-linea-fuerte bg-superficie text-tinta-3")}>
                {hecho ? <Check className="size-4" strokeWidth={3} /> : i + 1}
              </span>
              {nombre}
              <span className="sr-only">{hecho ? ", completado" : esActual ? ", paso actual" : ""}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export function AsistenteRegistro({ catalogos }: { catalogos: Catalogos }) {
  const router = useRouter();
  const toast = useToast();
  const [b, setB] = useState<Borrador>(BORRADOR_VACIO);
  const [paso, setPaso] = useState(0);
  const [alcanzado, setAlcanzado] = useState(0);
  const [intentados, setIntentados] = useState<Set<number>>(new Set());
  const [delServidor, setDelServidor] = useState<Errores>({});
  const [rechazo, setRechazo] = useState<Problema | null>(null);
  const [enviando, empezar] = useTransition();
  const [listo, setListo] = useState(false);
  const cabecera = useRef<HTMLHeadingElement>(null);

  // El borrador sobrevive a una recarga accidental (solo en esta pestaña) y se borra al registrar.
  useEffect(() => {
    try {
      const g = sessionStorage.getItem(CLAVE_BORRADOR);

      // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage no existe en el servidor: se lee tras montar para no desajustar la hidratación
      if (g) { const { b: gb, paso: gp, alcanzado: ga } = JSON.parse(g); setB({ ...BORRADOR_VACIO, ...gb }); setPaso(gp ?? 0); setAlcanzado(ga ?? 0); }
    } catch { /* sin almacenamiento: se trabaja sin borrador */ }
    setListo(true);
  }, []);
  useEffect(() => {
    if (!listo) return;
    try { sessionStorage.setItem(CLAVE_BORRADOR, JSON.stringify({ b, paso, alcanzado })); } catch { /* ignorar */ }
  }, [b, paso, alcanzado, listo]);

  const cambiar = (parche: Partial<Borrador>) => {
    setB((x) => ({ ...x, ...parche }));
    // Si la persona corrige un campo, el rechazo del servidor sobre ese campo deja de mostrarse.
    const claves = Object.keys(parche);
    if (claves.length) setDelServidor((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !claves.some((c) => k === c || k.startsWith(`${c}.`) || (c === "latitud" && k === "longitud")))));
    setRechazo(null);
  };

  // Errores visibles: los del servidor, y los preventivos solo de los pasos que ya se intentó cerrar.
  const errores: Errores = useMemo(() => {
    const vivos: Errores = {};
    for (const p of intentados) Object.assign(vivos, validarPaso(p, b));
    return { ...vivos, ...delServidor };
  }, [b, intentados, delServidor]);

  function irA(n: number) { setPaso(n); requestAnimationFrame(() => cabecera.current?.focus()); }

  function enfocarPrimerError() {
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  }

  function siguiente() {
    const e = validarPaso(paso, b);
    setIntentados((s) => new Set(s).add(paso));
    if (Object.keys(e).length) { enfocarPrimerError(); return; }
    setAlcanzado((a) => Math.max(a, paso + 1));
    irA(paso + 1);
  }

  function registrar() {
    const todos = validarTodo(b);
    if (Object.keys(todos).length) {
      setIntentados(new Set([0, 1, 2, 3]));
      const primero = Math.min(...Object.keys(todos).map(pasoDeCampo));
      irA(primero);
      enfocarPrimerError();
      toast.error("Falta completar datos. Revise los campos marcados.");
      return;
    }
    empezar(async () => {
      const r = await registrarSiniestro(construirCuerpo(b));
      if (r.ok) {
        try { sessionStorage.removeItem(CLAVE_BORRADOR); } catch { /* ignorar */ }
        toast.exito("Siniestro registrado");
        router.push(`/siniestros/${encodeURIComponent(r.datos.radicado)}`);
        return;
      }
      // Rechazo de la API: cada mensaje va al campo que falló y la vista salta al primer paso con error.
      const campos = erroresDeProblema(r.problema);
      setDelServidor(campos);
      setRechazo(r.problema);
      const pasos = Object.keys(campos).map(pasoDeCampo);
      irA(pasos.length ? Math.min(...pasos) : 4);
      if (pasos.length) setIntentados((s) => new Set([...s, ...pasos]));
      toast.error(r.problema.estado >= 500 || r.problema.estado === 503 ? r.problema.detalle : "El servidor no aceptó el registro. Revise los campos marcados.");
      enfocarPrimerError();
    });
  }

  const esUltimo = paso === PASOS.length - 1;
  const gravedad = gravedadDelBorrador(b);

  return (
    <div className="grid gap-6 lg:grid-cols-[17rem_1fr] lg:gap-10">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        {/* Móvil: un resumen compacto del avance. Escritorio: la línea de calzada vertical. */}
        <div className="lg:hidden">
          <p className="text-sm text-tinta-2">Paso {paso + 1} de {PASOS.length}</p>
          <div aria-hidden className="mt-2 flex gap-1">{PASOS.map((p, i) => <span key={p} className={clsx("h-1 flex-1 rounded-full", i <= paso ? "bg-rol" : "bg-linea")} />)}</div>
        </div>
        <nav aria-label="Pasos del registro" className="hidden lg:block"><Avance actual={paso} alcanzado={alcanzado} ir={irA} /></nav>
        <div className="mt-6 hidden rounded-control border border-linea bg-superficie p-3 lg:block">
          <p className="text-sm text-tinta-3">Gravedad calculada</p>
          <MedidorGravedad gravedad={gravedad} className="mt-1" />
          <p className="mt-2 text-sm text-tinta-3">{b.personas.length} personas, {b.vehiculos.length} vehículos, {b.hipotesis.length} hipótesis</p>
        </div>
      </aside>

      <Panel className="p-5 md:p-7">
        <header className="mb-6">
          <h2 ref={cabecera} tabIndex={-1} className="text-3xl outline-none">{PASOS[paso]}</h2>
          <p className="mt-1 text-tinta-2">{SUBTITULOS[paso]}</p>
        </header>

        {rechazo && (
          <Alerta titulo={rechazo.titulo} className="mb-6">
            {rechazo.detalle} <span className="mt-1 block text-sm text-tinta-3">Código {rechazo.codigo}</span>
          </Alerta>
        )}

        {paso === 0 && <PasoLugar b={b} cambiar={cambiar} errores={errores} catalogos={catalogos} />}
        {paso === 1 && <PasoVehiculos b={b} cambiar={cambiar} errores={errores} />}
        {paso === 2 && <PasoPersonas b={b} cambiar={cambiar} errores={errores} />}
        {paso === 3 && <PasoHipotesis b={b} cambiar={cambiar} errores={errores} catalogos={catalogos} />}
        {paso === 4 && <PasoRevision b={b} catalogos={catalogos} />}

        <footer className="mt-8 flex items-center justify-between gap-3 border-t border-linea pt-5">
          <Boton variante="fantasma" icono={<ChevronLeft aria-hidden className="size-4" />} onClick={() => irA(paso - 1)} className={clsx(paso === 0 && "invisible")}>Atrás</Boton>
          {esUltimo
            ? <Boton variante="primario" cargando={enviando} onClick={registrar}>Registrar siniestro</Boton>
            : <Boton variante="primario" onClick={siguiente}>Siguiente<ChevronRight aria-hidden className="size-4" /></Boton>}
        </footer>
      </Panel>
    </div>
  );
}
