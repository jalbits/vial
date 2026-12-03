import Link from "next/link";

/** Marca: una placa con la línea central de calzada. */
export function Marca({ href = "/", className = "" }: { href?: string; className?: string }) {
  return (
    <Link href={href} aria-label="VIAL, ir al inicio" className={`flex items-center gap-2.5 ${className}`}>
      <svg aria-hidden width="26" height="26" viewBox="0 0 26 26">
        <rect width="26" height="26" rx="6" fill="var(--tinta)" />
        <path d="M13 4v4.5M13 10.75v4.5M13 17.5V22" stroke="var(--lienzo)" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      <span className="font-display text-[1.65rem] font-bold leading-none tracking-wide">VIAL</span>
    </Link>
  );
}
