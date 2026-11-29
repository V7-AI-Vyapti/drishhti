import type { Metadata } from "next";
import {
  Bricolage_Grotesque,
  Noto_Sans,
  Noto_Sans_Telugu,
} from "next/font/google";
import { AppProviders } from "@/components/AppProviders";
import "./globals.css";

const notoSans = Noto_Sans({
  variable: "--font-noto-sans",
  subsets: ["latin", "devanagari"],
  weight: ["400", "500", "600", "700"],
});

// Noto Sans has no Telugu glyphs, so this sits behind it in the font stack.
// Not preloaded: the browser fetches it only once Telugu text is on screen.
const notoSansTelugu = Noto_Sans_Telugu({
  variable: "--font-noto-sans-telugu",
  subsets: ["telugu"],
  weight: ["400", "500", "600", "700"],
  preload: false,
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Vriddhi — Skills and jobs for labour",
  description:
    "Vriddhi helps labourers build skills, find better work, and grow with a simple mobile login.",
};

const themeInitScript = `
(() => {
  try {
    const stored = localStorage.getItem("vridhi-theme");
    const theme =
      stored === "light" || stored === "dark"
        ? stored
        : window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
  } catch (_) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="hi"
      suppressHydrationWarning
      className={`${notoSans.variable} ${notoSansTelugu.variable} ${bricolage.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
