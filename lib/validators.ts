import { z } from "zod";
import type { CourseInput, CourseMetadata, Level } from "@/lib/types";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email."),
  password: z.string().min(6, "Use at least 6 characters."),
});

export const registerSchema = loginSchema.extend({
  full_name: z.string().trim().min(2, "Enter your name.").max(80),
});

const courseSchema = z.object({
  title: z.string().trim().min(3, "Title is too short.").max(140),
  subtitle: z.string().trim().min(8, "Add a one-line subtitle.").max(180),
  description: z.string().trim().min(40, "Describe the course in a few sentences.").max(5000),
  price: z.coerce.number().min(0, "Price cannot be negative.").max(9999),
  category: z.string().trim().min(2),
  level: z.enum(["Beginner", "Intermediate", "Advanced"]),
  language: z.string().trim().min(2).max(40),
  partner: z.string().trim().min(2, "Add the teaching partner.").max(80),
  instructor_name: z.string().trim().min(2, "Add an instructor name.").max(80),
  instructor_title: z.string().trim().min(2).max(120),
  instructor_bio: z.string().trim().min(20, "Add a short instructor bio.").max(1000),
  skills: z.string().trim().min(2, "List at least one skill."),
  learning_points: z.string().trim().min(8, "Add what learners will be able to do."),
  duration_label: z.string().trim().min(2).max(60),
  thumbnail_url: z.string().trim().max(500),
});

export function parseCourseForm(formData: FormData): { ok: true; data: CourseInput } | { ok: false; error: string } {
  const parsed = courseSchema.safeParse({
    title: formData.get("title"),
    subtitle: formData.get("subtitle"),
    description: formData.get("description"),
    price: formData.get("price"),
    category: formData.get("category"),
    level: formData.get("level"),
    language: formData.get("language") || "English",
    partner: formData.get("partner"),
    instructor_name: formData.get("instructor_name"),
    instructor_title: formData.get("instructor_title"),
    instructor_bio: formData.get("instructor_bio"),
    skills: formData.get("skills"),
    learning_points: formData.get("learning_points"),
    duration_label: formData.get("duration_label"),
    thumbnail_url: formData.get("thumbnail_url") || "",
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  }

  const thumbnail = parsed.data.thumbnail_url;
  if (thumbnail && !/^https?:\/\//i.test(thumbnail)) {
    return { ok: false, error: "Thumbnail must be an http(s) URL." };
  }

  const skills = parsed.data.skills.split(",").map((item) => item.trim()).filter(Boolean);
  const learning_points = parsed.data.learning_points.split("\n").map((item) => item.trim()).filter(Boolean);
  if (skills.length === 0) return { ok: false, error: "List at least one skill, separated by commas." };
  if (learning_points.length === 0) return { ok: false, error: "Add at least one learning point." };

  const metadata: CourseMetadata = {
    subtitle: parsed.data.subtitle,
    partner: parsed.data.partner,
    instructor_name: parsed.data.instructor_name,
    instructor_title: parsed.data.instructor_title,
    instructor_bio: parsed.data.instructor_bio,
    level: parsed.data.level as Level,
    rating: 0,
    review_count: 0,
    enrolled_count: 0,
    duration_label: parsed.data.duration_label,
    skills,
    category: parsed.data.category,
    language: parsed.data.language,
    learning_points,
  };

  return {
    ok: true,
    data: {
      title: parsed.data.title,
      description: parsed.data.description,
      thumbnail_url: thumbnail || null,
      price: Math.round(parsed.data.price * 100) / 100,
      is_published: formData.get("is_published") === "on",
      metadata,
    },
  };
}

export const pdfMetaSchema = z.object({
  title: z.string().trim().min(2, "Add a lesson title.").max(160),
  module_title: z.string().trim().min(2, "Add a module name.").max(160),
  summary: z.string().trim().max(2000).optional(),
  lesson_type: z.enum(["pdf", "video", "hybrid"]).default("pdf"),
  video_url: z
    .string()
    .trim()
    .max(500)
    .optional()
    .refine((val) => !val || /^https?:\/\//i.test(val), "Video URL must start with http:// or https://"),
  duration_minutes: z.coerce.number().min(0).max(1000).optional(),
  completion_mode: z.enum(["manual", "assessment"]).default("manual"),
});

export const lessonProgressSchema = z.object({
  courseId: z.string().min(1),
  lessonId: z.string().min(1),
  lastPositionSeconds: z.coerce.number().int().min(0).max(86400).optional(),
});

const optionalHttpUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
  .refine((val) => !val || /^https?:\/\//i.test(val), "URL must start with http:// or https://");

export const liveClassSchema = z.object({
  course_id: z.string().trim().optional(),
  title: z.string().trim().min(3, "Add a class title.").max(160),
  description: z.string().trim().max(2000).optional(),
  teacher_name: z.string().trim().min(2, "Add the teacher name.").max(100),
  teacher_title: z.string().trim().max(120).optional(),
  starts_at: z
    .string()
    .trim()
    .min(1, "Select class date and time.")
    .refine((val) => !Number.isNaN(new Date(val).getTime()), "Enter a valid date and time."),
  duration_minutes: z.coerce.number().int().min(10, "Minimum 10 minutes.").max(600, "Max 600 minutes."),
  zoom_meeting_number: z.string().trim().max(60).optional(),
  zoom_join_url: optionalHttpUrl,
  zoom_passcode: z.string().trim().max(40).optional(),
  recording_url: optionalHttpUrl,
  status: z.enum(["scheduled", "live", "completed", "cancelled"]).default("scheduled"),
});

export const announcementSchema = z.object({
  course_id: z.string().trim().optional(),
  title: z.string().trim().min(3, "Add a title.").max(160),
  body: z.string().trim().min(5, "Add the announcement message.").max(3000),
  category: z.enum(["announcement", "new_content", "deadline"]).default("announcement"),
  due_at: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || !Number.isNaN(new Date(val).getTime()), "Enter a valid due date and time."),
  href: z
    .string()
    .trim()
    .max(500)
    .optional()
    .refine(
      (val) => !val || val.startsWith("/") || /^https?:\/\//i.test(val),
      "Link must be a relative /path or http(s) URL.",
    ),
});

export const resourceSchema = z.object({
  course_id: z.string().trim().optional(),
  subject: z.string().trim().min(2, "Add a subject or category.").max(80),
  resource_type: z.enum(["notes", "pdf", "ebook", "practice_sheet"]).default("notes"),
  title: z.string().trim().min(2, "Add a resource title.").max(160),
  description: z.string().trim().max(2000).optional(),
  external_url: optionalHttpUrl,
  is_free: z.boolean().default(false),
  price: z.coerce.number().min(0, "Price cannot be negative.").max(9999).default(0),
  is_published: z.boolean().default(true),
});

export const assessmentSchema = z
  .object({
    course_id: z.string().uuid("Select a course for this assessment."),
    lesson_id: z.string().trim().optional(),
    title: z.string().trim().min(3, "Add an assessment title.").max(160),
    type: z.enum(["quiz", "assignment"]).default("quiz"),
    instructions: z.string().trim().max(4000).optional(),
    due_at: z
      .string()
      .trim()
      .optional()
      .refine((val) => !val || !Number.isNaN(new Date(val).getTime()), "Enter a valid due date and time."),
    max_score: z.coerce.number().positive("Max score must be greater than 0.").max(1000).default(100),
    passing_score: z.coerce.number().min(0, "Passing score cannot be negative.").max(1000).default(70),
    time_limit_minutes: z.coerce
      .number()
      .int()
      .min(0)
      .max(600, "Time limit cannot exceed 600 minutes.")
      .optional(),
    is_published: z.boolean().default(true),
  })
  .refine((data) => data.passing_score <= data.max_score, {
    message: "Passing score cannot exceed max score.",
    path: ["passing_score"],
  });

export const assessmentQuestionSchema = z.object({
  assessment_id: z.string().uuid("Invalid assessment."),
  prompt: z.string().trim().min(3, "Add a question prompt.").max(1500),
  question_type: z.enum(["mcq", "multi_select", "short_answer"]).default("mcq"),
  options: z.array(z.string().trim().min(1)).default([]),
  correct_answer: z.union([z.string().trim(), z.array(z.string().trim())]),
  points: z.coerce.number().positive("Points must be positive.").max(1000).default(10),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
});

export const assignmentSubmitSchema = z.object({
  assessment_id: z.string().uuid("Invalid assessment."),
  submission_text: z.string().trim().max(15000).optional(),
  external_url: optionalHttpUrl,
});

export const gradeSubmissionSchema = z.object({
  submission_id: z.string().uuid("Invalid submission."),
  assessment_id: z.string().uuid("Invalid assessment."),
  score: z.coerce.number().min(0, "Score cannot be negative.").max(1000),
  feedback: z.string().trim().max(4000).optional(),
});

export const bundleSchema = z.object({
  title: z.string().trim().min(3, "Add a bundle title.").max(160),
  slug: z
    .string()
    .trim()
    .max(90)
    .optional()
    .refine((val) => !val || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(val), "Slug must contain lowercase letters, numbers, and hyphens."),
  description: z.string().trim().max(3000).optional(),
  thumbnail_url: optionalHttpUrl,
  price: z.coerce.number().min(0, "Price cannot be negative.").max(99999),
  compare_at_price: z.coerce.number().min(0).max(99999).optional(),
  includes_live_classes: z.boolean().default(false),
  includes_recordings: z.boolean().default(true),
  includes_resources: z.boolean().default(true),
  is_published: z.boolean().default(true),
  course_ids: z.array(z.string().uuid()).min(1, "Select at least one course for this bundle."),
});

export const paymentEventSchema = z
  .object({
    user_id: z.string().uuid(),
    item_type: z.enum(["course", "bundle", "resource"]).default("course"),
    course_id: z.string().uuid().optional(),
    bundle_id: z.string().uuid().optional(),
    resource_id: z.string().uuid().optional(),
    amount: z.coerce.number().min(0),
    status: z.enum(["pending", "completed", "refunded"]),
    payment_reference: z.string().trim().min(3).max(160),
  })
  .refine(
    (data) =>
      (data.item_type === "course" && Boolean(data.course_id)) ||
      (data.item_type === "bundle" && Boolean(data.bundle_id)) ||
      (data.item_type === "resource" && Boolean(data.resource_id)),
    { message: "Matching course_id, bundle_id, or resource_id is required." },
  );
