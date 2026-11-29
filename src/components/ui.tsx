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
      className={`bg-brand inline-flex items-center justify-center rounded-full px-6 py-3.5 text-base font-semibold text-white shadow-[var(--cta-shadow)] transition hover:-translate-y-0.5 hover:brightness-110 ${className}`}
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
      className={`inline-flex items-center justify-center rounded-full border border-white/25 bg-white/10 px-6 py-3.5 text-base font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 ${className}`}
    >
      {children}
    </Link>
  );
}
