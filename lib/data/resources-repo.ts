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
import { hasEnrollmentOrPurchase } from "@/lib/data/progress-repo";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ResourceItem, ResourceType, SessionUser } from "@/lib/types";

const ALLOWED_EXTENSIONS = [
  ".pdf",
  ".epub",
  ".doc",
  ".docx",
  ".ppt",
  ".pptx",
  ".xls",
  ".xlsx",
  ".csv",
  ".txt",
  ".md",
  ".zip",
];

function assertResourceSchema(error: { message?: string; code?: string } | null) {
  if (isMissingSchemaObject(error)) {
    throw new Error(
      "Resource Library tables are not in the database yet. Run supabase/migrations/004_resource_library.sql in the Supabase SQL editor.",
    );
  }
}

async function listUserEnrolledCourseIds(userId: string): Promise<Set<string>> {
  const supabase = await createClient();
  const [enrollmentsRes, purchasesRes] = await Promise.all([
    supabase.from("enrollments").select("course_id").eq("user_id", userId),
    supabase
      .from("purchases")
      .select("course_id")
      .eq("user_id", userId)
      .eq("payment_status", "completed"),
  ]);

  const set = new Set<string>();
  if (!enrollmentsRes.error) {
    for (const row of enrollmentsRes.data ?? []) set.add(String(row.course_id));
  }
  if (!purchasesRes.error) {
    for (const row of purchasesRes.data ?? []) set.add(String(row.course_id));
  }
  return set;
}

/** Uploads a study material file into the private course-resources storage bucket. */
export async function storeResourceFile(
  scopeKey: string,
  file: File,
): Promise<{ filePath: string; fileName: string; fileSizeBytes: number }> {
  if (file.size <= 0) throw new Error("The selected file is empty.");
  if (file.size > 25 * 1024 * 1024) throw new Error("Resource files must be 25 MB or smaller.");

  const originalName = file.name.trim() || "resource.pdf";
  const lower = originalName.toLowerCase();
  const extMatch = ALLOWED_EXTENSIONS.find((ext) => lower.endsWith(ext));
  if (!extMatch) {
    throw new Error(`Unsupported file format. Allowed: ${ALLOWED_EXTENSIONS.join(", ")}`);
  }

  const admin = createAdminClient();
  if (!admin) throw new Error("SUPABASE_SERVICE_ROLE_KEY is required to upload resource files.");

  const bytes = Buffer.from(await file.arrayBuffer());
  const storagePath = `${scopeKey || "general"}/${crypto.randomUUID()}${extMatch}`;
  const { error } = await admin.storage.from("course-resources").upload(storagePath, bytes, {
    contentType: file.type || "application/octet-stream",
    upsert: false,
  });

  if (error) {
    if (/bucket.*not found/i.test(error.message)) {
      throw new Error(
        "Storage bucket 'course-resources' was not found. Run supabase/migrations/004_resource_library.sql first.",
      );
    }
    throw new Error(error.message);
  }

  return {
    filePath: `storage:${storagePath}`,
    fileName: originalName,
    fileSizeBytes: file.size,
  };
}

/** Lists published resources visible to the learner along with download eligibility. */
export async function listStudentResources(
  userId: string,
  isAdmin = false,
): Promise<{ items: ResourceItem[]; subjects: string[]; supported: boolean }> {
  const supabase = await createClient();
  const [res, enrolledIds] = await Promise.all([
    supabase
      .from("resources")
      .select("*, courses(title)")
      .eq("is_published", true)
      .order("created_at", { ascending: false }),
    isAdmin ? Promise.resolve(new Set<string>()) : listUserEnrolledCourseIds(userId),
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
  if (filePath.startsWith("storage:") && admin) {
    await admin.storage
      .from("course-resources")
      .remove([filePath.slice("storage:".length)]);
  }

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

  const allowed =
    user.role === "admin" ||
    resource.is_free ||
    (resource.course_id
      ? await hasEnrollmentOrPurchase(user.id, resource.course_id)
      : resource.price <= 0);

  if (!allowed) {
    return { ok: false as const, reason: "forbidden" as const };
  }

  let url = resource.file_path;
  if (resource.file_path.startsWith("storage:")) {
    if (!admin) throw new Error("SUPABASE_SERVICE_ROLE_KEY is required to download resources.");
    const objectPath = resource.file_path.slice("storage:".length);
    const { data: signed, error: signError } = await admin.storage
      .from("course-resources")
      .createSignedUrl(objectPath, 60 * 60, {
        download: resource.file_name || true,
      });
    raiseDb(signError);
    if (!signed?.signedUrl) {
      return { ok: false as const, reason: "missing" as const };
    }
    url = signed.signedUrl;
  }

  if (admin) {
    await admin
      .from("resources")
      .update({ download_count: resource.download_count + 1 })
      .eq("id", resource.id);
  }

  return { ok: true as const, url, resource };
}
