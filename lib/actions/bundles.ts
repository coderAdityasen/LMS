"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireUser } from "@/lib/auth/current-user";
import {
  createBundle,
  deleteBundle,
  getBundleByIdOrSlug,
  hasCompletedBundlePurchase,
  recordPayment,
  toggleBundlePublished,
} from "@/lib/data/repository";
import type { ActionState } from "@/lib/types";
import { bundleSchema } from "@/lib/validators";

function refreshBundlePaths(bundleSlug?: string) {
  revalidatePath("/courses");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/courses");
  revalidatePath("/admin/bundles");
  if (bundleSlug) {
    revalidatePath(`/bundles/${bundleSlug}`);
  }
}

export async function createBundleAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireAdmin();
  const courseIds = formData
    .getAll("course_ids")
    .map(String)
    .filter(Boolean);

  const compareRaw = String(formData.get("compare_at_price") ?? "").trim();
  const parsed = bundleSchema.safeParse({
    title: formData.get("title"),
    slug: formData.get("slug") || "",
    description: formData.get("description") || "",
    thumbnail_url: formData.get("thumbnail_url") || "",
    price: formData.get("price") ?? 0,
    compare_at_price: compareRaw ? Number(compareRaw) : undefined,
    includes_live_classes: formData.get("includes_live_classes") === "on",
    includes_recordings: formData.get("includes_recordings") === "on",
    includes_resources: formData.get("includes_resources") === "on",
    is_published: formData.get("is_published") === "on",
    course_ids: courseIds,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the bundle details and try again." };
  }

  try {
    const res = await createBundle({
      title: parsed.data.title,
      slug: parsed.data.slug || undefined,
      description: parsed.data.description || null,
      thumbnailUrl: parsed.data.thumbnail_url || null,
      price: parsed.data.price,
      compareAtPrice: parsed.data.compare_at_price ?? null,
      includesLiveClasses: parsed.data.includes_live_classes,
      includesRecordings: parsed.data.includes_recordings,
      includesResources: parsed.data.includes_resources,
      isPublished: parsed.data.is_published,
      courseIds: parsed.data.course_ids,
      notifyStudents: formData.get("notify_students") === "on",
      createdBy: admin.id,
    });

    refreshBundlePaths(res.slug);
    return {
      ok: true,
      message:
        res.notifiedCount > 0
          ? `Bundle published and ${res.notifiedCount} learner(s) notified.`
          : "Bundled package saved.",
    };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save bundle." };
  }
}

export async function toggleBundlePublishAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const isPublished = formData.get("is_published") === "true";
  if (!id) return;
  await toggleBundlePublished(id, isPublished);
  refreshBundlePaths();
}

export async function deleteBundleAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await deleteBundle(id);
  refreshBundlePaths();
}

export async function purchaseBundleAction(formData: FormData) {
  const user = await requireUser();
  const bundleKey = String(formData.get("bundle_id") ?? "").trim();
  const { bundle } = await getBundleByIdOrSlug(bundleKey, user.role === "admin");
  if (!bundle) {
    redirect("/courses?tab=bundles");
  }

  if (await hasCompletedBundlePurchase(user.id, bundle.id)) {
    redirect("/dashboard/courses");
  }

  try {
    await recordPayment({
      user_id: user.id,
      item_type: "bundle",
      bundle_id: bundle.id,
      amount_paid: bundle.price,
      payment_status: "completed",
      payment_reference: `bundle_${crypto.randomUUID()}`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Bundle checkout failed.";
    redirect(`/bundles/${bundle.slug}/checkout?error=${encodeURIComponent(message)}`);
  }

  refreshBundlePaths(bundle.slug);
  redirect("/dashboard/courses?bundle_enrolled=1");
}
