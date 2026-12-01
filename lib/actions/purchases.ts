"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireUser } from "@/lib/auth/current-user";
import {
  getCourse,
  getPublishedResourceById,
  hasCompletedPurchase,
  listPurchasedResourceIds,
  recordPayment,
  updateSubscriptionStatus,
} from "@/lib/data/repository";
import type { PaymentStatus } from "@/lib/types";

export async function purchaseCourse(formData: FormData) {
  const user = await requireUser();
  const courseId = String(formData.get("course_id") ?? "");
  const course = await getCourse(courseId);
  if (!course || (!course.is_published && user.role !== "admin")) {
    redirect("/courses");
  }
  if (await hasCompletedPurchase(user.id, courseId)) {
    redirect(`/dashboard/courses/${courseId}`);
  }
  try {
    await recordPayment({
      user_id: user.id,
      course_id: courseId,
      amount_paid: course.price,
      payment_status: "completed",
      payment_reference: `meridian_${crypto.randomUUID()}`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Enrollment failed.";
    redirect(`/courses/${courseId}/checkout?error=${encodeURIComponent(message)}`);
  }
  revalidatePath("/dashboard");
  revalidatePath(`/courses/${courseId}`);
  redirect(`/dashboard/courses/${courseId}?enrolled=1`);
}

export async function purchaseResourceAction(formData: FormData) {
  const user = await requireUser();
  const resourceId = String(formData.get("resource_id") ?? "").trim();
  const { resource } = await getPublishedResourceById(resourceId);
  if (!resource) {
    redirect("/courses?tab=resources");
  }

  const owned = await listPurchasedResourceIds(user.id);
  if (owned.has(resource.id)) {
    redirect("/dashboard/resources");
  }

  try {
    await recordPayment({
      user_id: user.id,
      item_type: "resource",
      resource_id: resource.id,
      amount_paid: resource.is_free ? 0 : resource.price,
      payment_status: "completed",
      payment_reference: `resource_${crypto.randomUUID()}`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Resource unlock failed.";
    redirect(`/resources/${resource.id}/checkout?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/dashboard/resources");
  revalidatePath("/courses");
  redirect("/dashboard/resources");
}

export async function updateSubscriptionStatusAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = formData.get("status") as PaymentStatus;
  if (!id || !status) return;
  await updateSubscriptionStatus(id, status);
  revalidatePath("/admin");
  revalidatePath("/admin/subscriptions");
}
