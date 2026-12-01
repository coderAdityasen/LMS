export type Role = "user" | "admin";
export type PaymentStatus = "pending" | "completed" | "refunded";
export type Level = "Beginner" | "Intermediate" | "Advanced";
export type LessonType = "pdf" | "video" | "hybrid";
export type CompletionMode = "manual" | "assessment";
export type LessonProgressStatus = "in_progress" | "completed";
export type ResourceType = "notes" | "pdf" | "ebook" | "practice_sheet";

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
  course_id: string;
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
  course_id: string;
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
    course_id: string;
    course_title: string;
    amount: number;
    status: PaymentStatus;
    purchased_at: string;
  }[];
};
