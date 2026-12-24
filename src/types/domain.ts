export type UserRole = 'teacher' | 'student' | 'parent' | 'student_admin';
export type PlanTier = 'free' | 'plus' | 'pro' | 'ultra';

export type AttendanceStatus = 'present' | 'late' | 'absent';
export type PreparationStatus = 'prepared' | 'partially_prepared' | 'not_prepared';
export type HomeworkStatus = 'pending' | 'submitted' | 'late' | 'reviewed';
export type MaterialCategory = 'lesson_materials' | 'notes' | 'homework' | 'additional_resources';

export type AchievementCategory = 'Olimpiada' | 'DİM' | 'İdman' | 'Digər';

export interface ProfileAchievement {
  id: string;
  category: AchievementCategory;
  title: string;
  year?: string;
}

export interface SharedExamResult {
  id: string;
  examName: string;
  score: string;
  date?: string;
  imageDataUrl?: string;
}

export interface ShowcaseStudent {
  id: string;
  fullName: string;
  score: string;
  note: string;
  photoDataUrl?: string;
  avatarId?: string;
}

export interface UserProfilePatch {
  fullName?: string;
  email?: string;
  phone?: string;
  grade?: string;
  bio?: string;
  avatarId?: string;
  photoDataUrl?: string;
  plan?: PlanTier;
  achievements?: ProfileAchievement[];
  sharedExamResults?: SharedExamResult[];
  skills?: string[];
  showcaseStudents?: ShowcaseStudent[];
}

export interface UserAccount {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  phone?: string;
  grade?: string;
  bio?: string;
  avatarId?: string;
  photoDataUrl?: string;
  plan?: PlanTier;
  achievements?: ProfileAchievement[];
  sharedExamResults?: SharedExamResult[];
  skills?: string[];
  showcaseStudents?: ShowcaseStudent[];
  linkedStudentId?: string;
  linkedStudentIds?: string[];
  linkedGroupId?: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface Group {
  id: string;
  name: string;
  subject: string;
  lessonDays: string[];
  startTime: string;
  description: string;
  inviteCode: string;
  teacherId: string;
  studentAdminId?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface JoinRequest {
  id: string;
  groupId: string;
  studentName: string;
  studentEmail: string;
  parentPhone?: string;
  note?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface Student {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  parentName: string;
  parentPhone: string;
  parentAccessCode: string;
  groupId: string;
  teacherNotes: string;
  isDemo: boolean;
  joinedAt: string;
}

export interface StudentAttendanceEntry {
  studentId: string;
  attendance: AttendanceStatus;
  preparation: PreparationStatus;
  preparationNote?: string;
}

export interface UploadedFileItem {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  category: MaterialCategory;
  uploadedBy: string;
  uploadedByRole: UserRole;
  uploadedAt: string;
  dataUrl?: string;
  contentPreview?: string;
}

export interface LessonRecord {
  id: string;
  groupId: string;
  date: string; // YYYY-MM-DD
  topic: string;
  notes: string;
  summary: string;
  homeworkText?: string;
  entries: StudentAttendanceEntry[];
  files: UploadedFileItem[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface HomeworkAssignment {
  id: string;
  groupId: string;
  title: string;
  description: string;
  deadline: string; // YYYY-MM-DD
  attachments: UploadedFileItem[];
  createdBy: string;
  createdByRole: UserRole;
  createdAt: string;
}

export interface HomeworkSubmission {
  id: string;
  homeworkId: string;
  studentId: string;
  answerText: string;
  attachments: UploadedFileItem[];
  status: HomeworkStatus;
  submittedAt: string;
  teacherFeedback?: string;
  reviewedAt?: string;
}

export interface PlatformNotification {
  id: string;
  title: string;
  message: string;
  type: 'homework' | 'material' | 'attendance' | 'note' | 'group';
  targetRoles: UserRole[];
  groupId?: string;
  studentId?: string;
  createdAt: string;
  readByUserIds: string[];
}

export interface ExtraSession {
  id: string;
  groupId: string;
  type: 'extra_lesson' | 'exam';
  title: string;
  date: string; // YYYY-MM-DD
  time: string;
  note?: string;
  createdAt: string;
}

export interface ExamScoreEntry {
  studentId: string;
  score: number;
  note?: string;
}

export interface ExamResult {
  id: string;
  groupId: string;
  examTitle: string;
  date: string; // YYYY-MM-DD
  maxScore: number;
  entries: ExamScoreEntry[];
  createdAt: string;
}

export interface OfficialExam {
  id: string;
  provider: 'OTK' | 'Güvən' | 'DİM';
  title: string;
  date: string; // YYYY-MM-DD
  time: string;
  gradeScope: string;
  description: string;
}

export interface AppDatabase {
  users: UserAccount[];
  groups: Group[];
  joinRequests: JoinRequest[];
  students: Student[];
  lessons: LessonRecord[];
  homeworks: HomeworkAssignment[];
  submissions: HomeworkSubmission[];
  notifications: PlatformNotification[];
  extraSessions?: ExtraSession[];
  examResults?: ExamResult[];
  officialExams?: OfficialExam[];
}

export interface AuthSession {
  userId: string;
  role: UserRole;
  linkedStudentId?: string;
  linkedStudentIds?: string[];
  linkedGroupId?: string;
}

export interface StudentStats {
  totalLessons: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  attendancePercentage: number;
  preparedCount: number;
  partiallyPreparedCount: number;
  notPreparedCount: number;
  preparationPercentage: number;
  homeworkTotal: number;
  homeworkCompletedCount: number;
  homeworkReviewedCount: number;
  needsAttention: boolean;
  attentionReasons: string[];
}

export interface GroupStats {
  studentCount: number;
  lessonCount: number;
  attendancePercentage: number;
  preparedPercentage: number;
  homeworkCount: number;
}
