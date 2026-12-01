import Link from "next/link";
import { redirect } from "next/navigation";
import { FolderOpen } from "lucide-react";
import { SubmitButton } from "@/components/ui/submit-button";
import { purchaseResourceAction } from "@/lib/actions/purchases";
import { requireUser } from "@/lib/auth/current-user";
import {
  getPublishedResourceById,
  listPurchasedResourceIds,
} from "@/lib/data/repository";
import { containerClass, formatBytes, formatPrice } from "@/lib/utils";

export const metadata = { title: "Unlock Study Resource" };

export default async function ResourceCheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ resourceId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { resourceId } = await params;
  const { error } = await searchParams;
  const user = await requireUser();
  const { resource } = await getPublishedResourceById(resourceId);

  if (!resource) redirect("/courses?tab=resources");
  const owned = await listPurchasedResourceIds(user.id);
  if (resource.is_free || owned.has(resource.id)) {
    redirect("/dashboard/resources");
  }

  const sizeLabel = formatBytes(resource.file_size_bytes);

  return (
    <div className={`${containerClass} py-8`}>
      <p className="text-sm text-muted">
        <Link href="/courses?tab=resources" className="font-semibold text-brand">
          Back to Marketplace
        </Link>
      </p>
      <h1 className="mt-2 text-3xl font-bold">Unlock Study Material</h1>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <section className="rounded-2xl border border-line bg-white p-6">
          <h2 className="text-lg font-bold">Confirm standalone resource purchase</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Unlock immediate signed-URL download access to this material inside your Student Resource Library.
          </p>

          <dl className="mt-5 grid gap-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Account</dt>
              <dd className="font-semibold">{user.email}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Subject</dt>
              <dd className="font-semibold">{resource.subject}</dd>
            </div>
            {sizeLabel ? (
              <div className="flex justify-between gap-4">
                <dt className="text-muted">File Size</dt>
                <dd className="font-semibold">{sizeLabel}</dd>
              </div>
            ) : null}
          </dl>

          {error ? (
            <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>
          ) : null}

          <form action={purchaseResourceAction} className="mt-6">
            <input type="hidden" name="resource_id" value={resource.id} />
            <SubmitButton className="w-full sm:w-auto" pendingLabel="Unlocking...">
              {resource.price <= 0
                ? "Unlock Free Material"
                : `Unlock Material · ${formatPrice(resource.price)}`}
            </SubmitButton>
          </form>
        </section>

        <aside className="h-fit rounded-2xl border border-line bg-white p-5">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-soft text-brand">
            <FolderOpen className="h-6 w-6" />
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-wide text-brand">
            {resource.resource_type.replace("_", " ")} · {resource.subject}
          </p>
          <h2 className="mt-1 text-lg font-bold">{resource.title}</h2>
          {resource.description ? (
            <p className="mt-2 text-xs leading-relaxed text-slate-600">{resource.description}</p>
          ) : null}
          <div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-sm">
            <span>Total</span>
            <span className="text-lg font-bold">{formatPrice(resource.price)}</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
