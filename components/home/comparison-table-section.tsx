import Image from "next/image";
import { Check, X } from "lucide-react";
import { Reveal } from "@/components/ui/reveal";

interface FeatureRow {
  name: string;
  eminence: boolean;
  youtube: boolean;
  others: boolean;
}

const COMPARISON_ROWS: FeatureRow[] = [
  { name: "Affordable", eminence: true, youtube: true, others: false },
  { name: "Live doubt solving", eminence: true, youtube: false, others: false },
  { name: "1:1 mentorship", eminence: true, youtube: false, others: false },
  { name: "Dedicated Projects", eminence: true, youtube: false, others: false },
  { name: "Certification", eminence: true, youtube: false, others: true },
  { name: "Lifetime access", eminence: true, youtube: true, others: false },
  { name: "Placement assistance", eminence: true, youtube: false, others: false },
];

export function ComparisonTableSection() {
  return (
    <section className="border-t border-line bg-surface py-16 md:py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <Reveal direction="up" className="mb-12 space-y-3 text-center sm:mb-16">
          <h2 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            How are we different from others?
          </h2>
          <p className="mx-auto max-w-xl text-sm text-muted sm:text-base">
            See how our comprehensive mentorship and certification curriculum stacks up.
          </p>
        </Reveal>

        <Reveal direction="up" delay={100}>
          <div className="overflow-hidden rounded-3xl border border-line bg-elevated shadow-lg">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-canvas/80">
                    <th className="w-1/4 px-6 py-5 font-bold text-ink">Features</th>

                    <th className="w-1/4 border-x border-brand/20 bg-brand-soft/60 px-6 py-5 text-center font-bold text-brand-text">
                      <div className="flex items-center justify-center gap-2">
                        <div className="relative h-6 w-6">
                          <Image
                            src="/logo-icon.png"
                            alt="Eminence"
                            width={24}
                            height={24}
                            className="h-full w-full object-contain dark:brightness-0 dark:invert"
                          />
                        </div>
                        <span className="text-sm font-extrabold">Eminence</span>
                      </div>
                    </th>

                    <th className="w-1/4 px-6 py-5 text-center font-semibold text-muted">
                      YouTube
                    </th>

                    <th className="w-1/4 px-6 py-5 text-center font-semibold text-muted">
                      Other Platforms
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-line">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.name} className="transition hover:bg-canvas/50">
                      <td className="px-6 py-4 font-semibold text-ink">{row.name}</td>

                      <td className="border-x border-brand/20 bg-brand-soft/30 px-6 py-4 text-center">
                        <div className="flex justify-center">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                            <Check className="h-4 w-4 stroke-[3]" />
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-center">
                        <div className="flex justify-center">
                          {row.youtube ? (
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                              <Check className="h-4 w-4 stroke-[3]" />
                            </span>
                          ) : (
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-rose-100 text-rose-500 dark:bg-rose-950/60 dark:text-rose-400">
                              <X className="h-4 w-4 stroke-[3]" />
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-4 text-center">
                        <div className="flex justify-center">
                          {row.others ? (
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                              <Check className="h-4 w-4 stroke-[3]" />
                            </span>
                          ) : (
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-rose-100 text-rose-500 dark:bg-rose-950/60 dark:text-rose-400">
                              <X className="h-4 w-4 stroke-[3]" />
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
