"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/current-user";
import {
  createResource,
  deleteResource,
  storeResourceFile,
  toggleResourcePublished,
} from "@/lib/data/repository";
import type { ActionState } from "@/lib/types";
import { resourceSchema } from "@/lib/validators";

function refreshResourcePaths() {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/resources");
  revalidatePath("/admin/resources");
}

export async function createResourceAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = resourceSchema.safeParse({
    course_id: formData.get("course_id") || "",
    subject: formData.get("subject"),
    resource_type: formData.get("resource_type") || "notes",
    title: formData.get("title"),
    description: formData.get("description") || "",
    external_url: formData.get("external_url") || "",
    is_free: formData.get("is_free") === "on",
    price: formData.get("price") || 0,
    is_published: formData.get("is_published") === "on",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the resource details and try again." };
  }

  const file = formData.get("file");
  const hasFile = file instanceof File && file.size > 0;
  const externalUrl = parsed.data.external_url?.trim() || "";

  if (!hasFile && !externalUrl) {
    return { error: "Upload a study file or provide an external resource URL." };
  }

  try {
    let filePath = externalUrl;
    let fileName: string | null = null;
    let fileSizeBytes: number | null = null;

    if (hasFile) {
      const stored = await storeResourceFile(parsed.data.course_id || "library", file);
      filePath = stored.filePath;
      fileName = stored.fileName;
      fileSizeBytes = stored.fileSizeBytes;
    }

    const res = await createResource({
      courseId: parsed.data.course_id || null,
      subject: parsed.data.subject,
      resourceType: parsed.data.resource_type,
      title: parsed.data.title,
      description: parsed.data.description || null,
      filePath,
      fileName,
      fileSizeBytes,
      isFree: parsed.data.is_free,
      price: parsed.data.price,
      isPublished: parsed.data.is_published,
      notifyStudents: formData.get("notify_students") === "on",
      createdBy: admin.id,
    });

    refreshResourcePaths();
    return {
      ok: true,
      message:
        res.notifiedCount > 0
          ? `Resource added and ${res.notifiedCount} learner(s) notified.`
          : "Resource added to library.",
    };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save resource." };
  }
}

export async function toggleResourcePublishAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const isPublished = formData.get("is_published") === "true";
  if (!id) return;
  await toggleResourcePublished(id, isPublished);
  refreshResourcePaths();
}

export async function deleteResourceAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await deleteResource(id);
  refreshResourcePaths();
}
