"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/i18n/context";
import { formatPhone, phoneKey } from "@/lib/phone";
import { DUMMY_OTP } from "@/lib/session";
import { useSession } from "@/lib/use-session";

const unsplash = (id: string, width: number) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=80`;

const PANEL_PHOTO = unsplash("1589939705384-5185137a7f0f", 2000);

/* Welder, electrician, site crew — shown as small tiles over the main photo */
const TRADE_PHOTOS = [
  unsplash("1504328345606-18bbc8c9d7d1", 480),
  unsplash("1621905251189-08b45d6a269e", 480),
  unsplash("1541888946425-d81bb19240f5", 480),
];

const OTP_LENGTH = DUMMY_OTP.length;

export function LoginPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const session = useSession("login");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [editingPhone, setEditingPhone] = useState(false);
  const [phone, setPhone] = useState("");
  const [digits, setDigits] = useState<string[]>(() => Array(OTP_LENGTH).fill(""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (editingPhone || session.status !== "pending") return;
    setPhone(phoneKey(session.phone));
    setStep("otp");
  }, [editingPhone, session]);

  useEffect(() => {
    if (step === "otp") inputs.current[0]?.focus();
  }, [step]);

  async function onSubmitPhone(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
    });
    if (!response.ok) {
      setError(t.loginError);
      setBusy(false);
      return;
    }
    setDigits(Array(OTP_LENGTH).fill(""));
    setEditingPhone(false);
    setBusy(false);
    setStep("otp");
  }

  function writeDigits(next: string[], focusIndex: number) {
    setDigits(next);
    setError("");
    inputs.current[focusIndex]?.focus();
  }

  function onOtpChange(index: number, raw: string) {
    const cleaned = raw.replace(/\D/g, "");
    if (cleaned.length > 1) {
      const next = [...digits];
      cleaned
        .slice(0, OTP_LENGTH - index)
        .split("")
        .forEach((char, offset) => {
          next[index + offset] = char;
        });
      writeDigits(next, Math.min(index + cleaned.length, OTP_LENGTH - 1));
      return;
    }
    const next = [...digits];
    next[index] = cleaned;
    writeDigits(next, cleaned ? Math.min(index + 1, OTP_LENGTH - 1) : index);
  }

  function onOtpKeyDown(index: number, key: string) {
    if (key === "Backspace" && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = "";
      writeDigits(next, index - 1);
    }
  }

  async function onSubmitOtp(event: React.FormEvent) {
    event.preventDefault();
    const otp = digits.join("");
    if (otp.length !== OTP_LENGTH) {
      setError(t.verifyInvalid);
      return;
    }
    setBusy(true);
    setError("");
    const response = await fetch("/api/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ otp }),
    });
    if (!response.ok) {
      setError(t.verifyInvalid);
      setBusy(false);
      return;
    }
    router.push("/dashboard");
  }

  function changeNumber() {
    setEditingPhone(true);
    setStep("phone");
    setDigits(Array(OTP_LENGTH).fill(""));
    setError("");
    setBusy(false);
  }

  return (
    // Two edge-to-edge halves filling the screen below the header (4.25rem + 1px border)
    <div className="grid min-h-[calc(100dvh-4.25rem-1px)] grid-rows-[auto_1fr] lg:grid-cols-2 lg:grid-rows-1">
      {/* Left half: labour photos with the pitch over them */}
      <section className="relative isolate flex min-h-[13rem] overflow-hidden bg-[#0f172a] text-white sm:min-h-[24rem]">
        <Image
          src={PANEL_PHOTO}
          alt=""
          fill
          preload
          className="-z-10 object-cover object-[70%_center] saturate-[0.85]"
          sizes="(max-width: 1023px) 100vw, 50vw"
        />
        {/* Darker on the left and bottom, where the text sits; the worker stays clear on the right */}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0b1120]/85 via-[#0b1120]/50 to-[#0b1120]/10" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0b1120]/85 via-[#0b1120]/35 to-[#0b1120]/25" />

        {/* One text column, centred in the half exactly like the form on the right */}
        <div className="flex w-full items-center justify-center px-5 py-8 sm:px-8 sm:py-12 lg:px-12">
          <div className="animate-fade-up w-full max-w-md">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#0b1120]/45 px-3.5 py-1.5 text-sm font-semibold text-white backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-[#5eead4]" />
              {t.heroEyebrow}
            </p>

            <p className="mt-5 font-display text-3xl leading-[1.2] font-extrabold tracking-tight whitespace-pre-line text-white sm:text-5xl sm:leading-[1.15]">
              {t.heroTitle}
            </p>
            <p className="mt-4 hidden text-base leading-relaxed text-pretty text-slate-200/90 sm:block lg:text-lg">
              {t.heroBody}
            </p>

            <div className="mt-8 hidden grid-cols-3 gap-3 sm:grid">
              {TRADE_PHOTOS.map((src) => (
                <div
                  key={src}
                  className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/20 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]"
                >
                  <Image
                    src={src}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="150px"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Right half: phone login, then OTP in the same column */}
      <section className="section-glow flex items-start justify-center bg-surface px-5 py-10 sm:px-8 sm:py-14 lg:items-center lg:px-12">
        <div className="animate-fade-up-delay w-full max-w-md">
          {step === "phone" ? (
            <>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal">
                {t.loginEyebrow}
              </p>
              <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground lg:text-4xl lg:leading-[1.2]">
                {t.loginTitle}
              </h1>
              <p className="mt-3 text-base leading-relaxed text-muted lg:text-lg">
                {t.loginBody}
              </p>

              <form className="mt-8 space-y-5" onSubmit={onSubmitPhone}>
                <label className="block">
                  <span className="text-sm font-medium text-foreground">
                    {t.loginPhoneLabel}
                  </span>
                  <div className="mt-2 flex overflow-hidden rounded-2xl border border-border bg-background focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
                    <span className="flex items-center border-r border-border bg-surface-muted px-4 text-base font-semibold text-muted">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      maxLength={10}
                      value={phone}
                      onChange={(e) =>
                        setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                      }
                      placeholder={t.loginPhonePlaceholder}
                      className="w-full bg-transparent px-4 py-4 text-lg text-foreground outline-none placeholder:text-muted/70"
                    />
                  </div>
                </label>

                {error ? <p className="text-sm font-medium text-danger">{error}</p> : null}

                <button
                  type="submit"
                  className="bg-brand w-full rounded-full px-5 py-4 text-base font-semibold text-white shadow-[var(--cta-shadow)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:brightness-100"
                  disabled={phone.length !== 10 || busy}
                >
                  {busy ? t.loginSending : t.loginContinue}
                </button>
              </form>

              <p className="mt-4 text-sm text-muted">{t.loginNote}</p>

              <Link
                href="/"
                className="mt-8 inline-flex text-sm font-semibold text-primary hover:underline"
              >
                ← {t.loginBack}
              </Link>
            </>
          ) : (
            <>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal">
                {t.verifyEyebrow}
              </p>
              <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground lg:text-4xl lg:leading-[1.2]">
                {t.verifyTitle}
              </h1>
              <p className="mt-3 text-base leading-relaxed text-muted lg:text-lg">
                {t.verifyBody}
              </p>

              <form className="mt-8 space-y-5" onSubmit={onSubmitOtp}>
                <p className="text-sm text-muted">
                  {t.verifySentTo}{" "}
                  <span className="font-semibold text-foreground">
                    {formatPhone(phone)}
                  </span>
                </p>

                <div className="flex justify-between gap-2">
                  {digits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(node) => {
                        inputs.current[index] = node;
                      }}
                      value={digit}
                      inputMode="numeric"
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      aria-label={`${t.verifyTitle} ${index + 1}`}
                      maxLength={OTP_LENGTH}
                      onChange={(event) => onOtpChange(index, event.target.value)}
                      onKeyDown={(event) => onOtpKeyDown(index, event.key)}
                      className="h-14 w-full rounded-2xl border border-border bg-background text-center text-xl font-semibold text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  ))}
                </div>

                <p className="inline-flex items-center gap-2 rounded-full bg-teal-soft px-3 py-1 text-sm font-semibold text-teal">
                  {t.verifyDemoHint}
                  <span className="font-mono tracking-widest">{DUMMY_OTP}</span>
                </p>

                {error ? <p className="text-sm font-medium text-danger">{error}</p> : null}

                <button
                  type="submit"
                  disabled={busy || digits.join("").length !== OTP_LENGTH}
                  className="bg-brand w-full rounded-full px-5 py-4 text-base font-semibold text-white shadow-[var(--cta-shadow)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:brightness-100"
                >
                  {busy ? t.verifyChecking : t.verifySubmit}
                </button>
              </form>

              <button
                type="button"
                onClick={changeNumber}
                className="mt-8 inline-flex text-sm font-semibold text-primary hover:underline"
              >
                ← {t.verifyBack}
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
