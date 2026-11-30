import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Award, Star } from "lucide-react";
import type { CourseView } from "@/lib/types";
import { buttonClass } from "@/lib/ui";
import { cn, formatPrice } from "@/lib/utils";

function isNextImageConfigured(src: string): boolean {
  if (src.startsWith("/") && !src.startsWith("//")) return true;
  try {
    const parsed = new URL(src);
    if (parsed.protocol !== "https:") return false;
    return parsed.hostname === "images.unsplash.com" || parsed.hostname.endsWith(".supabase.co");
  } catch {
    return false;
  }
}

export function CourseCard({
  course,
  variant = "catalog",
  priority = false,
}: {
  course: CourseView;
  variant?: "featured" | "catalog";
  priority?: boolean;
}) {
  const reviewCount = course.metadata?.review_count || 1200;
  const rating = course.metadata?.rating || 4.8;
  const category = course.metadata?.category || "Certification";
  const partner = course.metadata?.partner || "Eminence Career Solution";
  const level = course.metadata?.level || "Beginner";
  const duration = course.metadata?.duration_label || "40 Hours";
  const skills = course.metadata?.skills || [];
  const partnerInitial = partner.slice(0, 2).toUpperCase();
  const isFeatured = variant === "featured";

  return (
    <article
      className={cn(
        "group flex flex-col justify-between overflow-hidden rounded-2xl border border-line bg-elevated text-ink shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-xl hover:shadow-brand/10",
        isFeatured && "rounded-3xl",
      )}
    >
      <div>
        <div
          className={cn(
            "relative w-full overflow-hidden bg-canvas",
            isFeatured ? "aspect-[16/11]" : "aspect-[16/10]",
          )}
        >
          {course.thumbnail_url ? (
            isNextImageConfigured(course.thumbnail_url) ? (
              <Image
                src={course.thumbnail_url}
                alt={course.title}
                fill
                priority={priority}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={course.thumbnail_url}
                alt={course.title}
                loading={priority ? "eager" : "lazy"}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            )
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand to-navy p-6 text-center text-sm font-bold text-white">
              {course.title}
            </div>
          )}

          <div className="absolute left-3 top-3 z-10">
            <span className="rounded-full border border-white/15 bg-slate-950/80 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-md shadow-xs">
              {category}
            </span>
          </div>
        </div>

        <div className={cn(isFeatured ? "p-6" : "p-4 sm:p-5")}>
          {isFeatured ? (
            <div className="flex items-center gap-2">
              <div className="flex text-star" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <span className="text-xs font-semibold text-muted">
                ({reviewCount.toLocaleString()} Reviews)
              </span>
            </div>
          ) : (
            <div className="mb-2 flex items-center gap-2">
              <div className="flex h-5 w-5 items-center justify-center rounded-md border border-line bg-canvas text-[10px] font-extrabold text-ink">
                {partnerInitial}
              </div>
              <span className="truncate text-xs font-bold text-muted">{partner}</span>
            </div>
          )}

          <h3
            className={cn(
              "font-bold text-ink transition-colors group-hover:text-brand-text line-clamp-2 leading-snug",
              isFeatured ? "mt-3 text-lg" : "text-sm sm:text-base",
            )}
          >
            <Link href={`/courses/${course.id}`} className="focus:outline-none">
              {course.title}
            </Link>
          </h3>

          {isFeatured ? (
            course.description ? (
              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">
                {course.description}
              </p>
            ) : null
          ) : (
            <>
              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">
                <strong className="font-semibold text-ink">Skills you&apos;ll gain: </strong>
                {skills.length > 0 ? skills.slice(0, 4).join(", ") : course.description}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                <div className="flex items-center gap-1 font-bold text-ink">
                  <Star className="h-3.5 w-3.5 fill-star text-star" />
                  <span>{rating.toFixed(1)}</span>
                </div>
                <span>({(reviewCount / 1000).toFixed(1)}k)</span>
                <span className="opacity-40">•</span>
                <span className="font-medium">{level}</span>
                <span className="opacity-40">•</span>
                <span className="font-medium">{duration}</span>
              </div>

              <div className="mt-3">
                <span className="inline-flex items-center gap-1 rounded-md bg-brand-soft px-2 py-0.5 text-[11px] font-bold text-brand-text">
                  <Award className="h-3 w-3" />
                  Professional Certificate
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      <div
        className={cn(
          "flex items-center justify-between border-t border-line bg-canvas/70",
          isFeatured ? "px-6 py-4" : "px-4 sm:px-5 py-3",
        )}
      >
        <div>
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted">
            Tuition
          </span>
          <span className={cn("font-extrabold tracking-tight text-ink", isFeatured ? "text-2xl" : "text-lg")}>
            {formatPrice(course.price)}
          </span>
        </div>

        <Link
          href={`/courses/${course.id}`}
          className={buttonClass("primary", isFeatured ? "md" : "sm", isFeatured ? "px-5" : undefined)}
        >
          <span>{isFeatured ? "Enroll Now" : "Enroll"}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
