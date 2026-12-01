import {
  addAssessmentQuestion,
  createAssessment,
  deleteAssessment,
  deleteAssessmentQuestion,
  getAdminAssessmentDetail,
  getStudentAssessmentDetail,
  getSubmissionDownloadUrl,
  gradeAssessmentSubmission,
  listAllAssessments,
  listCourseAssessmentsForStudent,
  listStudentAssessmentDeadlines,
  listStudentAssessments,
  storeSubmissionFile,
  submitAssignmentWork,
  submitQuizAttempt,
  toggleAssessmentPublished,
} from "@/lib/data/assessments-repo";
import {
  createBundle,
  deleteBundle,
  getBundleByIdOrSlug,
  getPublishedResourceById,
  hasCompletedBundlePurchase,
  listAllBundles,
  listMarketplaceResources,
  listPublishedBundles,
  listPurchasedResourceIds,
  syncBundleEnrollments,
  toggleBundlePublished,
} from "@/lib/data/bundles-repo";
import {
  claimCourseCertificate,
  getCertificateForDownload,
  getStudentCertificatesAndAchievements,
  verifyCertificateByCode,
} from "@/lib/data/certificates-repo";
import { localCourseById, localCourses, localPdfs } from "@/lib/data/local-catalog";
import { isDbUnavailable, isMissingSchemaObject, mapCourse, mapPdf, raiseDb } from "@/lib/data/mappers";
import {
  createLiveClass,
  deleteLiveClass,
  getStudentSchedule,
  listAllLiveClasses,
  listStudentLiveClasses,
  sendLiveClassReminderNotifications,
  toggleClassReminder,
  updateLiveClassStatus,
} from "@/lib/data/live-classes-repo";
import {
  createAnnouncement,
  deleteAnnouncement,
  getUnreadNotificationCount,
  listAllAnnouncements,
  listStudentAnnouncements,
  listStudentNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/data/notifications-repo";
import {
  getStudentDashboardOverview,
  getUserLessonProgress,
  hasEnrollmentOrPurchase,
  syncEnrollmentForPurchase,
  upsertLessonProgress,
} from "@/lib/data/progress-repo";
import {
  createResource,
  deleteResource,
  getResourceDownloadUrl,
  listAllResources,
  listStudentResources,
  storeResourceFile,
  toggleResourcePublished,
} from "@/lib/data/resources-repo";
import { buildLessonPdf } from "@/lib/pdf/simple-pdf";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type {
  AdminStats,
  Course,
  CourseInput,
  CoursePdf,
  CourseView,
  LearningItem,
  LessonLink,
  PaymentStatus,
  PurchaseItemType,
  Role,
  SessionUser,
  StudentUser,
  SubscriptionItem,
  UserDetail,
} from "@/lib/types";

function withLearners(course: Course, counts: Map<string, number>): CourseView {
  return {
    ...course,
    learner_count: course.metadata.enrolled_count + (counts.get(course.id) ?? 0),
  };
}

async function livePurchaseCounts(): Promise<Map<string, number>> {
  const admin = createAdminClient();
  const client = admin ?? (await createClient());
  const { data, error } = await client
    .from("purchases")
    .select("course_id")
    .eq("payment_status", "completed")
    .not("course_id", "is", null);

  if (error) return new Map();
  const counts = new Map<string, number>();
  for (const row of data ?? []) {
    if (!row.course_id) continue;
    const courseId = String(row.course_id);
    counts.set(courseId, (counts.get(courseId) ?? 0) + 1);
  }
  return counts;
}

function localPublishedCourses(): CourseView[] {
  return localCourses()
    .map((course) => withLearners(course, new Map()))
    .sort((a, b) => b.learner_count - a.learner_count);
}

export async function listPublishedCourses(): Promise<CourseView[]> {
  const [counts, supabase] = await Promise.all([livePurchaseCounts(), createClient()]);
  const { data, error } = await supabase
    .from("courses")
    .select("*")
    .eq("is_published", true);
  if (isDbUnavailable(error)) return localPublishedCourses();
  raiseDb(error);

  return (data ?? [])
    .map((row) => withLearners(mapCourse(row as Record<string, unknown>), counts))
    .sort((a, b) => b.learner_count - a.learner_count);
}

export async function listAllCourses(): Promise<CourseView[]> {
  const [counts, supabase] = await Promise.all([livePurchaseCounts(), createClient()]);
  const { data, error } = await supabase
    .from("courses")
    .select("*")
    .order("updated_at", { ascending: false });
  if (isDbUnavailable(error)) return localPublishedCourses();
  raiseDb(error);

  return (data ?? []).map((row) => withLearners(mapCourse(row as Record<string, unknown>), counts));
}

export async function getCourse(id: string): Promise<CourseView | null> {
  const [counts, supabase] = await Promise.all([livePurchaseCounts(), createClient()]);
  const { data, error } = await supabase
    .from("courses")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (isDbUnavailable(error)) {
    const course = localCourseById(id);
    return course ? withLearners(course, new Map()) : null;
  }
  raiseDb(error);

  return data ? withLearners(mapCourse(data as Record<string, unknown>), counts) : null;
}

export async function listCoursePdfs(courseId: string): Promise<CoursePdf[]> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const { data, error } = await supabase
    .from("course_pdfs")
    .select("*")
    .eq("course_id", courseId)
    .order("sort_order", { ascending: true });
  if (isDbUnavailable(error)) return localPdfs(courseId);
  raiseDb(error);

  return (data ?? []).map((row) => mapPdf(row as Record<string, unknown>));
}

export async function listSyllabus(courseId: string): Promise<LessonLink[]> {
  const pdfs = await listCoursePdfs(courseId);
  return pdfs.map((pdf) => ({
    id: pdf.id,
    title: pdf.title,
    module_title: pdf.module_title,
    summary: pdf.summary,
    sort_order: pdf.sort_order,
    lesson_type: pdf.lesson_type,
    video_url: pdf.video_url,
    duration_seconds: pdf.duration_seconds,
    completion_mode: pdf.completion_mode,
    passing_score: pdf.passing_score,
  }));
}

export {
  addAssessmentQuestion,
  claimCourseCertificate,
  createAnnouncement,
  createAssessment,
  createBundle,
  createLiveClass,
  createResource,
  deleteAnnouncement,
  deleteAssessment,
  deleteAssessmentQuestion,
  deleteBundle,
  deleteLiveClass,
  deleteResource,
  getAdminAssessmentDetail,
  getBundleByIdOrSlug,
  getCertificateForDownload,
  getPublishedResourceById,
  getResourceDownloadUrl,
  getStudentAssessmentDetail,
  getStudentCertificatesAndAchievements,
  getStudentDashboardOverview,
  getStudentSchedule,
  getSubmissionDownloadUrl,
  getUnreadNotificationCount,
  getUserLessonProgress,
  gradeAssessmentSubmission,
  hasCompletedBundlePurchase,
  hasEnrollmentOrPurchase,
  listAllAnnouncements,
  listAllAssessments,
  listAllBundles,
  listAllLiveClasses,
  listAllResources,
  listCourseAssessmentsForStudent,
  listMarketplaceResources,
  listPublishedBundles,
  listPurchasedResourceIds,
  listStudentAnnouncements,
  listStudentAssessmentDeadlines,
  listStudentAssessments,
  listStudentLiveClasses,
  listStudentNotifications,
  listStudentResources,
  markAllNotificationsRead,
  markNotificationRead,
  sendLiveClassReminderNotifications,
  storeResourceFile,
  storeSubmissionFile,
  submitAssignmentWork,
  submitQuizAttempt,
  syncBundleEnrollments,
  syncEnrollmentForPurchase,
  toggleAssessmentPublished,
  toggleBundlePublished,
  toggleClassReminder,
  toggleResourcePublished,
  updateLiveClassStatus,
  upsertLessonProgress,
  verifyCertificateByCode,
};

export async function hasCompletedPurchase(userId: string, courseId: string): Promise<boolean> {
  return hasEnrollmentOrPurchase(userId, courseId);
}

export async function createCourse(input: CourseInput, userId: string): Promise<string> {
  const id = crypto.randomUUID();
  const supabase = await createClient();
  const { error } = await supabase.from("courses").insert({
    id,
    title: input.title,
    description: input.description,
    thumbnail_url: input.thumbnail_url,
    price: input.price,
    is_published: input.is_published,
    created_by: userId,
    metadata: input.metadata,
  });
  raiseDb(error);

  return id;
}

export async function updateCourse(id: string, input: CourseInput): Promise<void> {
  const existing = await getCourse(id);
  if (!existing) throw new Error("Course not found.");

  const metadata = {
    ...input.metadata,
    rating: existing.metadata.rating,
    review_count: existing.metadata.review_count,
    enrolled_count: existing.metadata.enrolled_count,
  };

  const supabase = await createClient();
  const { error } = await supabase
    .from("courses")
    .update({
      title: input.title,
      description: input.description,
      thumbnail_url: input.thumbnail_url,
      price: input.price,
      is_published: input.is_published,
      metadata,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  raiseDb(error);
}

async function removeStoredFile(filePath: string) {
  if (filePath.startsWith("storage:")) {
    const admin = createAdminClient();
    if (!admin) return;
    await admin.storage.from("course-pdfs").remove([filePath.slice("storage:".length)]);
  }
}

export async function deleteCourse(id: string): Promise<void> {
  const pdfs = await listCoursePdfs(id);
  for (const pdf of pdfs) {
    await removeStoredFile(pdf.file_path);
  }

  const supabase = await createClient();
  const { error } = await supabase.from("courses").delete().eq("id", id);
  raiseDb(error);
}

export async function storePdfFile(courseId: string, file: File): Promise<string> {
  if (file.size <= 0) throw new Error("That file is empty.");
  if (file.size > 15 * 1024 * 1024) throw new Error("PDFs must be 15 MB or smaller.");
  const name = file.name.toLowerCase();
  if (file.type && file.type !== "application/pdf" && !name.endsWith(".pdf")) throw new Error("Upload a PDF file.");
  if (!file.type && !name.endsWith(".pdf")) throw new Error("Upload a PDF file.");

  const admin = createAdminClient();
  if (!admin) throw new Error("SUPABASE_SERVICE_ROLE_KEY is required to upload course PDFs.");

  const bytes = Buffer.from(await file.arrayBuffer());
  const storagePath = `${courseId}/${crypto.randomUUID()}.pdf`;
  const { error } = await admin.storage.from("course-pdfs").upload(storagePath, bytes, {
    contentType: "application/pdf",
    upsert: false,
  });
  raiseDb(error);

  return `storage:${storagePath}`;
}

export async function addPdf(input: {
  courseId: string;
  title: string;
  moduleTitle: string;
  summary: string;
  filePath: string;
  lessonType?: "pdf" | "video" | "hybrid";
  videoUrl?: string | null;
  durationSeconds?: number | null;
  completionMode?: "manual" | "assessment";
}): Promise<string> {
  const pdfs = await listCoursePdfs(input.courseId);
  const sort = pdfs.reduce((max, pdf) => Math.max(max, pdf.sort_order), 0) + 1;
  const id = crypto.randomUUID();
  const baseRow = {
    id,
    course_id: input.courseId,
    title: input.title,
    module_title: input.moduleTitle,
    summary: input.summary || null,
    file_path: input.filePath,
    sort_order: sort,
    created_at: new Date().toISOString(),
  };

  const extendedRow = {
    ...baseRow,
    lesson_type: input.lessonType ?? "pdf",
    video_url: input.videoUrl || null,
    duration_seconds: input.durationSeconds ?? null,
    completion_mode: input.completionMode ?? "manual",
  };

  const supabase = await createClient();
  const { error } = await supabase.from("course_pdfs").insert(extendedRow);
  if (
    error &&
    isMissingSchemaObject(error) &&
    (input.lessonType ?? "pdf") === "pdf" &&
    (input.completionMode ?? "manual") === "manual" &&
    !input.videoUrl
  ) {
    const fallback = await supabase.from("course_pdfs").insert(baseRow);
    raiseDb(fallback.error);
    return id;
  }
  raiseDb(error);

  return id;
}

export async function replacePdfFile(pdfId: string, courseId: string, file: File): Promise<void> {
  const pdfs = await listCoursePdfs(courseId);
  const current = pdfs.find((pdf) => pdf.id === pdfId);
  if (!current) throw new Error("Lesson not found.");

  const filePath = await storePdfFile(courseId, file);
  await removeStoredFile(current.file_path);

  const supabase = await createClient();
  const { error } = await supabase.from("course_pdfs").update({ file_path: filePath }).eq("id", pdfId);
  raiseDb(error);
}

export async function deletePdf(pdfId: string, courseId: string): Promise<void> {
  const pdfs = await listCoursePdfs(courseId);
  const current = pdfs.find((pdf) => pdf.id === pdfId);
  if (!current) return;

  await removeStoredFile(current.file_path);
  const supabase = await createClient();
  const { error } = await supabase.from("course_pdfs").delete().eq("id", pdfId);
  raiseDb(error);
}

export async function movePdf(courseId: string, pdfId: string, direction: -1 | 1): Promise<void> {
  const pdfs = await listCoursePdfs(courseId);
  const current = pdfs.find((pdf) => pdf.id === pdfId);
  if (!current) return;
  const siblings = pdfs.filter((pdf) => pdf.module_title === current.module_title);
  const index = siblings.findIndex((pdf) => pdf.id === pdfId);
  const neighbor = siblings[index + direction];
  if (!neighbor) return;

  const supabase = await createClient();
  const [first, second] = await Promise.all([
    supabase.from("course_pdfs").update({ sort_order: neighbor.sort_order }).eq("id", current.id),
    supabase.from("course_pdfs").update({ sort_order: current.sort_order }).eq("id", neighbor.id),
  ]);
  raiseDb(first.error);
  raiseDb(second.error);
}

export async function getLessonForViewer(courseId: string, pdfId: string, user: SessionUser) {
  const [course, pdfs] = await Promise.all([getCourse(courseId), listCoursePdfs(courseId)]);
  const pdf = pdfs.find((p) => p.id === pdfId);
  if (!course || !pdf || pdf.course_id !== courseId) {
    return { ok: false as const, reason: "missing" as const };
  }

  const allowed = user.role === "admin" || (await hasCompletedPurchase(user.id, courseId));
  if (!allowed) return { ok: false as const, reason: "forbidden" as const };

  const lessons: LessonLink[] = pdfs.map((item) => ({
    id: item.id,
    title: item.title,
    summary: item.summary,
    module_title: item.module_title,
    sort_order: item.sort_order,
    lesson_type: item.lesson_type,
    video_url: item.video_url,
    duration_seconds: item.duration_seconds,
    completion_mode: item.completion_mode,
    passing_score: item.passing_score,
  }));

  const isVideoOnly = pdf.lesson_type === "video" && !pdf.file_path;
  let src = isVideoOnly ? "" : `/api/content/${pdf.id}`;
  if (pdf.file_path.startsWith("storage:")) {
    const admin = createAdminClient();
    if (!admin) throw new Error("SUPABASE_SERVICE_ROLE_KEY is required to access course PDFs.");
    const { data, error } = await admin.storage
      .from("course-pdfs")
      .createSignedUrl(pdf.file_path.slice("storage:".length), 60 * 60);
    raiseDb(error);
    src = data?.signedUrl ?? src;
  } else if (pdf.file_path.startsWith("http://") || pdf.file_path.startsWith("https://")) {
    src = pdf.file_path;
  }

  return {
    ok: true as const,
    course,
    lesson: {
      id: pdf.id,
      title: pdf.title,
      summary: pdf.summary,
      module_title: pdf.module_title,
      sort_order: pdf.sort_order,
      lesson_type: pdf.lesson_type,
      video_url: pdf.video_url,
      duration_seconds: pdf.duration_seconds,
      completion_mode: pdf.completion_mode,
      passing_score: pdf.passing_score,
    },
    lessons,
    src,
  };
}

export async function readPdfResponse(pdfId: string, user: SessionUser) {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const { data: pdfRow, error } = await supabase.from("course_pdfs").select("*").eq("id", pdfId).maybeSingle();
  raiseDb(error);
  if (!pdfRow) return null;

  const pdf = mapPdf(pdfRow as Record<string, unknown>);
  const allowed = user.role === "admin" || (await hasCompletedPurchase(user.id, pdf.course_id));
  if (!allowed) return { forbidden: true as const };

  const course = await getCourse(pdf.course_id);
  const bytes = buildLessonPdf({
    courseTitle: course?.title ?? "Course Lesson",
    moduleTitle: pdf.module_title,
    title: pdf.title,
    summary: pdf.summary ?? "",
  });

  return { bytes, filename: `${pdf.title}.pdf` };
}

async function resolveExtraTargetTitles(
  client: ReturnType<typeof createAdminClient> | Awaited<ReturnType<typeof createClient>>,
  rows: Array<Record<string, unknown>>,
) {
  if (!client) {
    return {
      bundleMap: new Map<string, { title: string; thumbnail_url: string | null }>(),
      resourceTitleMap: new Map<string, string>(),
    };
  }
  const bundleIds = Array.from(
    new Set(rows.map((r) => (r.bundle_id ? String(r.bundle_id) : "")).filter(Boolean)),
  );
  const resourceIds = Array.from(
    new Set(rows.map((r) => (r.resource_id ? String(r.resource_id) : "")).filter(Boolean)),
  );

  const [bundlesRes, resourcesRes] = await Promise.all([
    bundleIds.length
      ? client.from("bundles").select("id, title, thumbnail_url").in("id", bundleIds)
      : Promise.resolve({ data: [], error: null }),
    resourceIds.length
      ? client.from("resources").select("id, title").in("id", resourceIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const bundleMap = new Map<string, { title: string; thumbnail_url: string | null }>();
  if (!bundlesRes.error) {
    for (const row of bundlesRes.data ?? []) {
      bundleMap.set(String(row.id), {
        title: String(row.title ?? "Bundle"),
        thumbnail_url: row.thumbnail_url == null ? null : String(row.thumbnail_url),
      });
    }
  }

  const resourceTitleMap = new Map<string, string>();
  if (!resourcesRes.error) {
    for (const row of resourcesRes.data ?? []) {
      resourceTitleMap.set(String(row.id), String(row.title ?? "Resource"));
    }
  }

  return { bundleMap, resourceTitleMap };
}

export async function recordPayment(input: {
  user_id: string;
  item_type?: PurchaseItemType;
  course_id?: string | null;
  bundle_id?: string | null;
  resource_id?: string | null;
  amount_paid: number;
  payment_status: PaymentStatus;
  payment_reference: string;
}): Promise<string> {
  const admin = createAdminClient();
  if (!admin) throw new Error("SUPABASE_SERVICE_ROLE_KEY is required to record purchases.");
  const now = new Date().toISOString();
  const itemType: PurchaseItemType = input.item_type ?? "course";

  const targetCol =
    itemType === "bundle" ? "bundle_id" : itemType === "resource" ? "resource_id" : "course_id";
  const targetId =
    itemType === "bundle"
      ? input.bundle_id ?? ""
      : itemType === "resource"
      ? input.resource_id ?? ""
      : input.course_id ?? "";

  if (!targetId) {
    throw new Error(`Missing ${targetCol} for payment.`);
  }

  const { data: existing, error: readError } = await admin
    .from("purchases")
    .select("id")
    .eq("user_id", input.user_id)
    .eq(targetCol, targetId)
    .maybeSingle();

  if (isMissingSchemaObject(readError) && itemType !== "course") {
    throw new Error(
      "Marketplace checkout requires supabase/migrations/006_certificates_marketplace.sql in Supabase SQL editor.",
    );
  }
  raiseDb(readError);

  const syncAccess = async (purchaseId: string) => {
    if (itemType === "course") {
      await syncEnrollmentForPurchase({
        userId: input.user_id,
        courseId: targetId,
        purchaseId,
        status: input.payment_status,
      });
    } else if (itemType === "bundle") {
      await syncBundleEnrollments({
        userId: input.user_id,
        bundleId: targetId,
        purchaseId,
        status: input.payment_status,
      });
    }
  };

  if (existing) {
    const { error } = await admin
      .from("purchases")
      .update({
        amount_paid: input.amount_paid,
        payment_status: input.payment_status,
        payment_reference: input.payment_reference,
      })
      .eq("id", existing.id);
    raiseDb(error);
    await syncAccess(String(existing.id));
    return String(existing.id);
  }

  const id = crypto.randomUUID();
  const baseFields = {
    id,
    user_id: input.user_id,
    amount_paid: input.amount_paid,
    payment_status: input.payment_status,
    payment_reference: input.payment_reference,
    purchased_at: now,
  };
  const { error } =
    itemType === "course"
      ? await admin.from("purchases").insert({ ...baseFields, course_id: targetId })
      : itemType === "bundle"
      ? await admin
          .from("purchases")
          .insert({ ...baseFields, item_type: "bundle", bundle_id: targetId })
      : await admin
          .from("purchases")
          .insert({ ...baseFields, item_type: "resource", resource_id: targetId });
  if (isMissingSchemaObject(error) && itemType !== "course") {
    throw new Error(
      "Marketplace checkout requires supabase/migrations/006_certificates_marketplace.sql in Supabase SQL editor.",
    );
  }
  raiseDb(error);
  await syncAccess(id);

  return id;
}

export async function listMyLearning(userId: string): Promise<LearningItem[]> {
  const overview = await getStudentDashboardOverview(userId);
  return overview.courses;
}

export async function listUsers(): Promise<(SessionUser & { created_at: string })[]> {
  const admin = createAdminClient();
  if (!admin) {
    const supabase = await createClient();
    const { data, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
    raiseDb(error);
    return (data ?? []).map((row) => ({
      id: String(row.id),
      email: "",
      full_name: row.full_name,
      avatar_url: row.avatar_url,
      role: row.role === "admin" ? "admin" : "user",
      created_at: String(row.created_at),
    }));
  }

  const [{ data: profiles, error }, authList] = await Promise.all([
    admin.from("profiles").select("*").order("created_at", { ascending: false }),
    admin.auth.admin.listUsers({ perPage: 200 }),
  ]);
  raiseDb(error);

  const emails = new Map((authList.data?.users ?? []).map((user) => [user.id, user.email ?? ""]));
  return (profiles ?? []).map((row) => ({
    id: String(row.id),
    email: emails.get(String(row.id)) ?? "",
    full_name: row.full_name == null ? null : String(row.full_name),
    avatar_url: row.avatar_url == null ? null : String(row.avatar_url),
    role: row.role === "admin" ? "admin" : "user",
    created_at: String(row.created_at),
  }));
}

export async function getUserDetail(userId: string): Promise<UserDetail | null> {
  const users = await listUsers();
  const profile = users.find((user) => user.id === userId);
  if (!profile) return null;

  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const { data, error } = await supabase
    .from("purchases")
    .select("*, courses(title)")
    .eq("user_id", userId)
    .order("purchased_at", { ascending: false });
  raiseDb(error);

  const rows = (data ?? []) as Array<
    Record<string, unknown> & { courses?: { title?: string } | null }
  >;
  const { bundleMap, resourceTitleMap } = await resolveExtraTargetTitles(supabase, rows);

  return {
    profile,
    purchases: rows.map((record) => {
      const bundleId = record.bundle_id ? String(record.bundle_id) : null;
      const resourceId = record.resource_id ? String(record.resource_id) : null;
      const title =
        record.courses?.title ??
        (bundleId ? `Bundle: ${bundleMap.get(bundleId)?.title ?? "Package"}` : null) ??
        (resourceId ? `Resource: ${resourceTitleMap.get(resourceId) ?? "Material"}` : null) ??
        "Course";

      return {
        id: String(record.id),
        course_id: record.course_id ? String(record.course_id) : null,
        course_title: title,
        amount: Number(record.amount_paid ?? 0),
        status: record.payment_status as PaymentStatus,
        purchased_at: String(record.purchased_at),
      };
    }),
  };
}

export async function updateUserProfile(userId: string, input: { full_name: string; role: Role }): Promise<void> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: input.full_name, role: input.role, updated_at: new Date().toISOString() })
    .eq("id", userId);
  raiseDb(error);
}

export async function getAdminStats(): Promise<AdminStats> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());

  const [profiles, courses, purchases] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("courses").select("is_published"),
    supabase
      .from("purchases")
      .select("*, courses(title), profiles(full_name)")
      .order("purchased_at", { ascending: false })
      .limit(20),
  ]);
  raiseDb(profiles.error);
  raiseDb(courses.error);
  raiseDb(purchases.error);

  const courseRows = (courses.data ?? []) as { is_published: boolean }[];
  const purchaseRows = (purchases.data ?? []) as Array<
    Record<string, unknown> & {
      id: string;
      user_id: string;
      course_id: string | null;
      bundle_id?: string | null;
      resource_id?: string | null;
      amount_paid: number;
      payment_status: PaymentStatus;
      purchased_at: string;
      courses?: { title?: string } | { title?: string }[] | null;
      profiles?: { full_name?: string } | { full_name?: string }[] | null;
    }
  >;
  const { bundleMap, resourceTitleMap } = await resolveExtraTargetTitles(supabase, purchaseRows);
  const completed = purchaseRows.filter((purchase) => purchase.payment_status === "completed");

  return {
    users: profiles.count ?? 0,
    courses: courseRows.length,
    published: courseRows.filter((course) => course.is_published).length,
    enrollments: completed.length,
    revenue: completed.reduce((sum, purchase) => sum + Number(purchase.amount_paid), 0),
    recent: purchaseRows.slice(0, 6).map((purchase) => {
      const learner = Array.isArray(purchase.profiles) ? purchase.profiles[0]?.full_name : purchase.profiles?.full_name;
      const course = Array.isArray(purchase.courses) ? purchase.courses[0]?.title : purchase.courses?.title;
      const bundleTitle = purchase.bundle_id ? bundleMap.get(String(purchase.bundle_id))?.title : undefined;
      const resourceTitle = purchase.resource_id ? resourceTitleMap.get(String(purchase.resource_id)) : undefined;
      return {
        id: String(purchase.id),
        learner: learner || "Learner",
        course:
          course ||
          (bundleTitle ? `Bundle: ${bundleTitle}` : resourceTitle ? `Resource: ${resourceTitle}` : "Order"),
        amount: Number(purchase.amount_paid),
        status: purchase.payment_status,
        purchased_at: purchase.purchased_at,
      };
    }),
  };
}

export async function listAllStudents(): Promise<StudentUser[]> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());

  const [{ data: profiles, error }, { data: purchases }, authList] = await Promise.all([
    supabase.from("profiles").select("*").order("created_at", { ascending: false }),
    supabase.from("purchases").select("user_id, amount_paid, payment_status"),
    admin ? admin.auth.admin.listUsers({ perPage: 500 }) : Promise.resolve({ data: { users: [] } }),
  ]);
  raiseDb(error);

  const emails = new Map((authList?.data?.users ?? []).map((u) => [u.id, u.email ?? ""]));
  const userStats = new Map<string, { count: number; spent: number }>();

  for (const p of purchases || []) {
    if (p.payment_status !== "completed") continue;
    const cur = userStats.get(p.user_id) || { count: 0, spent: 0 };
    cur.count++;
    cur.spent += Number(p.amount_paid);
    userStats.set(p.user_id, cur);
  }

  return (profiles ?? []).map((row) => ({
    id: String(row.id),
    email: emails.get(String(row.id)) ?? "",
    full_name: row.full_name == null ? null : String(row.full_name),
    avatar_url: row.avatar_url == null ? null : String(row.avatar_url),
    role: row.role === "admin" ? "admin" : "user",
    created_at: String(row.created_at),
    enrolled_count: userStats.get(String(row.id))?.count || 0,
    total_spent: userStats.get(String(row.id))?.spent || 0,
  }));
}

export async function listAllSubscriptions(): Promise<SubscriptionItem[]> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());

  const [{ data, error }, authList] = await Promise.all([
    supabase
      .from("purchases")
      .select("*, courses(id, title, thumbnail_url, price), profiles(id, full_name, role)")
      .order("purchased_at", { ascending: false }),
    admin ? admin.auth.admin.listUsers({ perPage: 500 }) : Promise.resolve({ data: { users: [] } }),
  ]);
  raiseDb(error);

  const emails = new Map((authList?.data?.users ?? []).map((u) => [u.id, u.email ?? ""]));
  const rawRows = (data ?? []) as Array<Record<string, unknown>>;
  const { bundleMap, resourceTitleMap } = await resolveExtraTargetTitles(supabase, rawRows);

  return rawRows.map((row) => {
    const record = row as unknown as {
      id: string;
      user_id: string;
      item_type?: PurchaseItemType;
      course_id: string | null;
      bundle_id?: string | null;
      resource_id?: string | null;
      amount_paid: number;
      payment_status: PaymentStatus;
      payment_reference: string | null;
      purchased_at: string;
      courses?: { id?: string; title?: string; thumbnail_url?: string | null; price?: number } | { id?: string; title?: string; thumbnail_url?: string | null; price?: number }[] | null;
      profiles?: { id?: string; full_name?: string | null; role?: string } | { id?: string; full_name?: string | null; role?: string }[] | null;
    };

    const course = Array.isArray(record.courses) ? record.courses[0] : record.courses;
    const profile = Array.isArray(record.profiles) ? record.profiles[0] : record.profiles;
    const bundleInfo = record.bundle_id ? bundleMap.get(String(record.bundle_id)) : undefined;
    const resourceTitle = record.resource_id ? resourceTitleMap.get(String(record.resource_id)) : undefined;

    return {
      id: String(record.id),
      user_id: String(record.user_id),
      item_type: record.item_type ?? (record.bundle_id ? "bundle" : record.resource_id ? "resource" : "course"),
      course_id: record.course_id ? String(record.course_id) : null,
      bundle_id: record.bundle_id ? String(record.bundle_id) : null,
      resource_id: record.resource_id ? String(record.resource_id) : null,
      student_name: profile?.full_name || "Learner",
      student_email: emails.get(String(record.user_id)) || "",
      course_title:
        course?.title ||
        (bundleInfo ? `Bundle: ${bundleInfo.title}` : resourceTitle ? `Resource: ${resourceTitle}` : "Order"),
      course_thumbnail: course?.thumbnail_url || bundleInfo?.thumbnail_url || null,
      amount_paid: Number(record.amount_paid ?? 0),
      payment_status: record.payment_status,
      payment_reference: record.payment_reference,
      purchased_at: String(record.purchased_at),
    };
  });
}

export async function updateSubscriptionStatus(id: string, status: PaymentStatus): Promise<void> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const { data, error } = await supabase
    .from("purchases")
    .update({ payment_status: status })
    .eq("id", id)
    .select("*")
    .maybeSingle();
  raiseDb(error);

  if (data) {
    if (data.bundle_id) {
      await syncBundleEnrollments({
        userId: String(data.user_id),
        bundleId: String(data.bundle_id),
        purchaseId: String(data.id),
        status,
      });
    } else if (data.course_id) {
      await syncEnrollmentForPurchase({
        userId: String(data.user_id),
        courseId: String(data.course_id),
        purchaseId: String(data.id),
        status,
      });
    }
  }
}
