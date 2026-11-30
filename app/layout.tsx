import { Suspense } from "react";
import type { Metadata } from "next";
import { Source_Sans_3 } from "next/font/google";
import { Toaster } from "sonner";
import { NavigationProgress } from "@/components/ui/navigation-progress";
import "./globals.css";

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-source",
});

export const metadata: Metadata = {
  title: {
    default: "Eminence Career Solution — Learn the skills that move your work",
    template: "%s · Eminence Career Solution",
  },
  description: "A course library with guided readings, PDF lessons, and a learner dashboard.",
};

export const dynamic = "force-dynamic";

const themeInitScript = `(function(){try{var t=localStorage.getItem("ecs-theme");var d=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(d)document.documentElement.classList.add("dark");}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className={`${sourceSans.variable} font-sans antialiased bg-surface text-ink transition-colors duration-200`}>
        <Suspense fallback={null}>
          <NavigationProgress />
        </Suspense>
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2"
        >
          Skip to content
        </a>
        {children}
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
