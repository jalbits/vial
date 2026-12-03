import {
  ChartNoAxesColumn, CircleAlert, CircleCheck, ClipboardList, Construction, FilePlus2, Info, Library, LogOut, PenLine, Plus,
  Route, ScanEye, Search, ShieldCheck, Stamp, Trash2, Users, X, ChevronLeft, ChevronRight, ChevronDown, Pencil, Eye, Lock, Minus, ArrowLeft, Check, SlidersHorizontal,
} from "lucide-react";
import type { RolPlaca, Destino } from "@/lib/roles";

export { CircleAlert, CircleCheck, Info, LogOut, Plus, Search, Trash2, X, ChevronLeft, ChevronRight, ChevronDown, Pencil, Eye, Lock, Minus, ArrowLeft, Check, SlidersHorizontal };

const ROL = { auxiliar: PenLine, analista: ChartNoAxesColumn, secretario: Stamp, auditor: ScanEye, admin: ShieldCheck, ciudadania: Users } as const;
const DESTINO = { siniestros: ClipboardList, registrar: FilePlus2, vias: Route, intervenciones: Construction, catalogos: Library } as const;

export function IconoRol({ rol, className }: { rol: RolPlaca; className?: string }) {
  const I = ROL[rol];
  return <I aria-hidden className={className} strokeWidth={1.75} />;
}
export function IconoDestino({ icono, className }: { icono: Destino["icono"]; className?: string }) {
  const I = DESTINO[icono];
  return <I aria-hidden className={className} strokeWidth={1.75} />;
}
