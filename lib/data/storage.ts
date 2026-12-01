import { raiseDb } from "@/lib/data/mappers";
import { createAdminClient } from "@/lib/supabase/admin";

export const DOCUMENT_EXTENSIONS = [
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
] as const;

export const SUBMISSION_EXTENSIONS = [
  ...DOCUMENT_EXTENSIONS,
  ".png",
  ".jpg",
  ".jpeg",
] as const;

/** Validates and uploads a file into a private Supabase Storage bucket using the admin client. */
export async function uploadPrivateBucketFile(options: {
  bucket: string;
  scopeKey: string;
  file: File;
  maxBytes: number;
  allowedExtensions: readonly string[];
  migrationHint: string;
}): Promise<{ filePath: string; fileName: string; fileSizeBytes: number }> {
  const { bucket, scopeKey, file, maxBytes, allowedExtensions, migrationHint } = options;

  if (file.size <= 0) throw new Error("The selected file is empty.");
  if (file.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    throw new Error(`Files must be ${maxMb} MB or smaller.`);
  }

  const originalName = file.name.trim() || "document.pdf";
  const lower = originalName.toLowerCase();
  const extMatch = allowedExtensions.find((ext) => lower.endsWith(ext));
  if (!extMatch) {
    throw new Error(`Unsupported file format. Allowed: ${allowedExtensions.join(", ")}`);
  }

  const admin = createAdminClient();
  if (!admin) throw new Error(`SUPABASE_SERVICE_ROLE_KEY is required to upload files to ${bucket}.`);

  const bytes = Buffer.from(await file.arrayBuffer());
  const storagePath = `${scopeKey || "general"}/${crypto.randomUUID()}${extMatch}`;
  const { error } = await admin.storage.from(bucket).upload(storagePath, bytes, {
    contentType: file.type || "application/octet-stream",
    upsert: false,
  });

  if (error) {
    if (/bucket.*not found/i.test(error.message)) {
      throw new Error(`Storage bucket '${bucket}' was not found. ${migrationHint}`);
    }
    throw new Error(error.message);
  }

  return {
    filePath: `storage:${storagePath}`,
    fileName: originalName,
    fileSizeBytes: file.size,
  };
}

/** Resolves a stored file_path (`storage:...` or `https://...`) to a downloadable URL. */
export async function resolvePrivateFileUrl(options: {
  bucket: string;
  filePath: string;
  fileName: string | null;
}): Promise<string | null> {
  const { bucket, filePath, fileName } = options;
  if (!filePath.startsWith("storage:")) {
    return filePath || null;
  }

  const admin = createAdminClient();
  if (!admin) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is required to download private files.");
  }

  const objectPath = filePath.slice("storage:".length);
  const { data: signed, error: signError } = await admin.storage
    .from(bucket)
    .createSignedUrl(objectPath, 60 * 60, {
      download: fileName || true,
    });
  raiseDb(signError);
  return signed?.signedUrl ?? null;
}

/** Removes a file stored with a `storage:...` prefix from a private bucket when admin client is available. */
export async function removePrivateBucketFile(bucket: string, filePath: string | null | undefined) {
  if (!filePath || !filePath.startsWith("storage:")) return;
  const admin = createAdminClient();
  if (!admin) return;
  await admin.storage.from(bucket).remove([filePath.slice("storage:".length)]);
}
