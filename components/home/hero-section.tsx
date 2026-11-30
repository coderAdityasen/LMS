import Image from "next/image";
import Link from "next/link";
import { Briefcase, CheckCircle2, Star, TrendingUp, Zap } from "lucide-react";
import { AmbientGlow, GridPattern } from "@/components/ui/patterns";
import { Reveal } from "@/components/ui/reveal";
import { buttonClass } from "@/lib/ui";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-brand-soft/50 via-surface to-surface py-12 md:py-20">
      <GridPattern
        size={40}
        squares={[
          [2, 1],
          [5, 3],
          [7, 1],
          [-3, 2],
          [-1, 4],
        ]}
        mask="radial"
      />
      <AmbientGlow variant="hero" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-8">
          <Reveal immediate direction="up" className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-line bg-elevated/90 px-3.5 py-1.5 text-xs font-semibold text-brand-text shadow-xs backdrop-blur-sm sm:text-sm">
              <span className="flex h-2 w-2 rounded-full bg-brand animate-pulse" />
              <span>Eminence Career Solution · Authorized Certification Partner</span>
            </div>

            <h1 className="text-4xl font-extrabold leading-[1.15] tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Level Up{" "}
              <span className="inline-flex items-center text-brand-text">
                <TrendingUp className="mx-1 inline-block h-8 w-8 text-brand-text sm:h-12 sm:w-12" />
              </span>{" "}
              Your Career
              <br />
              With Industry-Leading
              <br />
              <span className="text-brand-text">Professional Certifications</span>
            </h1>

            <p className="max-w-xl text-lg font-normal leading-relaxed text-muted sm:text-xl">
              Master globally recognized Cloud, Cyber Security, Developer, and Project Management certifications with curriculum designed by industry experts.
            </p>

            <div className="flex items-center gap-3 pt-1">
              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-elevated shadow-xs">
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-ink">4.9/5</span>
                  <div className="flex text-star" aria-label="4.9 out of 5 stars">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                </div>
                <p className="text-xs font-medium text-muted">Google Ratings</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/courses"
                className={buttonClass(
                  "primary",
                  "lg",
                  "h-12 sm:h-14 rounded-full px-8 text-base font-bold shadow-lg shadow-brand/25 hover:scale-[1.02]",
                )}
              >
                Explore All Courses
              </Link>

              <Link
                href="#featured-courses"
                className={buttonClass(
                  "outline",
                  "lg",
                  "h-12 sm:h-14 rounded-full px-6 text-sm sm:text-base",
                )}
              >
                <span>View Featured</span>
              </Link>
            </div>
          </Reveal>

          <Reveal immediate direction="scale" delay={120} className="relative lg:col-span-5">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              <div className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-brand-soft/80 via-elevated to-amber-50/40 dark:to-indigo-950/30 p-6 shadow-xl sm:p-8">
                <div className="absolute left-4 top-4 z-20 flex items-center gap-1.5 rounded-full border border-emerald-200/80 dark:border-emerald-800/60 bg-elevated/95 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 shadow-md backdrop-blur">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Accredited Curriculum</span>
                </div>

                <div className="absolute left-2 top-16 z-20 flex items-center gap-1.5 rounded-full border border-amber-200/80 dark:border-amber-800/60 bg-elevated/95 px-3 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300 shadow-md backdrop-blur">
                  <Zap className="h-4 w-4 fill-amber-500 text-amber-500" />
                  <span>Instant doubt Support</span>
                </div>

                <div className="absolute left-4 top-28 z-20 flex items-center gap-1.5 rounded-full border border-line bg-elevated/95 px-3 py-1.5 text-xs font-semibold text-brand-text shadow-md backdrop-blur">
                  <Briefcase className="h-4 w-4 text-brand-text" />
                  <span>Internship Opportunities</span>
                </div>

                <div className="relative pb-4 pt-10">
                  <div className="grid grid-cols-2 items-end gap-4">
                    <div className="col-span-2 flex justify-center sm:col-span-1">
                      <div className="relative h-44 w-36 overflow-hidden rounded-2xl border-2 border-white dark:border-slate-800 bg-amber-100/60 shadow-md">
                        <Image
                          src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80"
                          alt="Enrolled Student"
                          fill
                          priority
                          sizes="160px"
                          className="object-cover"
                        />
                      </div>
                    </div>

                    <div className="col-span-2 flex justify-center sm:col-span-1">
                      <div className="relative h-56 w-44 overflow-hidden rounded-2xl border-2 border-white dark:border-slate-800 bg-sky-100/60 shadow-lg">
                        <Image
                          src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=400&q=80"
                          alt="Mentor & Graduate"
                          fill
                          priority
                          sizes="190px"
                          className="object-cover"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="absolute -bottom-2 -right-2 z-20 rounded-2xl border border-line bg-elevated p-3.5 shadow-xl sm:bottom-4 sm:right-4">
                  <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full border border-line bg-canvas">
                      <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                      </svg>
                    </div>
                    <div>
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted">
                        Google Reviews
                      </span>
                      <span className="text-base font-extrabold leading-none text-ink">4.9/5</span>
                    </div>
                  </div>
                  <div className="mt-1.5 flex text-star">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-3 w-3 fill-current" />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
