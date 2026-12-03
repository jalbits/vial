import { Esqueleto } from "@/components/ui/bloques";

export default function Cargando() {
  return (
    <div aria-busy="true" aria-label="Cargando intervenciones" className="flex flex-col gap-4">
      <Esqueleto className="h-10 w-64" /><Esqueleto className="h-10 w-full max-w-2xl" />
      <div className="divide-y divide-linea rounded-panel border border-linea bg-superficie">{Array.from({ length: 7 }, (_, i) => <div key={i} className="flex gap-6 px-5 py-4"><Esqueleto className="h-5 w-48" /><Esqueleto className="h-5 flex-1" /><Esqueleto className="h-5 w-28" /></div>)}</div>
    </div>
  );
}
