import {
  isDbUnavailable,
  isMissingSchemaObject,
  mapBundle,
  mapResource,
  raiseDb,
} from "@/lib/data/mappers";
import {
  dispatchNotifications,
  resolveAudienceUserIds,
} from "@/lib/data/notifications-repo";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { BundleItem, PaymentStatus, ResourceItem } from "@/lib/types";
import { slugify } from "@/lib/utils";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function assertMarketplaceSchema(error: { message?: string; code?: string } | null) {
  if (isMissingSchemaObject(error)) {
    throw new Error(
      "Marketplace bundles and unified purchases are not in the database yet. Run supabase/migrations/006_certificates_marketplace.sql in the Supabase SQL editor.",
    );
  }
}

/** Lists published bundled packages along with their included courses for the Marketplace. */
export async function listPublishedBundles(): Promise<{
  items: BundleItem[];
  supported: boolean;
}> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const { data, error } = await supabase
    .from("bundles")
    .select("*, bundle_courses(courses(id, title, thumbnail_url, price, metadata))")
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  if (
    isMissingSchemaObject(error) ||
    isDbUnavailable(error) ||
    error?.code === "42501"
  ) {
    return { items: [], supported: false };
  }
  raiseDb(error);

  return {
    items: (data ?? []).map((row) => mapBundle(row as Record<string, unknown>)),
    supported: true,
  };
}

/** Lists all bundles (including drafts) for the admin console. */
export async function listAllBundles(): Promise<{
  items: BundleItem[];
  supported: boolean;
}> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const { data, error } = await supabase
    .from("bundles")
    .select("*, bundle_courses(courses(id, title, thumbnail_url, price, metadata))")
    .order("created_at", { ascending: false });

  if (isMissingSchemaObject(error) || isDbUnavailable(error)) {
    return { items: [], supported: false };
  }
  raiseDb(error);

  return {
    items: (data ?? []).map((row) => mapBundle(row as Record<string, unknown>)),
    supported: true,
  };
}

/** Fetches a single bundle by UUID or slug along with included courses. */
export async function getBundleByIdOrSlug(
  idOrSlug: string,
  includeDrafts = false,
): Promise<{ bundle: BundleItem | null; supported: boolean }> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());

  const column = UUID_REGEX.test(idOrSlug) ? "id" : "slug";
  let query = supabase
    .from("bundles")
    .select("*, bundle_courses(courses(id, title, thumbnail_url, price, metadata))")
    .eq(column, idOrSlug);

  if (!includeDrafts) {
    query = query.eq("is_published", true);
  }

  const { data, error } = await query.maybeSingle();
  if (
    isMissingSchemaObject(error) ||
    isDbUnavailable(error) ||
    error?.code === "42501"
  ) {
    return { bundle: null, supported: false };
  }
  raiseDb(error);

  return {
    bundle: data ? mapBundle(data as Record<string, unknown>) : null,
    supported: true,
  };
}

/** Creates a bundled package linking multiple courses, access scopes, and optional student notifications. */
export async function createBundle(input: {
  title: string;
  slug?: string;
  description: string | null;
  thumbnailUrl: string | null;
  price: number;
  compareAtPrice: number | null;
  includesLiveClasses: boolean;
  includesRecordings: boolean;
  includesResources: boolean;
  isPublished: boolean;
  courseIds: string[];
  notifyStudents: boolean;
  createdBy: string;
}): Promise<{ id: string; slug: string; notifiedCount: number }> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());

  const baseSlug = slugify(input.slug || input.title) || `bundle-${crypto.randomUUID().slice(0, 6)}`;
  const { data: existingSlug, error: slugErr } = await supabase
    .from("bundles")
    .select("id")
    .eq("slug", baseSlug)
    .maybeSingle();

  assertMarketplaceSchema(slugErr);
  raiseDb(slugErr);

  const finalSlug = existingSlug ? `${baseSlug}-${crypto.randomUUID().slice(0, 4)}` : baseSlug;
  const id = crypto.randomUUID();

  const { error } = await supabase.from("bundles").insert({
    id,
    title: input.title,
    slug: finalSlug,
    description: input.description,
    thumbnail_url: input.thumbnailUrl,
    price: input.price,
    compare_at_price: input.compareAtPrice,
    includes_live_classes: input.includesLiveClasses,
    includes_recordings: input.includesRecordings,
    includes_resources: input.includesResources,
    is_published: input.isPublished,
    created_by: input.createdBy,
  });

  assertMarketplaceSchema(error);
  raiseDb(error);

  const uniqueCourseIds = Array.from(new Set(input.courseIds));
  if (uniqueCourseIds.length > 0) {
    const { error: joinErr } = await supabase.from("bundle_courses").insert(
      uniqueCourseIds.map((courseId) => ({
        bundle_id: id,
        course_id: courseId,
      })),
    );
    raiseDb(joinErr);
  }

  let notifiedCount = 0;
  if (input.isPublished && input.notifyStudents) {
    const userIds = await resolveAudienceUserIds(null);
    notifiedCount = await dispatchNotifications({
      userIds,
      type: "new_content",
      title: `New bundle: ${input.title}`,
      message: `${uniqueCourseIds.length} bundled course(s) now available in the Marketplace.`,
      href: `/bundles/${finalSlug}`,
    });
  }

  return { id, slug: finalSlug, notifiedCount };
}

/** Toggles published visibility of a bundle. */
export async function toggleBundlePublished(id: string, isPublished: boolean): Promise<void> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const { error } = await supabase
    .from("bundles")
    .update({ is_published: isPublished })
    .eq("id", id);
  assertMarketplaceSchema(error);
  raiseDb(error);
}

/** Deletes a bundle package. */
export async function deleteBundle(id: string): Promise<void> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const { error } = await supabase.from("bundles").delete().eq("id", id);
  if (isMissingSchemaObject(error)) return;
  raiseDb(error);
}

/** Lists published study resources for the public Marketplace hub without exposing private paths. */
export async function listMarketplaceResources(): Promise<{
  items: ResourceItem[];
  supported: boolean;
}> {
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  const { data, error } = await supabase
    .from("resources")
    .select(
      "id, course_id, subject, resource_type, title, description, file_name, file_size_bytes, is_free, price, is_published, download_count, created_at, courses(title)",
    )
    .eq("is_published", true)
    .order("created_at", { ascending: false })
    .limit(40);

  if (
    isMissingSchemaObject(error) ||
    isDbUnavailable(error) ||
    error?.code === "42501"
  ) {
    return { items: [], supported: false };
  }
  raiseDb(error);

  return {
    items: (data ?? []).map((row) => mapResource(row as Record<string, unknown>)),
    supported: true,
  };
}

/** Returns IDs of standalone resources purchased by a learner (safe pre-migration). */
export async function listPurchasedResourceIds(userId: string): Promise<Set<string>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("purchases")
    .select("resource_id")
    .eq("user_id", userId)
    .eq("payment_status", "completed")
    .not("resource_id", "is", null);

  if (isMissingSchemaObject(error) || isDbUnavailable(error)) {
    return new Set();
  }
  if (error) return new Set();

  const ids = new Set<string>();
  for (const row of data ?? []) {
    if (row.resource_id) ids.add(String(row.resource_id));
  }
  return ids;
}

/** Checks if a learner has a completed bundle purchase. */
export async function hasCompletedBundlePurchase(
  userId: string,
  bundleId: string,
): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("purchases")
    .select("id")
    .eq("user_id", userId)
    .eq("bundle_id", bundleId)
    .eq("payment_status", "completed")
    .maybeSingle();

  if (isMissingSchemaObject(error) || isDbUnavailable(error)) return false;
  raiseDb(error);
  return Boolean(data);
}

/** Fetches a single published resource by ID for standalone resource checkout. */
export async function getPublishedResourceById(
  resourceId: string,
): Promise<{ resource: ResourceItem | null; supported: boolean }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("resources")
    .select("*, courses(title)")
    .eq("id", resourceId)
    .eq("is_published", true)
    .maybeSingle();

  if (isMissingSchemaObject(error) || isDbUnavailable(error)) {
    return { resource: null, supported: false };
  }
  raiseDb(error);
  return {
    resource: data ? mapResource(data as Record<string, unknown>) : null,
    supported: true,
  };
}

/** Synchronizes course enrollments for all courses included in a bundle purchase. */
export async function syncBundleEnrollments(input: {
  userId: string;
  bundleId: string;
  purchaseId: string;
  status: PaymentStatus;
}): Promise<void> {
  const admin = createAdminClient();
  if (!admin) return;

  const { data: bundle, error: bErr } = await admin
    .from("bundles")
    .select("includes_live_classes, includes_recordings, includes_resources, bundle_courses(course_id)")
    .eq("id", input.bundleId)
    .maybeSingle();

  if (isMissingSchemaObject(bErr) || !bundle) return;
  raiseDb(bErr);

  const courseRows = Array.isArray(bundle.bundle_courses) ? bundle.bundle_courses : [];
  const courseIds = courseRows.map((row) => String((row as { course_id: unknown }).course_id));
  if (courseIds.length === 0) return;

  if (input.status === "completed") {
    const scope = {
      live_classes: Boolean(bundle.includes_live_classes),
      recordings: Boolean(bundle.includes_recordings),
      resources: Boolean(bundle.includes_resources),
    };
    const { error } = await admin.from("enrollments").upsert(
      courseIds.map((courseId) => ({
        user_id: input.userId,
        course_id: courseId,
        purchase_id: input.purchaseId,
        access_scope: scope,
      })),
      { onConflict: "user_id,course_id" },
    );
    if (error && !isMissingSchemaObject(error)) raiseDb(error);
    return;
  }

  const { error } = await admin
    .from("enrollments")
    .delete()
    .eq("user_id", input.userId)
    .eq("purchase_id", input.purchaseId);
  if (error && !isMissingSchemaObject(error)) raiseDb(error);
}
