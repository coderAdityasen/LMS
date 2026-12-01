"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/current-user";
import { claimCourseCertificate } from "@/lib/data/repository";
import type { ActionState } from "@/lib/types";

export async function claimCertificateAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const courseId = String(formData.get("course_id") ?? "").trim();
  if (!courseId) return { error: "Missing course ID." };

  try {
    const cert = await claimCourseCertificate({ user, courseId });
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/certificates");
    return {
      ok: true,
      message: `Certificate issued (${cert.certificate_code})! Ready to download and verify.`,
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Could not claim certificate.",
    };
  }
}
