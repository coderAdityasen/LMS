export type Role = "user" | "admin";
export type PaymentStatus = "pending" | "completed" | "refunded";
export type Level = "Beginner" | "Intermediate" | "Advanced";
export type LessonType = "pdf" | "video" | "hybrid";
export type CompletionMode = "manual" | "assessment";
export type LessonProgressStatus = "in_progress" | "completed";
export type ResourceType = "notes" | "pdf" | "ebook" | "practice_sheet";
export type AssessmentType = "quiz" | "assignment";
export type QuestionType = "mcq" | "multi_select" | "short_answer";
export type SubmissionStatus = "submitted" | "graded" | "passed" | "failed";
export type PurchaseItemType = "course" | "bundle" | "resource";

export type CourseMetadata = {
  subtitle: string;
  partner: string;
  instructor_name: string;
  instructor_title: string;
  instructor_bio: string;
  level: Level;
  rating: number;
  review_count: number;
  enrolled_count: number;
  duration_label: string;
  skills: string[];
  category: string;
  language: string;
  learning_points: string[];
};

export type Course = {
  id: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  price: number;
  is_published: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  metadata: CourseMetadata;
};

export type CourseView = Course & {
  learner_count: number;
};

export type LessonLink = {
  id: string;
  title: string;
  summary: string | null;
  module_title: string;
  sort_order: number;
  lesson_type?: LessonType;
  video_url?: string | null;
  duration_seconds?: number | null;
  completion_mode?: CompletionMode;
  passing_score?: number;
};

export type CoursePdf = LessonLink & {
  course_id: string;
  file_path: string;
  created_at: string;
};

export type LessonProgressRecord = {
  lesson_id: string;
  course_id: string;
  status: LessonProgressStatus;
  last_position_seconds: number;
  completed_at: string | null;
  updated_at: string;
};

export type Purchase = {
  id: string;
  user_id: string;
  item_type?: PurchaseItemType;
  course_id: string | null;
  bundle_id?: string | null;
  resource_id?: string | null;
  amount_paid: number;
  payment_status: PaymentStatus;
  payment_reference: string | null;
  purchased_at: string;
};

export type SessionUser = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: Role;
};

export type StudentUser = SessionUser & {
  created_at: string;
  enrolled_count: number;
  total_spent: number;
};

export type SubscriptionItem = {
  id: string;
  user_id: string;
  item_type?: PurchaseItemType;
  course_id: string | null;
  bundle_id?: string | null;
  resource_id?: string | null;
  student_name: string;
  student_email: string;
  course_title: string;
  course_thumbnail: string | null;
  amount_paid: number;
  payment_status: PaymentStatus;
  payment_reference: string | null;
  purchased_at: string;
};

export type CourseInput = {
  title: string;
  description: string;
  thumbnail_url: string | null;
  price: number;
  is_published: boolean;
  metadata: CourseMetadata;
};

export type ActionState = {
  error?: string;
  ok?: boolean;
  message?: string;
};

export type LearningItem = {
  id: string;
  title: string;
  thumbnail_url: string | null;
  partner: string;
  category: string;
  lessonIds: string[];
  firstLessonId: string | null;
  resumeLessonId: string | null;
  completedCount: number;
  totalLessons: number;
  progressPercent: number;
  lastActivityAt: string | null;
  purchased_at: string;
};

export type RecentActivityItem = {
  lessonId: string;
  lessonTitle: string;
  courseId: string;
  courseTitle: string;
  status: LessonProgressStatus;
  updatedAt: string;
};

export type LiveClassStatus = "scheduled" | "live" | "completed" | "cancelled";
export type AnnouncementCategory = "announcement" | "new_content" | "deadline";
export type NotificationType = "live_class" | "deadline" | "new_content" | "announcement" | "reminder";

export type LiveClass = {
  id: string;
  course_id: string | null;
  course_title: string;
  title: string;
  description: string | null;
  teacher_name: string;
  teacher_title: string | null;
  starts_at: string;
  duration_minutes: number;
  zoom_meeting_number: string | null;
  zoom_join_url: string | null;
  zoom_passcode: string | null;
  recording_url: string | null;
  status: LiveClassStatus;
  created_at: string;
  has_reminder?: boolean;
  reminder_count?: number;
};

export type AnnouncementItem = {
  id: string;
  course_id: string | null;
  course_title: string;
  title: string;
  body: string;
  category: AnnouncementCategory;
  due_at: string | null;
  href: string | null;
  published_at: string;
};

export type NotificationItem = {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  href: string | null;
  is_read: boolean;
  created_at: string;
};

export type ScheduleEvent = {
  id: string;
  kind: "live_class" | "deadline" | "announcement";
  title: string;
  subtitle: string;
  courseTitle: string;
  startsAt: string;
  durationMinutes: number | null;
  href: string;
  status?: LiveClassStatus;
};

export type UpcomingLiveClassPreview = {
  id: string;
  title: string;
  courseTitle: string;
  teacherName: string;
  teacherTitle: string | null;
  startsAt: string;
  durationMinutes: number;
  zoomMeetingNumber: string | null;
  zoomJoinUrl: string | null;
  zoomPasscode: string | null;
  status: LiveClassStatus;
  hasReminder: boolean;
};

export type ImportantUpdateItem = {
  id: string;
  kind: "new_content" | "enrollment" | "announcement" | "deadline" | "live_class" | "reminder";
  title: string;
  description: string;
  createdAt: string;
  href: string;
};

export type ResourceItem = {
  id: string;
  course_id: string | null;
  course_title: string;
  subject: string;
  resource_type: ResourceType;
  title: string;
  description: string | null;
  file_path: string;
  file_name: string | null;
  file_size_bytes: number | null;
  is_free: boolean;
  price: number;
  is_published: boolean;
  download_count: number;
  created_at: string;
  can_download?: boolean;
};

export type AssessmentQuestionPublic = {
  id: string;
  assessment_id: string;
  prompt: string;
  question_type: QuestionType;
  options: string[];
  points: number;
  sort_order: number;
  created_at: string;
};

export type AssessmentQuestionAdmin = AssessmentQuestionPublic & {
  correct_answer: string | string[];
};

export type QuestionBreakdownItem = {
  question_id: string;
  awarded_points: number;
  max_points: number;
  is_correct: boolean | null;
};

export type AssessmentItem = {
  id: string;
  course_id: string;
  course_title: string;
  lesson_id: string | null;
  lesson_title: string | null;
  title: string;
  type: AssessmentType;
  instructions: string | null;
  due_at: string | null;
  max_score: number;
  passing_score: number;
  time_limit_minutes: number | null;
  is_published: boolean;
  created_at: string;
  question_count?: number;
  submission_count?: number;
  pending_count?: number;
};

export type AssessmentSubmissionItem = {
  id: string;
  assessment_id: string;
  user_id: string;
  student_name?: string;
  student_email?: string;
  attempt_number: number;
  answers: Record<string, string | string[]> | null;
  grading_breakdown: QuestionBreakdownItem[] | null;
  file_path: string | null;
  file_name: string | null;
  file_size_bytes: number | null;
  submission_text: string | null;
  score: number | null;
  max_score_snapshot: number | null;
  status: SubmissionStatus;
  feedback: string | null;
  graded_by: string | null;
  submitted_at: string;
  graded_at: string | null;
};

export type StudentAssessmentSummaryItem = AssessmentItem & {
  attempts_count: number;
  best_score: number | null;
  has_passed: boolean;
  latest_submission: AssessmentSubmissionItem | null;
};

export type BundleCourseSummary = {
  id: string;
  title: string;
  thumbnail_url: string | null;
  price: number;
  category: string;
  partner: string;
  duration_label: string;
  level: Level;
};

export type BundleItem = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnail_url: string | null;
  price: number;
  compare_at_price: number | null;
  includes_live_classes: boolean;
  includes_recordings: boolean;
  includes_resources: boolean;
  is_published: boolean;
  created_at: string;
  courses: BundleCourseSummary[];
};

export type CertificateCompletionMeta = {
  student_name: string;
  course_title: string;
  partner: string;
  instructor_name: string;
  lessons_completed: number;
  total_lessons: number;
  assessments_passed: number;
  total_assessments: number;
};

export type CertificateItem = {
  id: string;
  user_id: string;
  course_id: string;
  certificate_code: string;
  issued_at: string;
  completion_meta: CertificateCompletionMeta;
};

export type CourseCertificateProgress = {
  course_id: string;
  course_title: string;
  partner: string;
  thumbnail_url: string | null;
  completed_lessons: number;
  total_lessons: number;
  passed_assessments: number;
  total_assessments: number;
  is_eligible: boolean;
  certificate: CertificateItem | null;
};

export type AchievementItem = {
  badge_key: string;
  title: string;
  description: string;
  earned: boolean;
  earned_at: string | null;
  progress_label: string;
};

export type DashboardOverview = {
  summary: {
    enrolledCourses: number;
    completedLessons: number;
    totalLessons: number;
    overallProgress: number;
    recentActivityCount: number;
  };
  courses: LearningItem[];
  resumeCourse: LearningItem | null;
  recentActivity: RecentActivityItem[];
  upcomingLiveClass: UpcomingLiveClassPreview | null;
  importantUpdates: ImportantUpdateItem[];
  unreadNotifications: number;
  progressSynced: boolean;
  phase2Synced: boolean;
  resourcesSynced: boolean;
  assessmentsSynced: boolean;
  phase5Synced: boolean;
};

export type AdminStats = {
  users: number;
  courses: number;
  published: number;
  enrollments: number;
  revenue: number;
  recent: {
    id: string;
    learner: string;
    course: string;
    amount: number;
    status: PaymentStatus;
    purchased_at: string;
  }[];
};

export type UserDetail = {
  profile: SessionUser & { created_at: string };
  purchases: {
    id: string;
    course_id: string | null;
    course_title: string;
    amount: number;
    status: PaymentStatus;
    purchased_at: string;
  }[];
};
