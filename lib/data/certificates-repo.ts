import { listStudentAssessments } from "@/lib/data/assessments-repo";
import {
  isDbUnavailable,
  isMissingSchemaObject,
  mapCertificate,
  mapCourse,
  raiseDb,
} from "@/lib/data/mappers";
import { dispatchNotifications } from "@/lib/data/notifications-repo";
import { getUserLessonProgress } from "@/lib/data/progress-repo";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type {
  AchievementItem,
  CertificateItem,
  CourseCertificateProgress,
  SessionUser,
} from "@/lib/types";

type EnrolledCourseRaw = {
  course_id: string;
  courses: (Record<string, unknown> & { course_pdfs?: Array<{ id: string }> }) | null;
};

const MILESTONE_DEFINITIONS = [
  {
    badge_key: "first_lesson",
    title: "First Step",
    description: "Complete your very first course lesson.",
  },
  {
    badge_key: "halfway_hero",
    title: "Momentum Builder",
    description: "Reach at least 50% lesson completion in a course.",
  },
  {
    badge_key: "assessment_ace",
    title: "Assessment Achiever",
    description: "Pass an official quiz or graded assignment.",
  },
  {
    badge_key: "graduate",
    title: "Certified Graduate",
    description: "Meet all requirements and claim a completion certificate.",
  },
  {
    badge_key: "multi_track",
    title: "Multi-Course Scholar",
    description: "Enroll in 2 or more certification programs.",
  },
] as const;

async function fetchCoursesWithLessons(userId: string): Promise<EnrolledCourseRaw[]> {
  const supabase = await createClient();
  const [enrollRes, purchaseRes] = await Promise.all([
    supabase
      .from("enrollments")
      .select("course_id, courses(*, course_pdfs(id))")
      .eq("user_id", userId),
    supabase
      .from("purchases")
      .select("course_id, courses(*, course_pdfs(id))")
      .eq("user_id", userId)
      .eq("payment_status", "completed")
      .not("course_id", "is", null),
  ]);

  if (purchaseRes.error && !isDbUnavailable(purchaseRes.error)) {
    raiseDb(purchaseRes.error);
  }
  if (
    enrollRes.error &&
    !isMissingSchemaObject(enrollRes.error) &&
    !isDbUnavailable(enrollRes.error)
  ) {
    raiseDb(enrollRes.error);
  }

  const map = new Map<string, EnrolledCourseRaw>();
  for (const row of (enrollRes.error ? [] : enrollRes.data ?? []) as unknown as EnrolledCourseRaw[]) {
    if (row.courses) map.set(row.course_id, row);
  }
  for (const row of (purchaseRes.error ? [] : purchaseRes.data ?? []) as unknown as EnrolledCourseRaw[]) {
    if (row.courses && !map.has(row.course_id)) map.set(row.course_id, row);
  }
  return Array.from(map.values());
}

/** Loads certificate eligibility per enrolled course, issued certificates, and milestone badges. */
export async function getStudentCertificatesAndAchievements(userId: string): Promise<{
  courses: CourseCertificateProgress[];
  certificates: CertificateItem[];
  achievements: AchievementItem[];
  supported: boolean;
}> {
  const supabase = await createClient();
  const [enrolledRows, progressRes, assessmentsRes, certsRes, badgesRes] = await Promise.all([
    fetchCoursesWithLessons(userId),
    getUserLessonProgress(userId),
    listStudentAssessments(userId, false),
    supabase.from("certificates").select("*").eq("user_id", userId).order("issued_at", { ascending: false }),
    supabase
      .from("user_achievements")
      .select("*")
      .eq("user_id", userId)
      .order("earned_at", { ascending: false }),
  ]);

  const supported =
    !isMissingSchemaObject(certsRes.error) &&
    !isMissingSchemaObject(badgesRes.error) &&
    !isDbUnavailable(certsRes.error);

  if (certsRes.error && !isMissingSchemaObject(certsRes.error) && !isDbUnavailable(certsRes.error)) {
    raiseDb(certsRes.error);
  }
  if (badgesRes.error && !isMissingSchemaObject(badgesRes.error) && !isDbUnavailable(badgesRes.error)) {
    raiseDb(badgesRes.error);
  }

  const certificates = (certsRes.error ? [] : certsRes.data ?? []).map((row) =>
    mapCertificate(row as Record<string, unknown>),
  );
  const certByCourse = new Map(certificates.map((c) => [c.course_id, c] as const));

  const completedLessonsByCourse = new Map<string, Set<string>>();
  for (const rec of progressRes.records) {
    if (rec.status !== "completed") continue;
    const set = completedLessonsByCourse.get(rec.course_id) ?? new Set<string>();
    set.add(rec.lesson_id);
    completedLessonsByCourse.set(rec.course_id, set);
  }

  const assessmentsByCourse = new Map<string, { total: number; passed: number }>();
  let totalPassedAssessments = 0;
  for (const item of assessmentsRes.items) {
    const stat = assessmentsByCourse.get(item.course_id) ?? { total: 0, passed: 0 };
    stat.total += 1;
    if (item.has_passed) {
      stat.passed += 1;
      totalPassedAssessments += 1;
    }
    assessmentsByCourse.set(item.course_id, stat);
  }

  const courses: CourseCertificateProgress[] = [];
  let maxCoursePercent = 0;
  let totalCompletedLessons = 0;

  for (const row of enrolledRows) {
    if (!row.courses) continue;
    const course = mapCourse(row.courses);
    const lessonIds = new Set((row.courses.course_pdfs ?? []).map((l) => l.id));
    const completedSet = completedLessonsByCourse.get(course.id) ?? new Set<string>();
    const completedLessons = Array.from(lessonIds).filter((id) => completedSet.has(id)).length;
    const totalLessons = lessonIds.size;
    totalCompletedLessons += completedLessons;

    const pct = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
    if (pct > maxCoursePercent) maxCoursePercent = pct;

    const assessStats = assessmentsByCourse.get(course.id) ?? { total: 0, passed: 0 };
    const isEligible =
      totalLessons > 0 &&
      completedLessons >= totalLessons &&
      (assessStats.total === 0 || assessStats.passed >= assessStats.total);

    courses.push({
      course_id: course.id,
      course_title: course.title,
      partner: course.metadata.partner,
      thumbnail_url: course.thumbnail_url,
      completed_lessons: completedLessons,
      total_lessons: totalLessons,
      passed_assessments: assessStats.passed,
      total_assessments: assessStats.total,
      is_eligible: isEligible,
      certificate: certByCourse.get(course.id) ?? null,
    });
  }

  const storedBadges = new Map<string, string>();
  for (const row of badgesRes.error ? [] : badgesRes.data ?? []) {
    storedBadges.set(String(row.badge_key), String(row.earned_at));
  }

  const qualifiedMap: Record<string, { earned: boolean; progressLabel: string }> = {
    first_lesson: {
      earned: totalCompletedLessons >= 1,
      progressLabel: totalCompletedLessons >= 1 ? "Unlocked" : `${totalCompletedLessons}/1 lesson`,
    },
    halfway_hero: {
      earned: maxCoursePercent >= 50,
      progressLabel: maxCoursePercent >= 50 ? "Unlocked" : `${maxCoursePercent}%/50% best course`,
    },
    assessment_ace: {
      earned: totalPassedAssessments >= 1,
      progressLabel: totalPassedAssessments >= 1 ? "Unlocked" : "0/1 passed assessment",
    },
    graduate: {
      earned: certificates.length >= 1,
      progressLabel: certificates.length >= 1 ? "Unlocked" : "Complete a course to claim",
    },
    multi_track: {
      earned: courses.length >= 2,
      progressLabel: courses.length >= 2 ? "Unlocked" : `${courses.length}/2 courses`,
    },
  };

  // Persist any newly qualified badges cleanly when tables are available
  const admin = createAdminClient();
  if (supported && admin) {
    const toInsert = MILESTONE_DEFINITIONS.filter(
      (def) => qualifiedMap[def.badge_key]?.earned && !storedBadges.has(def.badge_key),
    ).map((def) => ({
      user_id: userId,
      badge_key: def.badge_key,
      title: def.title,
      description: def.description,
    }));

    if (toInsert.length > 0) {
      await admin
        .from("user_achievements")
        .upsert(toInsert, { onConflict: "user_id,badge_key" });
      const nowIso = new Date().toISOString();
      for (const item of toInsert) storedBadges.set(item.badge_key, nowIso);
    }
  }

  const achievements: AchievementItem[] = MILESTONE_DEFINITIONS.map((def) => {
    const storedAt = storedBadges.get(def.badge_key) ?? null;
    const calc = qualifiedMap[def.badge_key];
    return {
      badge_key: def.badge_key,
      title: def.title,
      description: def.description,
      earned: Boolean(storedAt || calc?.earned),
      earned_at: storedAt,
      progress_label: calc?.progressLabel ?? "",
    };
  });

  return { courses, certificates, achievements, supported };
}

/** Claims (or retrieves existing) completion certificate after server-side eligibility checks. */
export async function claimCourseCertificate(input: {
  user: SessionUser;
  courseId: string;
}): Promise<CertificateItem> {
  const admin = createAdminClient();
  const client = admin ?? (await createClient());

  const summary = await getStudentCertificatesAndAchievements(input.user.id);
  if (!summary.supported) {
    throw new Error(
      "Certificates table is not in the database yet. Run supabase/migrations/006_certificates_marketplace.sql in the Supabase SQL editor.",
    );
  }

  const courseProg = summary.courses.find((c) => c.course_id === input.courseId);
  if (!courseProg) {
    throw new Error("You are not enrolled in this course.");
  }
  if (courseProg.certificate) {
    return courseProg.certificate;
  }
  if (!courseProg.is_eligible) {
    throw new Error(
      "Complete all course lessons and pass all course assessments before claiming your certificate.",
    );
  }

  const { data: courseRow } = await client
    .from("courses")
    .select("*")
    .eq("id", input.courseId)
    .maybeSingle();
  const mappedCourse = courseRow ? mapCourse(courseRow as Record<string, unknown>) : null;

  const id = crypto.randomUUID();
  const certificateCode = `CERT-ECS-${crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;
  const completionMeta = {
    student_name: input.user.full_name?.trim() || input.user.email,
    course_title: courseProg.course_title,
    partner: mappedCourse?.metadata.partner || courseProg.partner,
    instructor_name: mappedCourse?.metadata.instructor_name || "Eminence Faculty",
    lessons_completed: courseProg.completed_lessons,
    total_lessons: courseProg.total_lessons,
    assessments_passed: courseProg.passed_assessments,
    total_assessments: courseProg.total_assessments,
  };

  const { data: inserted, error } = await client
    .from("certificates")
    .upsert(
      {
        id,
        user_id: input.user.id,
        course_id: input.courseId,
        certificate_code: certificateCode,
        completion_meta: completionMeta,
      },
      { onConflict: "user_id,course_id" },
    )
    .select("*")
    .single();

  raiseDb(error);

  await dispatchNotifications({
    userIds: [input.user.id],
    type: "announcement",
    title: `Certificate issued: ${courseProg.course_title}`,
    message: `Credential ID ${certificateCode} is ready to download and verify.`,
    href: "/dashboard/certificates",
  });

  // Sync the 'graduate' milestone badge cleanly
  if (admin) {
    await admin.from("user_achievements").upsert(
      {
        user_id: input.user.id,
        badge_key: "graduate",
        title: "Certified Graduate",
        description: "Meet all requirements and claim a completion certificate.",
      },
      { onConflict: "user_id,badge_key" },
    );
  }

  return mapCertificate(inserted as Record<string, unknown>);
}

/** Loads a certificate for PDF download (owner or admin only). */
export async function getCertificateForDownload(certificateId: string, user: SessionUser) {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());

  const { data, error } = await supabase
    .from("certificates")
    .select("*")
    .eq("id", certificateId)
    .maybeSingle();

  if (isMissingSchemaObject(error)) return { ok: false as const, reason: "missing" as const };
  raiseDb(error);
  if (!data) return { ok: false as const, reason: "missing" as const };

  const cert = mapCertificate(data as Record<string, unknown>);
  if (user.role !== "admin" && cert.user_id !== user.id) {
    return { ok: false as const, reason: "forbidden" as const };
  }

  return { ok: true as const, certificate: cert };
}

/** Public verification lookup by certificate_code (returns non-PII credential details). */
export async function verifyCertificateByCode(code: string): Promise<{
  certificate: CertificateItem | null;
  supported: boolean;
}> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return { certificate: null, supported: true };

  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const { data, error } = await supabase
    .from("certificates")
    .select("*")
    .eq("certificate_code", normalized)
    .maybeSingle();

  if (isMissingSchemaObject(error) || isDbUnavailable(error)) {
    return { certificate: null, supported: false };
  }
  if (error) return { certificate: null, supported: true };

  return {
    certificate: data ? mapCertificate(data as Record<string, unknown>) : null,
    supported: true,
  };
}
