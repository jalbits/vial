import { Esqueleto } from "@/components/ui/bloques";

export default function Cargando() {
  return (
    <div aria-busy="true" aria-label="Cargando vías críticas" className="flex flex-col gap-6">
      <Esqueleto className="h-10 w-64" /><Esqueleto className="h-5 w-96 max-w-full" />
      <div className="rounded-panel border border-linea bg-superficie p-7"><div className="flex flex-col gap-4">{Array.from({ length: 8 }, (_, i) => <Esqueleto key={i} className="h-5" />)}</div></div>
    </div>
  );
}
