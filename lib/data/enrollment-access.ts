import { isDbUnavailable, isMissingSchemaObject, raiseDb } from "@/lib/data/mappers";
import { createClient } from "@/lib/supabase/server";

/** Lists all course IDs a learner can access via enrollments or completed purchases. */
export async function listUserEnrolledCourseIds(userId: string): Promise<Set<string>> {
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

/** Checks whether a learner has course access via enrollments or completed purchases. */
export async function hasEnrollmentOrPurchase(userId: string, courseId: string): Promise<boolean> {
  const supabase = await createClient();

  const enrollment = await supabase
    .from("enrollments")
    .select("id")
    .eq("user_id", userId)
    .eq("course_id", courseId)
    .maybeSingle();

  if (!enrollment.error && enrollment.data) return true;
  if (enrollment.error && !isMissingSchemaObject(enrollment.error) && !isDbUnavailable(enrollment.error)) {
    raiseDb(enrollment.error);
  }

  const purchase = await supabase
    .from("purchases")
    .select("id")
    .eq("user_id", userId)
    .eq("course_id", courseId)
    .eq("payment_status", "completed")
    .maybeSingle();

  if (isDbUnavailable(purchase.error)) return false;
  raiseDb(purchase.error);
  return Boolean(purchase.data);
}
