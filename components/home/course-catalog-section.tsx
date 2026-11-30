import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { CourseCard } from "@/components/courses/course-card";
import { AmbientGlow } from "@/components/ui/patterns";
import { Reveal } from "@/components/ui/reveal";
import type { CourseView } from "@/lib/types";
import { buttonClass } from "@/lib/ui";

interface CourseCatalogSectionProps {
  publishedCourses?: CourseView[];
}

export function CourseCatalogSection({ publishedCourses = [] }: CourseCatalogSectionProps) {
  const featuredCourses = publishedCourses.slice(0, 3);

  return (
    <section id="featured-courses" className="relative scroll-mt-12 overflow-hidden bg-canvas py-16 md:py-24">
      <AmbientGlow variant="subtle" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal direction="up" className="space-y-3 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3.5 py-1 text-xs font-bold text-brand-text">
            <ShieldCheck className="h-4 w-4" />
            <span>Authorized Certification Programs</span>
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl lg:text-5xl">
            Featured Certification Courses
          </h2>
          <p className="mx-auto max-w-2xl text-base text-muted sm:text-lg">
            Industry-standard Cloud, Cyber Security, and Project Management credentials paired with expert mentorship.
          </p>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featuredCourses.map((course, index) => (
            <Reveal key={course.id} direction="up" delay={index * 90}>
              <CourseCard
                course={course}
                variant="featured"
                priority={index === 0}
              />
            </Reveal>
          ))}
        </div>

        <Reveal direction="up" delay={150} className="mt-14 space-y-3 text-center">
          <Link
            href="/courses"
            className={buttonClass(
              "primary",
              "lg",
              "rounded-full px-8 py-4 text-base font-bold shadow-xl shadow-brand/25 hover:scale-[1.02]",
            )}
          >
            <span>View All Courses</span>
            <ArrowRight className="h-5 w-5" />
          </Link>
          <p className="text-xs text-muted sm:text-sm">
            Browse our full curriculum with search, subject filters, and syllabus details.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
