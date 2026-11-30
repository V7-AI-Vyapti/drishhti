import Link from "next/link";

export function PrimaryButton({
  href,
  children,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`bg-brand inline-flex items-center justify-center rounded-full px-6 py-3.5 text-base font-semibold text-white shadow-[0_10px_24px_-12px_rgba(29,78,216,0.9)] transition hover:-translate-y-0.5 hover:brightness-110 ${className}`}
    >
      {children}
    </Link>
  );
}

export function SecondaryButton({
  href,
  children,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center rounded-full border border-slate-300 bg-white/80 px-6 py-3.5 text-base font-semibold text-slate-800 shadow-sm backdrop-blur-sm transition hover:bg-white ${className}`}
    >
      {children}
    </Link>
  );
}
