"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/current-user";
import {
  hasEnrollmentOrPurchase,
  listCoursePdfs,
  upsertLessonProgress,
} from "@/lib/data/repository";
import { lessonProgressSchema } from "@/lib/validators";

async function authorizeLessonWrite(courseId: string, lessonId: string) {
  const user = await requireUser();
  const [allowed, lessons] = await Promise.all([
    user.role === "admin" ? Promise.resolve(true) : hasEnrollmentOrPurchase(user.id, courseId),
    listCoursePdfs(courseId),
  ]);
  if (!allowed) {
    return { ok: false as const, error: "Course enrollment is required." };
  }
  const lesson = lessons.find((item) => item.id === lessonId && item.course_id === courseId);
  if (!lesson) {
    return { ok: false as const, error: "Lesson not found." };
  }
  return { ok: true as const, user, lesson };
}

/** Records that a learner opened or progressed in a lesson for cross-device resume. */
export async function touchLessonProgressAction(input: {
  courseId: string;
  lessonId: string;
  lastPositionSeconds?: number;
}): Promise<{ ok: boolean; persisted: boolean }> {
  const parsed = lessonProgressSchema.safeParse(input);
  if (!parsed.success) return { ok: false, persisted: false };

  const auth = await authorizeLessonWrite(parsed.data.courseId, parsed.data.lessonId);
  if (!auth.ok) return { ok: false, persisted: false };

  const res = await upsertLessonProgress({
    userId: auth.user.id,
    courseId: parsed.data.courseId,
    lessonId: parsed.data.lessonId,
    mode: "touch",
    lastPositionSeconds: parsed.data.lastPositionSeconds,
  });

  if (res.persisted) {
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/courses");
    revalidatePath(`/dashboard/courses/${parsed.data.courseId}`);
  }

  return { ok: true, persisted: res.persisted };
}

/** Marks a manual-completion lesson complete or incomplete in PostgreSQL. */
export async function toggleLessonCompleteAction(input: {
  courseId: string;
  lessonId: string;
  completed: boolean;
  lastPositionSeconds?: number;
}): Promise<{ ok: boolean; persisted: boolean; error?: string }> {
  const parsed = lessonProgressSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, persisted: false, error: "Invalid progress payload." };
  }

  const auth = await authorizeLessonWrite(parsed.data.courseId, parsed.data.lessonId);
  if (!auth.ok) {
    return { ok: false, persisted: false, error: auth.error };
  }

  if (auth.lesson.completion_mode === "assessment" && auth.user.role !== "admin" && input.completed) {
    return {
      ok: false,
      persisted: false,
      error: "This lesson requires passing its assessment to complete.",
    };
  }

  const res = await upsertLessonProgress({
    userId: auth.user.id,
    courseId: parsed.data.courseId,
    lessonId: parsed.data.lessonId,
    mode: "set",
    completed: input.completed,
    lastPositionSeconds: parsed.data.lastPositionSeconds,
  });

  if (res.persisted) {
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/courses");
    revalidatePath(`/dashboard/courses/${parsed.data.courseId}`);
    revalidatePath(`/dashboard/courses/${parsed.data.courseId}/${parsed.data.lessonId}`);
  }

  return { ok: true, persisted: res.persisted };
}
