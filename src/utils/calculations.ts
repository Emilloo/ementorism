import type {
  AppDatabase,
  ExtraSession,
  Group,
  GroupStats,
  HomeworkAssignment,
  HomeworkStatus,
  HomeworkSubmission,
  LessonRecord,
  PlanTier,
  PlatformNotification,
  Student,
  StudentStats,
  UserAccount,
  UserRole,
} from '../types/domain';

const AZ_MONTHS = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avqust',
  'sentyabr',
  'oktyabr',
  'noyabr',
  'dekabr',
];

export const AZ_WEEKDAYS = [
  'Bazar ertəsi',
  'Çərşənbə axşamı',
  'Çərşənbə',
  'Cümə axşamı',
  'Cümə',
  'Şənbə',
  'Bazar',
];

export const SUBJECT_OPTIONS = [
  'Riyaziyyat',
  'Fizika',
  'Kimya',
  'İngilis dili',
  'Azərbaycan dili',
  'Biologiya',
  'Tarix',
  'Coğrafiya',
  'İnformatika',
];

export const NOT_PREPARED_PRESETS = [
  'Ev tapşırığını etməyib',
  'Öncəki dərsi təkrar etməyib',
  'Öncəki mövzunu anlamayıb',
  'Dərs vəsaitini gətirməyib',
];

export function formatAzDate(dateStr: string, style: 'numeric' | 'long' = 'numeric'): string {
  if (!dateStr) return '—';
  const clean = dateStr.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return dateStr;
  const [year, monthStr, dayStr] = parts;
  const monthIdx = Number(monthStr) - 1;
  const day = Number(dayStr);
  if (Number.isNaN(monthIdx) || Number.isNaN(day) || monthIdx < 0 || monthIdx > 11) {
    return dateStr;
  }
  const paddedDay = String(day).padStart(2, '0');
  const paddedMonth = String(monthIdx + 1).padStart(2, '0');
  if (style === 'long') {
    return `${day} ${AZ_MONTHS[monthIdx]} ${year}`;
  }
  return `${paddedDay}.${paddedMonth}.${year}`;
}

export function formatAzDateTime(isoStr: string): string {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return formatAzDate(isoStr);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, '0');
  const mins = String(d.getMinutes()).padStart(2, '0');
  return `${day}.${month}.${year}, ${hours}:${mins}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isSameMonth(dateStr: string, refYear: number, refMonth1Based: number): boolean {
  const parts = dateStr.slice(0, 10).split('-');
  if (parts.length !== 3) return false;
  return Number(parts[0]) === refYear && Number(parts[1]) === refMonth1Based;
}

export function calculateStudentStats(
  studentId: string,
  groupId: string,
  lessons: LessonRecord[],
  homeworks: HomeworkAssignment[],
  submissions: HomeworkSubmission[],
): StudentStats {
  const groupLessons = lessons.filter((l) => l.groupId === groupId);
  let totalLessons = 0;
  let presentCount = 0;
  let lateCount = 0;
  let absentCount = 0;
  let preparedCount = 0;
  let partiallyPreparedCount = 0;
  let notPreparedCount = 0;

  for (const lesson of groupLessons) {
    const entry = lesson.entries.find((e) => e.studentId === studentId);
    if (!entry) continue;
    totalLessons += 1;
    if (entry.attendance === 'present') presentCount += 1;
    else if (entry.attendance === 'late') lateCount += 1;
    else if (entry.attendance === 'absent') absentCount += 1;

    if (entry.attendance !== 'absent') {
      if (entry.preparation === 'prepared') preparedCount += 1;
      else if (entry.preparation === 'partially_prepared') partiallyPreparedCount += 1;
      else if (entry.preparation === 'not_prepared') notPreparedCount += 1;
    }
  }

  const attendancePercentage =
    totalLessons === 0 ? 100 : Math.round(((presentCount + lateCount) / totalLessons) * 100);

  const prepTotal = preparedCount + partiallyPreparedCount + notPreparedCount;
  const preparationPercentage =
    prepTotal === 0
      ? 100
      : Math.round(((preparedCount + partiallyPreparedCount * 0.5) / prepTotal) * 100);

  const groupHomeworks = homeworks.filter((h) => h.groupId === groupId);
  const studentSubs = submissions.filter((s) => s.studentId === studentId);
  let homeworkCompletedCount = 0;
  let homeworkReviewedCount = 0;

  for (const hw of groupHomeworks) {
    const sub = studentSubs.find((s) => s.homeworkId === hw.id);
    if (sub && sub.status !== 'pending') {
      homeworkCompletedCount += 1;
      if (sub.status === 'reviewed') {
        homeworkReviewedCount += 1;
      }
    }
  }

  const attentionReasons: string[] = [];
  if (totalLessons >= 2 && attendancePercentage < 75) {
    attentionReasons.push(`Davamiyyət aşağıdır (${attendancePercentage}%)`);
  }
  if (absentCount >= 2) {
    attentionReasons.push(`${absentCount} dərs qayıb`);
  }
  if (notPreparedCount >= 2) {
    attentionReasons.push(`${notPreparedCount} dəfə dərsə hazır olmayıb`);
  }
  if (lateCount >= 2) {
    attentionReasons.push(`${lateCount} dəfə gecikib`);
  }

  return {
    totalLessons,
    presentCount,
    lateCount,
    absentCount,
    attendancePercentage,
    preparedCount,
    partiallyPreparedCount,
    notPreparedCount,
    preparationPercentage,
    homeworkTotal: groupHomeworks.length,
    homeworkCompletedCount,
    homeworkReviewedCount,
    needsAttention: attentionReasons.length > 0,
    attentionReasons,
  };
}

export function calculateGroupStats(
  group: Group,
  students: Student[],
  lessons: LessonRecord[],
  homeworks: HomeworkAssignment[],
): GroupStats {
  const groupStudents = students.filter((s) => s.groupId === group.id);
  const groupLessons = lessons.filter((l) => l.groupId === group.id);
  const groupHomeworks = homeworks.filter((h) => h.groupId === group.id);

  let totalEntries = 0;
  let attendedEntries = 0;
  let prepEntries = 0;
  let prepPoints = 0;

  for (const lesson of groupLessons) {
    for (const entry of lesson.entries) {
      totalEntries += 1;
      if (entry.attendance === 'present' || entry.attendance === 'late') {
        attendedEntries += 1;
        prepEntries += 1;
        if (entry.preparation === 'prepared') prepPoints += 1;
        else if (entry.preparation === 'partially_prepared') prepPoints += 0.5;
      }
    }
  }

  const attendancePercentage =
    totalEntries === 0 ? 100 : Math.round((attendedEntries / totalEntries) * 100);
  const preparedPercentage =
    prepEntries === 0 ? 100 : Math.round((prepPoints / prepEntries) * 100);

  return {
    studentCount: groupStudents.length,
    lessonCount: groupLessons.length,
    attendancePercentage,
    preparedPercentage,
    homeworkCount: groupHomeworks.length,
  };
}

export function calculateTeacherOverview(db: AppDatabase, refYear: number, refMonth1Based: number) {
  const activeGroups = db.groups.filter((g) => g.isActive);
  const monthlyLessons = db.lessons.filter((l) => isSameMonth(l.date, refYear, refMonth1Based));

  let totalEntries = 0;
  let attendedEntries = 0;
  for (const lesson of db.lessons) {
    for (const entry of lesson.entries) {
      totalEntries += 1;
      if (entry.attendance === 'present' || entry.attendance === 'late') {
        attendedEntries += 1;
      }
    }
  }

  const overallAttendancePercentage =
    totalEntries === 0 ? 100 : Math.round((attendedEntries / totalEntries) * 100);

  const studentsWithAttention = db.students
    .map((student) => ({
      student,
      stats: calculateStudentStats(
        student.id,
        student.groupId,
        db.lessons,
        db.homeworks,
        db.submissions,
      ),
    }))
    .filter((item) => item.stats.needsAttention);

  return {
    totalStudents: db.students.length,
    activeGroupsCount: activeGroups.length,
    lessonsThisMonthCount: monthlyLessons.length,
    overallAttendancePercentage,
    studentsWithAttention,
  };
}

export function resolveSubmissionStatus(
  homework: HomeworkAssignment,
  submission: HomeworkSubmission | undefined,
  todayStr: string,
): HomeworkStatus {
  if (!submission) {
    return todayStr > homework.deadline ? 'late' : 'pending';
  }
  return submission.status;
}

export function generateInviteCode(prefix = 'GRP'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}-${suffix}`;
}

export function buildGroupInviteUrl(baseUrl: string, inviteCode: string): string {
  const normalizedBase = baseUrl.replace(/\/$/, '');
  return `${normalizedBase}/?invite=${encodeURIComponent(inviteCode)}`;
}

export function buildWhatsAppShareUrl(groupName: string, inviteUrl: string): string {
  const message = `Salam! "${groupName}" dərs qrupuna qoşulmaq üçün bu dəvət linkindən istifadə edə bilərsiniz:\n${inviteUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

// Role permissions matrix (strictly enforces Student Admin boundaries)
export function getRolePermissions(role: UserRole) {
  return {
    canCreateGroup: role === 'teacher',
    canRemoveStudent: role === 'teacher',
    canManageAttendance: role === 'teacher',
    canAppointStudentAdmin: role === 'teacher',
    canManageLessonNotesAndFiles: role === 'teacher' || role === 'student_admin',
    canCreateHomework: role === 'teacher' || role === 'student_admin',
    canReviewHomework: role === 'teacher',
    canSubmitHomework: role === 'student' || role === 'student_admin',
    canViewOnlyOwnChild: role === 'parent',
  };
}

export function getVisibleNotifications(
  notifications: PlatformNotification[],
  user: UserAccount,
): PlatformNotification[] {
  return notifications
    .filter((n) => {
      if (!n.targetRoles.includes(user.role)) return false;
      if (user.role === 'teacher') return true;
      if (user.role === 'parent') {
        if (n.studentId && n.studentId !== user.linkedStudentId) return false;
        if (n.groupId && user.linkedGroupId && n.groupId !== user.linkedGroupId) return false;
        return true;
      }
      // student or student_admin
      if (n.studentId && n.studentId !== user.linkedStudentId) return false;
      if (n.groupId && user.linkedGroupId && n.groupId !== user.linkedGroupId) return false;
      return true;
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getParentIsolatedData(db: AppDatabase, studentId: string) {
  const student = db.students.find((s) => s.id === studentId);
  if (!student) return null;

  const group = db.groups.find((g) => g.id === student.groupId) || null;
  const groupLessons = db.lessons
    .filter((l) => l.groupId === student.groupId)
    .sort((a, b) => b.date.localeCompare(a.date));

  const groupHomeworks = db.homeworks
    .filter((h) => h.groupId === student.groupId)
    .sort((a, b) => b.deadline.localeCompare(a.deadline));

  const studentSubmissions = db.submissions.filter((s) => s.studentId === student.id);
  const stats = calculateStudentStats(
    student.id,
    student.groupId,
    db.lessons,
    db.homeworks,
    db.submissions,
  );

  // Strip other students' attendance entries so a parent never accesses private info of peers
  const sanitizedLessons = groupLessons.map((lesson) => ({
    ...lesson,
    entries: lesson.entries.filter((e) => e.studentId === student.id),
  }));

  return {
    student,
    group,
    stats,
    lessons: sanitizedLessons,
    homeworks: groupHomeworks,
    submissions: studentSubmissions,
  };
}

// Form Validation Helpers (all messages in Azerbaijani)
export function validateLoginForm(email: string, password: string): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!email.trim()) {
    errors.email = 'E-poçt ünvanını daxil edin.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = 'Düzgün e-poçt ünvanı daxil edin.';
  }
  if (!password.trim()) {
    errors.password = 'Şifrəni daxil edin.';
  } else if (password.trim().length < 4) {
    errors.password = 'Şifrə ən azı 4 simvoldan ibarət olmalıdır.';
  }
  return errors;
}

export function validateTeacherRegistration(
  fullName: string,
  email: string,
  password: string,
): Record<string, string> {
  const errors = validateLoginForm(email, password);
  if (!fullName.trim()) {
    errors.fullName = 'Ad və soyadınızı daxil edin.';
  } else if (fullName.trim().length < 3) {
    errors.fullName = 'Ad və soyad ən azı 3 simvol olmalıdır.';
  }
  if (password.trim().length < 6) {
    errors.password = 'Yeni hesab üçün şifrə ən azı 6 simvol olmalıdır.';
  }
  return errors;
}

export function validateGroupForm(input: {
  name: string;
  subject: string;
  lessonDays: string[];
  startTime: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.name.trim()) {
    errors.name = 'Qrup adını daxil edin.';
  }
  if (!input.subject.trim()) {
    errors.subject = 'Fənni seçin.';
  }
  if (!input.lessonDays || input.lessonDays.length === 0) {
    errors.lessonDays = 'Ən azı bir dərs günü seçin.';
  }
  if (!input.startTime.trim()) {
    errors.startTime = 'Dərsin başlama saatını daxil edin.';
  }
  return errors;
}

export function validateHomeworkForm(input: {
  title: string;
  description: string;
  deadline: string;
  groupId: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.title.trim()) {
    errors.title = 'Tapşırığın başlığını daxil edin.';
  }
  if (!input.description.trim()) {
    errors.description = 'Tapşırığın təsvirini yazın.';
  }
  if (!input.deadline.trim()) {
    errors.deadline = 'Son təhvil tarixini seçin.';
  }
  if (!input.groupId.trim()) {
    errors.groupId = 'Qrupu seçin.';
  }
  return errors;
}

export function validateLessonForm(input: {
  date: string;
  topic: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.date.trim()) {
    errors.date = 'Dərs tarixini seçin.';
  }
  if (!input.topic.trim()) {
    errors.topic = 'Keçilən mövzunu daxil edin.';
  }
  return errors;
}

export interface StudentRankItem {
  student: Student;
  rank: number;
  ratingScore: number;
  attendancePercentage: number;
  preparationPercentage: number;
  averageExamScore: number | null;
}

export function calculateGroupRanking(
  groupId: string,
  students: Student[],
  lessons: LessonRecord[],
  homeworks: HomeworkAssignment[],
  submissions: HomeworkSubmission[],
  examResults: { groupId: string; maxScore: number; entries: { studentId: string; score: number }[] }[] = [],
): StudentRankItem[] {
  const groupStudents = students.filter((s) => s.groupId === groupId);
  const groupExams = examResults.filter((e) => e.groupId === groupId);

  const raw = groupStudents.map((student) => {
    const stats = calculateStudentStats(student.id, groupId, lessons, homeworks, submissions);
    const hwPct =
      stats.homeworkTotal > 0
        ? Math.round((stats.homeworkCompletedCount / stats.homeworkTotal) * 100)
        : 100;

    const studentScores: number[] = [];
    for (const exam of groupExams) {
      const found = exam.entries.find((e) => e.studentId === student.id);
      if (found && exam.maxScore > 0) {
        studentScores.push(Math.round((found.score / exam.maxScore) * 100));
      }
    }
    const avgExam =
      studentScores.length > 0
        ? Math.round(studentScores.reduce((a, b) => a + b, 0) / studentScores.length)
        : null;

    const ratingScore =
      avgExam !== null
        ? Math.round(
            stats.attendancePercentage * 0.25 +
              stats.preparationPercentage * 0.2 +
              hwPct * 0.2 +
              avgExam * 0.35,
          )
        : Math.round(
            stats.attendancePercentage * 0.4 +
              stats.preparationPercentage * 0.3 +
              hwPct * 0.3,
          );

    return {
      student,
      ratingScore,
      attendancePercentage: stats.attendancePercentage,
      preparationPercentage: stats.preparationPercentage,
      averageExamScore: avgExam,
    };
  });

  raw.sort((a, b) => b.ratingScore - a.ratingScore);
  return raw.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));
}

/**
 * Davamiyyət faizi üçün rəng sinfi:
 * < 35% -> qırmızı (xəbərdarlıq), < 70% -> sarı, 70-100% -> yaşıl.
 */
export function getAttendanceToneClass(percentage: number): string {
  if (percentage < 35) return 'text-rose-700 dark:text-rose-400';
  if (percentage < 70) return 'text-amber-700 dark:text-amber-400';
  return 'text-emerald-700 dark:text-emerald-400';
}

const JS_DAY_TO_AZ_WEEKDAY = [
  'Bazar',
  'Bazar ertəsi',
  'Çərşənbə axşamı',
  'Çərşənbə',
  'Cümə axşamı',
  'Cümə',
  'Şənbə',
];

function parseTimeToMinutes(timeStr: string): number | null {
  const parts = timeStr.trim().split(':');
  if (parts.length !== 2) return null;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  return h * 60 + m;
}

/**
 * Checks whether a group currently has an active lesson within [-15m, +90m]
 * of its scheduled weekday start time or a same-day extra lesson.
 */
export function isLessonActiveNow(
  group: Group,
  extraSessions: ExtraSession[] = [],
  now: Date = new Date(),
): boolean {
  if (!group.isActive) return false;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const weekday = JS_DAY_TO_AZ_WEEKDAY[now.getDay()];
  const pad = (n: number) => String(n).padStart(2, '0');
  const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  if (group.lessonDays.includes(weekday)) {
    const startMin = parseTimeToMinutes(group.startTime);
    if (startMin !== null && nowMinutes >= startMin - 15 && nowMinutes <= startMin + 90) {
      return true;
    }
  }

  return extraSessions.some((item) => {
    if (item.groupId !== group.id || item.type !== 'extra_lesson' || item.date !== todayStr) {
      return false;
    }
    const extraMin = parseTimeToMinutes(item.time);
    return extraMin !== null && nowMinutes >= extraMin - 15 && nowMinutes <= extraMin + 90;
  });
}

/**
 * Counts how many lessons a student missed (`absent`) in a given `YYYY-MM` month.
 */
export function getStudentMonthlyAbsences(
  studentId: string,
  lessons: LessonRecord[],
  yearMonth: string,
): number {
  let count = 0;
  for (const lesson of lessons) {
    if (!lesson.date.startsWith(yearMonth)) continue;
    const entry = lesson.entries.find((e) => e.studentId === studentId);
    if (entry?.attendance === 'absent') {
      count += 1;
    }
  }
  return count;
}

/**
 * Returns sorted `YYYY-MM` keys (newest first) present across the given lessons.
 */
export function getAvailableLessonMonths(lessons: LessonRecord[]): string[] {
  const months = new Set<string>();
  for (const lesson of lessons) {
    if (lesson.date && lesson.date.length >= 7) {
      months.add(lesson.date.slice(0, 7));
    }
  }
  return Array.from(months).sort((a, b) => b.localeCompare(a));
}

export interface PlanDefinition {
  id: PlanTier;
  name: string;
  monthlyPriceAzn: number;
  annualDiscountPct: number;
  firstMonthDiscountPct: number;
  firstDiscountMonths?: number;
  freeTrialMonths: number;
  maxGroups: number | null;
  maxStudents: number | null;
  maxExtraLessonsPerGroup: number | null;
  maxExamsPerGroup: number | null;
  canAddHomework: boolean;
  hasCrownOrGoldFrame: boolean;
}

export const PLAN_DEFINITIONS: Record<PlanTier, PlanDefinition> = {
  free: {
    id: 'free',
    name: 'Adi (Pulsuz)',
    monthlyPriceAzn: 0,
    annualDiscountPct: 0,
    firstMonthDiscountPct: 0,
    freeTrialMonths: 0,
    maxGroups: 2,
    maxStudents: 20,
    maxExtraLessonsPerGroup: 0,
    maxExamsPerGroup: 0,
    canAddHomework: false,
    hasCrownOrGoldFrame: false,
  },
  plus: {
    id: 'plus',
    name: 'Plus',
    monthlyPriceAzn: 10,
    annualDiscountPct: 10,
    firstMonthDiscountPct: 0,
    freeTrialMonths: 0,
    maxGroups: 4,
    maxStudents: 60,
    maxExtraLessonsPerGroup: 1,
    maxExamsPerGroup: 1,
    canAddHomework: true,
    hasCrownOrGoldFrame: true,
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    monthlyPriceAzn: 21,
    annualDiscountPct: 15,
    firstMonthDiscountPct: 0,
    freeTrialMonths: 1,
    maxGroups: 6,
    maxStudents: 100,
    maxExtraLessonsPerGroup: 2,
    maxExamsPerGroup: 2,
    canAddHomework: true,
    hasCrownOrGoldFrame: true,
  },
  ultra: {
    id: 'ultra',
    name: 'Ultra',
    monthlyPriceAzn: 29,
    annualDiscountPct: 20,
    firstMonthDiscountPct: 50,
    firstDiscountMonths: 3,
    freeTrialMonths: 0,
    maxGroups: null,
    maxStudents: null,
    maxExtraLessonsPerGroup: null,
    maxExamsPerGroup: null,
    canAddHomework: true,
    hasCrownOrGoldFrame: true,
  },
};

export function getPlanLimits(plan?: PlanTier): PlanDefinition {
  return PLAN_DEFINITIONS[plan || 'free'];
}

export function isPaidPlan(plan?: PlanTier): boolean {
  return Boolean(plan && plan !== 'free');
}

export function calculateTermPlanPrice(plan: PlanTier, months: 9 | 12): number {
  const def = getPlanLimits(plan);
  if (def.monthlyPriceAzn === 0) return 0;
  const rawTotal = def.monthlyPriceAzn * months;
  const discounted = rawTotal * (1 - def.annualDiscountPct / 100);
  return Math.round(discounted * 100) / 100;
}

export function calculateAnnualPlanPrice(plan: PlanTier): number {
  return calculateTermPlanPrice(plan, 12);
}

export function canCreateGroupUnderPlan(db: AppDatabase, plan?: PlanTier): {
  allowed: boolean;
  current: number;
  max: number | null;
} {
  const def = getPlanLimits(plan);
  const current = db.groups.length;
  return {
    allowed: def.maxGroups === null || current < def.maxGroups,
    current,
    max: def.maxGroups,
  };
}

export function canAddStudentUnderPlan(db: AppDatabase, plan?: PlanTier): {
  allowed: boolean;
  current: number;
  max: number | null;
} {
  const def = getPlanLimits(plan);
  const current = db.students.length;
  return {
    allowed: def.maxStudents === null || current < def.maxStudents,
    current,
    max: def.maxStudents,
  };
}

export function canAddExtraSessionUnderPlan(
  db: AppDatabase,
  groupId: string,
  type: 'extra_lesson' | 'exam',
  plan?: PlanTier,
): {
  allowed: boolean;
  current: number;
  max: number | null;
} {
  const def = getPlanLimits(plan);
  const max = type === 'exam' ? def.maxExamsPerGroup : def.maxExtraLessonsPerGroup;
  const current = (db.extraSessions || []).filter(
    (s) => s.groupId === groupId && s.type === type,
  ).length;
  return {
    allowed: max === null || current < max,
    current,
    max,
  };
}

