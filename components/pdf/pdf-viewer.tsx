"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Loader2,
  Menu,
  Video,
  X,
} from "lucide-react";
import { Logo } from "@/components/layout/logo";
import {
  toggleLessonCompleteAction,
  touchLessonProgressAction,
} from "@/lib/actions/progress";
import type { LessonLink } from "@/lib/types";
import { buttonClass } from "@/lib/ui";
import { groupLessons } from "@/lib/utils";

function storageKey(courseId: string) {
  return `meridian-complete:${courseId}`;
}

function normalizeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (host.includes("youtube.com")) {
      const v = parsed.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;
    }
    if (host === "youtu.be") {
      const id = parsed.pathname.slice(1);
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    if (host.includes("vimeo.com") && !host.includes("player.vimeo.com")) {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`;
    }
  } catch {
    return null;
  }
  return null;
}

export type LinkedLessonAssessment = {
  id: string;
  title: string;
  type: "quiz" | "assignment";
  passingScore: number;
  maxScore: number;
  hasPassed: boolean;
  bestScore: number | null;
};

export function PdfViewer({
  courseId,
  courseTitle,
  lesson,
  lessons,
  src,
  initialCompletedIds = [],
  progressSynced = false,
  initialPositionSeconds = 0,
  linkedAssessment = null,
}: {
  courseId: string;
  courseTitle: string;
  lesson: LessonLink;
  lessons: LessonLink[];
  src: string;
  initialCompletedIds?: string[];
  progressSynced?: boolean;
  initialPositionSeconds?: number;
  linkedAssessment?: LinkedLessonAssessment | null;
}) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<string[]>(initialCompletedIds);
  const [loadingPdf, setLoadingPdf] = useState(Boolean(src));
  const [isSaving, startTransition] = useTransition();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastTouchedLessonRef = useRef<string | null>(null);

  const modules = useMemo(() => groupLessons(lessons), [lessons]);
  const index = lessons.findIndex((item) => item.id === lesson.id);
  const previous = lessons[index - 1];
  const next = lessons[index + 1];
  const percent = lessons.length
    ? Math.round((done.filter((id) => lessons.some((item) => item.id === id)).length / lessons.length) * 100)
    : 0;

  const isAssessmentGated = lesson.completion_mode === "assessment";
  const isCompleted = done.includes(lesson.id);
  const videoUrl = lesson.video_url?.trim() || "";
  const embedUrl = videoUrl ? normalizeEmbedUrl(videoUrl) : null;
  const hasPdf = Boolean(src);

  useEffect(() => {
    setLoadingPdf(Boolean(src));
  }, [lesson.id, src]);

  useEffect(() => {
    try {
      localStorage.setItem(`meridian-last:${courseId}`, lesson.id);
      if (!progressSynced) {
        const saved = JSON.parse(localStorage.getItem(storageKey(courseId)) || "[]");
        setDone(Array.isArray(saved) ? saved.map(String) : initialCompletedIds);
      } else {
        setDone(initialCompletedIds);
      }
    } catch {
      setDone(initialCompletedIds);
    }
  }, [courseId, lesson.id, progressSynced, initialCompletedIds]);

  useEffect(() => {
    if (lastTouchedLessonRef.current === lesson.id) return;
    lastTouchedLessonRef.current = lesson.id;
    void touchLessonProgressAction({ courseId, lessonId: lesson.id });
  }, [courseId, lesson.id]);

  useEffect(() => {
    if (videoRef.current && initialPositionSeconds > 0) {
      videoRef.current.currentTime = initialPositionSeconds;
    }
  }, [lesson.id, initialPositionSeconds]);

  function persistLocalDone(nextDone: string[]) {
    try {
      localStorage.setItem(storageKey(courseId), JSON.stringify(nextDone));
    } catch {
      // Ignore storage errors in private browsing modes
    }
  }

  function toggleComplete() {
    if (isAssessmentGated && !isCompleted) {
      toast.info("This lesson completes automatically once you pass its assessment.");
      return;
    }

    const nextCompleted = !isCompleted;
    const prevDone = done;
    const nextDone = nextCompleted
      ? Array.from(new Set([...done, lesson.id]))
      : done.filter((id) => id !== lesson.id);

    setDone(nextDone);
    persistLocalDone(nextDone);

    const lastPos = videoRef.current ? Math.floor(videoRef.current.currentTime) : undefined;
    startTransition(async () => {
      const res = await toggleLessonCompleteAction({
        courseId,
        lessonId: lesson.id,
        completed: nextCompleted,
        lastPositionSeconds: lastPos,
      });
      if (!res.ok) {
        setDone(prevDone);
        persistLocalDone(prevDone);
        toast.error(res.error ?? "Could not update lesson completion.");
      }
    });
  }

  function saveVideoPosition() {
    if (!videoRef.current) return;
    const pos = Math.floor(videoRef.current.currentTime);
    if (pos > 0) {
      void touchLessonProgressAction({
        courseId,
        lessonId: lesson.id,
        lastPositionSeconds: pos,
      });
    }
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="border-b border-line px-4 py-4">
        <p className="text-xs font-bold uppercase tracking-wide text-muted">Course content</p>
        <p className="mt-1 text-sm font-bold leading-5">{courseTitle}</p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-canvas">
          <div className="h-full bg-brand" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-1 text-xs text-muted">
          {percent}% complete{progressSynced ? "" : " on this device"}
        </p>
      </div>
      <div className="flex-1 overflow-auto">
        {modules.map((module) => (
          <section key={module.title}>
            <h2 className="bg-canvas px-4 py-2 text-xs font-bold uppercase tracking-wide text-muted">
              {module.title}
            </h2>
            <ul>
              {module.lessons.map((item) => {
                const active = item.id === lesson.id;
                const complete = done.includes(item.id);
                return (
                  <li key={item.id}>
                    <Link
                      href={`/dashboard/courses/${courseId}/${item.id}`}
                      className={`flex items-start gap-2 border-l-4 px-4 py-3 text-sm ${
                        active ? "border-brand bg-brand-soft" : "border-transparent hover:bg-canvas"
                      }`}
                      onClick={() => setOpen(false)}
                    >
                      <span
                        className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
                          complete ? "border-brand bg-brand text-white" : "border-line"
                        }`}
                      >
                        {complete ? <Check className="h-3 w-3" /> : null}
                      </span>
                      <span className="flex-1 font-semibold leading-5">{item.title}</span>
                      {item.lesson_type === "video" || item.lesson_type === "hybrid" ? (
                        <Video className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" />
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );

  return (
    <div className="flex h-screen flex-col bg-[#1c1d1f] text-white">
      <header className="flex h-14 items-center gap-3 px-3 sm:px-4">
        <button
          className="grid h-9 w-9 place-items-center rounded-md hover:bg-white/10 lg:hidden"
          onClick={() => setOpen(true)}
          aria-label="Open contents"
        >
          <Menu className="h-5 w-5" />
        </button>
        <span className="hidden sm:block">
          <Logo tone="light" href={`/dashboard/courses/${courseId}`} />
        </span>
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">{courseTitle}</p>
        <p className="hidden text-xs text-white/70 sm:block">{percent}%</p>
        <Link
          href={`/dashboard/courses/${courseId}`}
          className="rounded-md px-2 py-1 text-sm font-semibold hover:bg-white/10"
        >
          Syllabus
        </Link>
        <Link href="/dashboard" className="rounded-md px-2 py-1 text-sm font-semibold hover:bg-white/10">
          Exit
        </Link>
      </header>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[320px_1fr]">
        <aside className="hidden overflow-hidden border-r border-white/10 bg-white text-ink lg:block">
          {sidebar}
        </aside>
        <main className="flex min-h-0 flex-col bg-[#2d2f31]">
          <div className="border-b border-white/10 bg-white px-4 py-4 text-ink sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-bold uppercase tracking-wide text-brand">{lesson.module_title}</p>
              {isAssessmentGated ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                  <ClipboardCheck className="h-3 w-3" />
                  Assessment-based completion
                </span>
              ) : null}
              {linkedAssessment ? (
                <Link
                  href={`/dashboard/assessments/${linkedAssessment.id}`}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                    linkedAssessment.hasPassed
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      : "border-purple-200 bg-brand-soft text-brand hover:bg-purple-100"
                  }`}
                >
                  <ClipboardCheck className="h-3 w-3" />
                  {linkedAssessment.hasPassed
                    ? `${linkedAssessment.title} · Passed (${linkedAssessment.bestScore}/${linkedAssessment.maxScore})`
                    : `Complete ${linkedAssessment.type}: ${linkedAssessment.title}`}
                </Link>
              ) : null}
            </div>
            <h1 className="mt-1 text-xl font-bold sm:text-2xl">{lesson.title}</h1>
            {lesson.summary ? <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">{lesson.summary}</p> : null}
          </div>

          <div className="relative min-h-0 flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
            {videoUrl ? (
              <div className="overflow-hidden rounded-md border border-white/10 bg-black">
                {embedUrl ? (
                  <iframe
                    title={`${lesson.title} video`}
                    src={embedUrl}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="aspect-video w-full"
                  />
                ) : (
                  <video
                    ref={videoRef}
                    src={videoUrl}
                    controls
                    onPause={saveVideoPosition}
                    onEnded={saveVideoPosition}
                    className="aspect-video w-full bg-black"
                  />
                )}
              </div>
            ) : null}

            {hasPdf ? (
              <div className={`relative ${videoUrl ? "h-[65vh]" : "h-full min-h-[60vh]"}`}>
                {loadingPdf && (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-md border border-white/10 bg-[#1f2022] p-8 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600/20 text-indigo-400">
                      <Loader2 className="h-7 w-7 animate-spin" />
                    </div>
                    <h3 className="mt-4 text-base font-bold text-white">Loading reading document</h3>
                    <p className="mt-1 text-xs text-white/60">
                      Fetching secure PDF stream from Supabase Storage...
                    </p>
                    <div className="mt-6 w-full max-w-sm space-y-2">
                      <div className="h-2 w-full animate-shimmer rounded bg-white/10" />
                      <div className="h-2 w-4/5 animate-shimmer rounded bg-white/10" />
                      <div className="h-2 w-3/5 animate-shimmer rounded bg-white/10" />
                    </div>
                  </div>
                )}
                <iframe
                  title={lesson.title}
                  src={src}
                  onLoad={() => setLoadingPdf(false)}
                  className={`h-full w-full rounded-md bg-white transition-opacity duration-300 ${
                    loadingPdf ? "pointer-events-none opacity-0" : "opacity-100"
                  }`}
                />
              </div>
            ) : null}
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-3 py-3 sm:px-4">
            {previous ? (
              <Link
                href={`/dashboard/courses/${courseId}/${previous.id}`}
                className={buttonClass("outline", "sm", "bg-white transition-transform active:scale-95")}
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </Link>
            ) : (
              <span />
            )}

            {isAssessmentGated && !isCompleted && linkedAssessment ? (
              <Link
                href={`/dashboard/assessments/${linkedAssessment.id}`}
                className={buttonClass("primary", "sm", "shadow-xs transition-transform active:scale-95")}
              >
                <ClipboardCheck className="h-4 w-4" />
                {linkedAssessment.type === "quiz" ? "Take lesson quiz" : "Open lesson assignment"}
              </Link>
            ) : (
              <button
                type="button"
                onClick={toggleComplete}
                disabled={isSaving}
                className={buttonClass(
                  isCompleted ? "secondary" : "primary",
                  "sm",
                  "shadow-xs transition-transform active:scale-95",
                )}
              >
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                {isCompleted
                  ? "Completed"
                  : isAssessmentGated
                  ? "Requires assessment"
                  : "Mark complete"}
              </button>
            )}

            {next ? (
              <Link
                href={`/dashboard/courses/${courseId}/${next.id}`}
                className={buttonClass("outline", "sm", "bg-white transition-transform active:scale-95")}
              >
                Next <ChevronRight className="h-4 w-4" />
              </Link>
            ) : (
              <Link
                href={`/dashboard/courses/${courseId}`}
                className={buttonClass("outline", "sm", "bg-white transition-transform active:scale-95")}
              >
                Finish
              </Link>
            )}
          </footer>
        </main>
      </div>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-black/50"
            aria-label="Close contents"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-[min(100%,320px)] bg-white text-ink">
            <button
              className="absolute right-3 top-3"
              onClick={() => setOpen(false)}
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </div>
        </div>
      ) : null}
    </div>
  );
}
