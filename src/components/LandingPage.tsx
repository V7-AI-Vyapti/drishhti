"use client";

import Image from "next/image";
import Link from "next/link";
import { PrimaryButton, SecondaryButton } from "@/components/ui";
import { useLanguage } from "@/lib/i18n/context";

export function LandingPage() {
  const { t, locale } = useLanguage();

  const heroSteps = [t.heroStep1, t.heroStep2, t.heroStep3];

  const steps = [
    { title: t.step1Title, body: t.step1Body, n: "01" },
    { title: t.step2Title, body: t.step2Body, n: "02" },
    { title: t.step3Title, body: t.step3Body, n: "03" },
  ];

  const values = [t.value1, t.value2, t.value3];

  return (
    <div>
      {/* Pulled up under the sticky header so the header sits on the hero itself */}
      <section className="hero-bg relative isolate -mt-[4.25rem] overflow-hidden text-slate-900">
        <Image
          src="https://images.unsplash.com/photo-1531834685032-c34bf0d84c77?auto=format&fit=crop&w=2400&q=80"
          alt=""
          fill
          priority
          className="hero-photo object-cover object-[82%_32%]"
          sizes="100vw"
        />
        <div className="hero-tint absolute inset-0 max-lg:hidden" />
        <div
          className="absolute inset-0 lg:hidden"
          style={{
            background:
              "linear-gradient(180deg, #f8fafc 0%, #f8fafc 70%, rgba(248,250,252,0.72) 86%, rgba(248,250,252,0.15) 100%)",
          }}
        />
        <div className="hero-scrim absolute inset-0" />

        <div className="relative z-10 mx-auto grid min-h-dvh max-w-6xl items-center gap-12 px-4 pt-[8.25rem] pb-16 sm:px-6 sm:pt-[9.25rem] sm:pb-20 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="max-w-2xl rounded-[2rem] bg-white px-6 py-8 shadow-[0_24px_60px_-36px_rgba(15,23,42,0.45)] ring-1 ring-slate-200/80 sm:px-8 sm:py-10">
            <p className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/80 px-3.5 py-1.5 text-sm font-semibold text-slate-700 shadow-sm backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-teal" />
              {t.heroEyebrow}
            </p>

            <h1 className="animate-rise-in mt-6 font-display text-5xl leading-[1.12] font-extrabold tracking-tight text-slate-900 sm:text-6xl lg:text-7xl">
              {t.brand}
            </h1>

            <p
              className={`animate-fade-up-delay mt-4 max-w-lg pb-1 text-2xl leading-snug font-bold text-[#1e40af] sm:text-3xl ${
                locale === "en" ? "font-display" : "font-sans"
              }`}
            >
              {t.heroTitle.split("\n").join(" ")}
            </p>

            <p className="animate-fade-up-delay mt-5 max-w-xl text-lg leading-relaxed font-medium text-slate-800">
              {t.heroBody}
            </p>

            <div className="animate-fade-up-delay mt-9 flex flex-wrap gap-3">
              <PrimaryButton href="/login">{t.heroCta}</PrimaryButton>
              <SecondaryButton href="#how">{t.heroSecondary}</SecondaryButton>
            </div>
          </div>

          <div className="animate-fade-up-delay hidden lg:block">
            <div className="rounded-[2rem] border border-white bg-white p-7 shadow-[0_30px_80px_-36px_rgba(15,23,42,0.35)]">
              <p className="text-sm font-semibold text-[#0f766e]">
                {t.heroPanelTitle}
              </p>
              <ol className="mt-6 space-y-3">
                {heroSteps.map((step, i) => (
                  <li
                    key={step}
                    className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5"
                  >
                    <span className="bg-brand flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white">
                      {i + 1}
                    </span>
                    <span className="text-base leading-snug font-medium text-slate-800">
                      {step}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      <section id="how" className="section-glow scroll-mt-24">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-[0.14em] text-teal uppercase">
              {t.howEyebrow}
            </p>
            <h2 className="mt-3 font-display text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-5xl sm:leading-[1.15]">
              {t.howTitle}
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-muted">
              {t.howBody}
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-3">
            {steps.map((step) => (
              <div
                key={step.n}
                className="rounded-3xl border border-border bg-surface-elevated p-6 shadow-[var(--card-shadow)] transition duration-300 hover:-translate-y-1 hover:border-primary/50 sm:p-7"
              >
                <div className="bg-brand flex h-12 w-12 items-center justify-center rounded-2xl font-display text-base font-bold text-white shadow-[var(--cta-shadow)]">
                  {step.n}
                </div>
                <h3 className="mt-5 font-display text-xl font-bold text-foreground">
                  {step.title}
                </h3>
                <p className="mt-2 text-base leading-relaxed text-muted">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-surface">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[0.95fr_1.05fr] lg:items-center lg:gap-14">
          <div>
            <p className="text-sm font-semibold tracking-[0.14em] text-teal uppercase">
              {t.valueEyebrow}
            </p>
            <h2 className="mt-3 font-display text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-5xl sm:leading-[1.15]">
              {t.valueTitle}
            </h2>
            <ul className="mt-8 space-y-4">
              {values.map((item) => (
                <li key={item} className="flex items-start gap-4">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-soft text-teal">
                    <CheckIcon />
                  </span>
                  <span className="pt-0.5 text-lg leading-snug text-foreground">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative min-h-[300px] overflow-hidden rounded-[2rem] border border-border shadow-[var(--card-shadow)] sm:min-h-[420px]">
            <Image
              src="https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1600&q=80"
              alt=""
              fill
              className="object-cover saturate-[0.8]"
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0f172a]/90 via-[#172554]/25 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
              <p className="font-display text-4xl font-bold text-white">वृद्धि</p>
              <p className="mt-1 text-white/75">Vriddhi · skill → work</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="bg-brand-panel relative overflow-hidden rounded-[2rem] px-6 py-12 shadow-[var(--cta-shadow)] sm:px-12 sm:py-16">
          <div
            aria-hidden
            className="absolute -top-24 -right-16 h-72 w-72 rounded-full bg-white/15 blur-3xl"
          />
          <div className="relative flex flex-col items-start gap-8 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl leading-tight font-bold tracking-tight text-white sm:text-5xl sm:leading-[1.15]">
                {t.ctaTitle}
              </h2>
              <p className="mt-3 text-lg text-white/85">{t.ctaBody}</p>
            </div>
            <Link
              href="/login"
              className="inline-flex shrink-0 items-center justify-center rounded-full bg-white px-7 py-3.5 text-base font-semibold text-[#1d4ed8] shadow-[0_14px_30px_-14px_rgba(15,23,42,0.6)] transition hover:-translate-y-0.5 hover:bg-[#eff6ff]"
            >
              {t.ctaButton}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}
