import { Award, Headphones, ShieldCheck, Users } from "lucide-react";
import { DotPattern } from "@/components/ui/patterns";
import { Reveal } from "@/components/ui/reveal";

export function StatsRibbon() {
  const stats = [
    {
      label: "Certification Tracks",
      value: "Multi-Track",
      icon: Award,
      iconColor: "text-brand-text",
      bgColor: "bg-brand-soft",
    },
    {
      label: "Students Enrolled",
      value: "30,000+",
      icon: Users,
      iconColor: "text-blue-600 dark:text-blue-400",
      bgColor: "bg-blue-50 dark:bg-blue-950/50",
    },
    {
      label: "Exam Pass Rate",
      value: "98.7%",
      icon: ShieldCheck,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      bgColor: "bg-emerald-50 dark:bg-emerald-950/50",
    },
    {
      label: "Support & Mentorship",
      value: "24 x 7",
      icon: Headphones,
      iconColor: "text-amber-600 dark:text-amber-400",
      bgColor: "bg-amber-50 dark:bg-amber-950/50",
    },
  ];

  return (
    <section className="relative z-10 border-y border-line bg-surface py-6 sm:py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal direction="up">
          <div className="relative overflow-hidden rounded-2xl border border-line bg-gradient-to-r from-brand-soft/45 via-canvas to-brand-soft/45 p-6 shadow-xs sm:p-8">
            <DotPattern mask="radial" className="opacity-50" />
            <div className="relative z-10 grid grid-cols-2 gap-6 md:grid-cols-4 md:divide-x md:divide-line">
              {stats.map((item, index) => {
                const Icon = item.icon;
                return (
                  <Reveal
                    key={item.label}
                    direction="up"
                    delay={index * 70}
                    className={`flex items-center gap-4 ${index > 0 ? "md:pl-8" : ""}`}
                  >
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl sm:h-14 sm:w-14 ${item.bgColor} ${item.iconColor} shadow-inner`}
                    >
                      <Icon className="h-6 w-6 stroke-[1.8] sm:h-7 sm:w-7" />
                    </div>
                    <div>
                      <p className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                        {item.value}
                      </p>
                      <p className="text-xs font-medium text-muted sm:text-sm">
                        {item.label}
                      </p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
