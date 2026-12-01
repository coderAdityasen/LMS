import {
  listPurchasedResourceIds,
} from "@/lib/data/bundles-repo";
import {
  isDbUnavailable,
  isMissingSchemaObject,
  mapResource,
  raiseDb,
} from "@/lib/data/mappers";
import {
  dispatchNotifications,
  resolveAudienceUserIds,
} from "@/lib/data/notifications-repo";
import {
  hasEnrollmentOrPurchase,
  listUserEnrolledCourseIds,
} from "@/lib/data/enrollment-access";
import {
  DOCUMENT_EXTENSIONS,
  removePrivateBucketFile,
  resolvePrivateFileUrl,
  uploadPrivateBucketFile,
} from "@/lib/data/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ResourceItem, ResourceType, SessionUser } from "@/lib/types";

const RESOURCE_MIGRATION_HINT = "Run supabase/migrations/004_resource_library.sql first.";

function assertResourceSchema(error: { message?: string; code?: string } | null) {
  if (isMissingSchemaObject(error)) {
    throw new Error(
      "Resource Library tables are not in the database yet. Run supabase/migrations/004_resource_library.sql in the Supabase SQL editor.",
    );
  }
}

/** Uploads a study material file into the private course-resources storage bucket. */
export async function storeResourceFile(
  scopeKey: string,
  file: File,
): Promise<{ filePath: string; fileName: string; fileSizeBytes: number }> {
  return uploadPrivateBucketFile({
    bucket: "course-resources",
    scopeKey,
    file,
    maxBytes: 25 * 1024 * 1024,
    allowedExtensions: DOCUMENT_EXTENSIONS,
    migrationHint: RESOURCE_MIGRATION_HINT,
  });
}

/** Lists published resources visible to the learner along with download eligibility. */
export async function listStudentResources(
  userId: string,
  isAdmin = false,
): Promise<{ items: ResourceItem[]; subjects: string[]; supported: boolean }> {
  const supabase = await createClient();
  const [res, enrolledIds, purchasedResourceIds] = await Promise.all([
    supabase
      .from("resources")
      .select("*, courses(title)")
      .eq("is_published", true)
      .order("created_at", { ascending: false }),
    isAdmin ? Promise.resolve(new Set<string>()) : listUserEnrolledCourseIds(userId),
    isAdmin ? Promise.resolve(new Set<string>()) : listPurchasedResourceIds(userId),
  ]);

  if (isMissingSchemaObject(res.error) || isDbUnavailable(res.error)) {
    return { items: [], subjects: [], supported: false };
  }
  raiseDb(res.error);

  const subjectSet = new Set<string>();
  const items = (res.data ?? []).map((row) => {
    const mapped = mapResource(row as Record<string, unknown>);
    subjectSet.add(mapped.subject);
    const canDownload =
      isAdmin ||
      mapped.is_free ||
      purchasedResourceIds.has(mapped.id) ||
      (mapped.course_id ? enrolledIds.has(mapped.course_id) : mapped.price <= 0);
    return { ...mapped, can_download: canDownload };
  });

  return {
    items,
    subjects: Array.from(subjectSet).sort((a, b) => a.localeCompare(b)),
    supported: true,
  };
}

/** Lists all resources (including drafts) for the admin Resource Library console. */
export async function listAllResources(): Promise<{
  items: ResourceItem[];
  supported: boolean;
}> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const { data, error } = await supabase
    .from("resources")
    .select("*, courses(title)")
    .order("created_at", { ascending: false });

  if (isMissingSchemaObject(error) || isDbUnavailable(error)) {
    return { items: [], supported: false };
  }
  raiseDb(error);

  return {
    items: (data ?? []).map((row) => mapResource(row as Record<string, unknown>)),
    supported: true,
  };
}

/** Creates a resource entry and notifies eligible learners if published with notifications enabled. */
export async function createResource(input: {
  courseId: string | null;
  subject: string;
  resourceType: ResourceType;
  title: string;
  description: string | null;
  filePath: string;
  fileName: string | null;
  fileSizeBytes: number | null;
  isFree: boolean;
  price: number;
  isPublished: boolean;
  notifyStudents: boolean;
  createdBy: string;
}): Promise<{ id: string; notifiedCount: number }> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const id = crypto.randomUUID();

  const { error } = await supabase.from("resources").insert({
    id,
    course_id: input.courseId,
    subject: input.subject,
    resource_type: input.resourceType,
    title: input.title,
    description: input.description,
    file_path: input.filePath,
    file_name: input.fileName,
    file_size_bytes: input.fileSizeBytes,
    is_free: input.isFree,
    price: input.isFree ? 0 : input.price,
    is_published: input.isPublished,
    created_by: input.createdBy,
  });

  assertResourceSchema(error);
  raiseDb(error);

  let notifiedCount = 0;
  if (input.isPublished && input.notifyStudents) {
    const userIds = await resolveAudienceUserIds(input.isFree ? null : input.courseId);
    notifiedCount = await dispatchNotifications({
      userIds,
      type: "new_content",
      title: `New study resource: ${input.title}`,
      message: `${input.subject} · ${input.resourceType.replace("_", " ")}`,
      href: "/dashboard/resources",
    });
  }

  return { id, notifiedCount };
}

/** Toggles published visibility of a resource. */
export async function toggleResourcePublished(id: string, isPublished: boolean): Promise<void> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const { error } = await supabase
    .from("resources")
    .update({ is_published: isPublished })
    .eq("id", id);
  assertResourceSchema(error);
  raiseDb(error);
}

/** Removes a resource record and cleans up its private storage object when present. */
export async function deleteResource(id: string): Promise<void> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());

  const { data: existing, error: readErr } = await supabase
    .from("resources")
    .select("id, file_path")
    .eq("id", id)
    .maybeSingle();

  if (isMissingSchemaObject(readErr)) return;
  raiseDb(readErr);
  if (!existing) return;

  const filePath = String(existing.file_path ?? "");
  await removePrivateBucketFile("course-resources", filePath);

  const { error } = await supabase.from("resources").delete().eq("id", id);
  raiseDb(error);
}

/** Authorizes download access, increments download_count, and returns a signed or external URL. */
export async function getResourceDownloadUrl(resourceId: string, user: SessionUser) {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());

  const { data, error } = await supabase
    .from("resources")
    .select("*, courses(title)")
    .eq("id", resourceId)
    .maybeSingle();

  if (isMissingSchemaObject(error)) return { ok: false as const, reason: "missing" as const };
  raiseDb(error);
  if (!data) return { ok: false as const, reason: "missing" as const };

  const resource = mapResource(data as Record<string, unknown>);
  if (!resource.is_published && user.role !== "admin") {
    return { ok: false as const, reason: "missing" as const };
  }

  let allowed =
    user.role === "admin" ||
    resource.is_free ||
    (resource.course_id
      ? await hasEnrollmentOrPurchase(user.id, resource.course_id)
      : resource.price <= 0);

  if (!allowed && resource.price > 0) {
    const purchasedIds = await listPurchasedResourceIds(user.id);
    allowed = purchasedIds.has(resource.id);
  }

  if (!allowed) {
    return { ok: false as const, reason: "forbidden" as const };
  }

  const url = await resolvePrivateFileUrl({
    bucket: "course-resources",
    filePath: resource.file_path,
    fileName: resource.file_name,
  });
  if (!url) {
    return { ok: false as const, reason: "missing" as const };
  }

  if (admin) {
    await admin
      .from("resources")
      .update({ download_count: resource.download_count + 1 })
      .eq("id", resource.id);
  }

  return { ok: true as const, url, resource };
}
