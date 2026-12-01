import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";

function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const match = trimmed.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].trim().replace(/^(['"])(.*)\1$/, "$2");
    }
  }
}

loadEnv(path.join(process.cwd(), ".env"));
loadEnv(path.join(process.cwd(), ".env.local"));

const email = (process.argv[2] || process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const password = process.argv[3] || process.env.ADMIN_PASSWORD || "";
const fullName = (process.argv[4] || process.env.ADMIN_NAME || "Platform Admin").trim();

if (!email || !password) {
  console.error("Usage: node scripts/create-admin.mjs <email> <password> [fullName]");
  console.error("Or set ADMIN_EMAIL, ADMIN_PASSWORD, and optional ADMIN_NAME environment variables.");
  process.exit(1);
}

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error(`Invalid email address: "${email}"`);
  process.exit(1);
}

if (password.length < 6) {
  console.error("Password must be at least 6 characters long.");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!url || !serviceRoleKey || serviceRoleKey.includes("...")) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env or .env.local first.");
  process.exit(1);
}

const supabase = createClient(url, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function findUserByEmail(targetEmail) {
  let page = 1;
  const perPage = 200;

  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) throw error;
    const users = data?.users ?? [];
    const match = users.find((user) => user.email?.toLowerCase() === targetEmail);
    if (match) return match;
    if (users.length < perPage) return null;
    page += 1;
  }
}

async function ensureAdminProfile(userId) {
  const { data: existing, error: readError } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", userId)
    .maybeSingle();

  if (readError) throw readError;

  if (!existing) {
    const { error: insertError } = await supabase
      .from("profiles")
      .insert({ id: userId, full_name: fullName, role: "admin" });
    if (insertError) throw insertError;
    return;
  }

  if (existing.role === "admin") {
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ full_name: fullName })
      .eq("id", userId);
    if (updateError) throw updateError;
    return;
  }

  // profiles_role_guard trigger blocks UPDATE on role when auth.uid() is null (service_role);
  // check for non-cascading references before recreating the profile row with role = 'admin'.
  const { count: createdCourseCount, error: courseCheckError } = await supabase
    .from("courses")
    .select("id", { count: "exact", head: true })
    .eq("created_by", userId);
  if (courseCheckError) throw courseCheckError;

  const { count: purchaseCount, error: purchaseCheckError } = await supabase
    .from("purchases")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);
  if (purchaseCheckError) throw purchaseCheckError;

  if ((createdCourseCount ?? 0) > 0 || (purchaseCount ?? 0) > 0) {
    throw new Error(
      `User ${userId} already owns purchases or created courses. Promote them via an existing admin account in /admin/users/${userId} to avoid cascading deletes.`,
    );
  }

  const { error: deleteError } = await supabase.from("profiles").delete().eq("id", userId);
  if (deleteError) throw deleteError;

  const { error: insertError } = await supabase
    .from("profiles")
    .insert({ id: userId, full_name: fullName, role: "admin" });
  if (insertError) throw insertError;
}

async function main() {
  let user = await findUserByEmail(email);
  let actionLabel = "updated";

  if (!user) {
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (error) throw error;
    user = data.user;
    actionLabel = "created";
  } else {
    const { data, error } = await supabase.auth.admin.updateUserById(user.id, {
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (error) throw error;
    user = data.user;
  }

  await ensureAdminProfile(user.id);

  console.log(`Admin account ${actionLabel} successfully.`);
  console.log(`ID:    ${user.id}`);
  console.log(`Email: ${email}`);
  console.log(`Name:  ${fullName}`);
  console.log(`Role:  admin`);
}

main().catch((error) => {
  console.error("Failed to insert admin:", error instanceof Error ? error.message : error);
  process.exit(1);
});
