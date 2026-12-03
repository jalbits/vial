import { Esqueleto } from "@/components/ui/bloques";

export default function Cargando() {
  return (
    <div aria-busy="true" aria-label="Cargando siniestros" className="flex flex-col gap-4">
      <Esqueleto className="h-10 w-56" /><Esqueleto className="h-5 w-96 max-w-full" /><Esqueleto className="mt-3 h-28 w-full" />
    </div>
  );
}
