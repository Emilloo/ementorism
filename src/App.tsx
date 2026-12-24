import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Layers,
  Users,
  Award,
  UserPlus,
  Crown,
  Settings,
} from 'lucide-react';
import type {
  AppDatabase,
  AuthSession,
  ExamResult,
  ExamScoreEntry,
  ExtraSession,
  Group,
  JoinRequest,
  LessonRecord,
  OfficialExam,
  PlanTier,
  PlatformNotification,
  PreparationStatus,
  Student,
  StudentAttendanceEntry,
  UploadedFileItem,
  UserAccount,
  UserProfilePatch,
  UserRole,
} from './types/domain';
import { repository } from './services/repository';
import {
  canAddExtraSessionUnderPlan,
  canAddStudentUnderPlan,
  canCreateGroupUnderPlan,
  generateInviteCode,
  getPlanLimits,
} from './utils/calculations';
import { useTheme } from './utils/theme';
import { useLanguage } from './i18n/translations';
import { AuthScreen } from './components/auth/AuthScreen';
import { AppShell, type NavItem } from './components/layout/AppShell';
import { TeacherDashboard } from './components/teacher/TeacherDashboard';
import { GroupsView } from './components/teacher/GroupsView';
import { GroupDetailView } from './components/teacher/GroupDetailView';
import { StudentsView } from './components/teacher/StudentsView';
import { StudentProfileView } from './components/teacher/StudentProfileView';
import { JoinRequestsView } from './components/teacher/JoinRequestsView';
import { PlansView } from './components/teacher/PlansView';
import { SettingsView } from './components/teacher/SettingsView';
import { OfficialExamsView } from './components/shared/OfficialExamsView';
import { PeopleSearchView } from './components/shared/PeopleSearchView';
import { ProfileView } from './components/shared/ProfileView';
import { SupportView } from './components/shared/SupportView';
import { StudentDashboardView } from './components/roles/StudentDashboardView';
import { ParentDashboardView } from './components/roles/ParentDashboardView';

type TeacherTab =
  | 'dashboard'
  | 'groups'
  | 'students'
  | 'exams'
  | 'requests'
  | 'plans'
  | 'settings'
  | 'search'
  | 'profile'
  | 'support';

export default function App() {
  const { t } = useLanguage();
  const [theme, setTheme, toggleTheme] = useTheme();
  const [db, setDb] = useState<AppDatabase>(() => repository.loadDatabase());
  const [session, setSession] = useState<AuthSession | null>(() => repository.loadSession());

  // Teacher navigation states
  const [teacherTab, setTeacherTab] = useState<TeacherTab>('dashboard');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [groupInitialTab, setGroupInitialTab] = useState<'attendance' | 'archive' | 'homework' | 'extra' | 'activity' | 'students'>('attendance');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [peopleSearchQuery, setPeopleSearchQuery] = useState('');

  // Check URL parameters (?invite=... or ?autostart=1)
  const [initialInviteCode] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('invite') || '';
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !session) {
      const demoTeacher = db.users.find((u) => u.role === 'teacher');
      if (demoTeacher) {
        const nextSession: AuthSession = { userId: demoTeacher.id, role: demoTeacher.role };
        setSession(nextSession);
        repository.saveSession(nextSession);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateDb = (updater: (prev: AppDatabase) => AppDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      repository.saveDatabase(next);
      return next;
    });
  };

  // Resolve current logged-in user (supports virtual parent accounts created via access code)
  const currentUser: UserAccount | null = (() => {
    if (!session) return null;
    const found = db.users.find((u) => u.id === session.userId);
    if (found) return found;
    if (session.role === 'parent' && session.linkedStudentId) {
      const stu = db.students.find((s) => s.id === session.linkedStudentId);
      if (stu) {
        return {
          id: session.userId,
          fullName: stu.parentName,
          email: `${stu.parentAccessCode.toLowerCase()}@valideyn.az`,
          passwordHash: '',
          role: 'parent',
          phone: stu.parentPhone,
          linkedStudentId: stu.id,
          linkedGroupId: stu.groupId,
          isDemo: stu.isDemo,
          createdAt: stu.joinedAt,
        };
      }
    }
    return null;
  })();

  const handleLoginSuccess = (user: UserAccount) => {
    const nextSession: AuthSession = {
      userId: user.id,
      role: user.role,
      linkedStudentId: user.linkedStudentId,
      linkedStudentIds: user.linkedStudentIds,
      linkedGroupId: user.linkedGroupId,
    };
    setSession(nextSession);
    repository.saveSession(nextSession);
    setTeacherTab('dashboard');
    setSelectedGroupId(null);
    setSelectedStudentId(null);
  };

  const handleLogout = () => {
    setSession(null);
    repository.saveSession(null);
  };

  const handleSwitchDemoRole = (role: UserRole) => {
    const target = db.users.find((u) => u.role === role);
    if (target) {
      handleLoginSuccess(target);
    }
  };

  const handleRegisterTeacher = (fullName: string, email: string, password: string): UserAccount => {
    const newUser: UserAccount = {
      id: `user-teacher-${Date.now()}`,
      fullName,
      email,
      passwordHash: password,
      role: 'teacher',
      createdAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
    }));
    return newUser;
  };

  const handleRegisterParent = (
    fullName: string,
    email: string,
    password: string,
    phone: string,
    studentIds: string[],
  ): UserAccount => {
    const newUser: UserAccount = {
      id: `user-parent-${Date.now()}`,
      fullName,
      email,
      passwordHash: password,
      role: 'parent',
      phone: phone || undefined,
      linkedStudentId: studentIds[0],
      linkedStudentIds: studentIds,
      createdAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
    }));
    return newUser;
  };

  const handleAddChildToParent = (
    studentCode: string,
  ): { ok: boolean; error?: string; studentId?: string } => {
    if (!currentUser) return { ok: false, error: 'Sessiya tapılmadı.' };
    const clean = studentCode.trim().toUpperCase();
    const stu = db.students.find((s) => s.parentAccessCode.toUpperCase() === clean);
    if (!stu) {
      return { ok: false, error: 'Bu şagird kodu tapılmadı. Nümunə: VAL-11A1, VAL-11A2' };
    }

    const existingList =
      currentUser.linkedStudentIds && currentUser.linkedStudentIds.length > 0
        ? currentUser.linkedStudentIds
        : currentUser.linkedStudentId
          ? [currentUser.linkedStudentId]
          : [];

    if (existingList.includes(stu.id)) {
      return { ok: true, studentId: stu.id };
    }

    const nextIds = [...existingList, stu.id];
    const nextSession: AuthSession = {
      ...(session || { userId: currentUser.id, role: currentUser.role }),
      linkedStudentId: nextIds[0],
      linkedStudentIds: nextIds,
    };
    setSession(nextSession);
    repository.saveSession(nextSession);

    updateDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? { ...u, linkedStudentId: nextIds[0], linkedStudentIds: nextIds }
          : u,
      ),
    }));
    return { ok: true, studentId: stu.id };
  };

  const activeTeacherPlan: PlanTier =
    db.users.find((u) => u.role === 'teacher')?.plan || 'free';

  const handleAddExtraSession = (input: Omit<ExtraSession, 'id' | 'createdAt'>) => {
    const planToCheck = currentUser?.role === 'teacher' ? currentUser.plan : activeTeacherPlan;
    if (!canAddExtraSessionUnderPlan(db, input.groupId, input.type, planToCheck).allowed) {
      return;
    }
    const newItem: ExtraSession = {
      ...input,
      id: `ext-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      extraSessions: [newItem, ...(prev.extraSessions || [])],
    }));
  };

  const handleUpdateExtraSession = (
    id: string,
    patch: { title: string; date: string; time: string; note?: string },
  ) => {
    updateDb((prev) => ({
      ...prev,
      extraSessions: (prev.extraSessions || []).map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }));
  };

  const handleDeleteExtraSession = (id: string) => {
    updateDb((prev) => ({
      ...prev,
      extraSessions: (prev.extraSessions || []).filter((item) => item.id !== id),
    }));
  };

  const handleSaveExamResult = (input: {
    groupId: string;
    examTitle: string;
    date: string;
    maxScore: number;
    entries: ExamScoreEntry[];
  }) => {
    const newRes: ExamResult = {
      ...input,
      id: `exres-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      examResults: [newRes, ...(prev.examResults || [])],
    }));
  };

  const handleAddOfficialExam = (input: Omit<OfficialExam, 'id'>) => {
    const newOff: OfficialExam = {
      ...input,
      id: `off-${Date.now()}`,
    };
    updateDb((prev) => ({
      ...prev,
      officialExams: [newOff, ...(prev.officialExams || [])],
    }));
  };

  const handleResetPassword = (email: string, newPassword: string): boolean => {
    const idx = db.users.findIndex((u) => u.email.toLowerCase() === email.toLowerCase());
    if (idx === -1) return false;
    updateDb((prev) => ({
      ...prev,
      users: prev.users.map((u, i) => (i === idx ? { ...u, passwordHash: newPassword } : u)),
    }));
    return true;
  };

  const handleSubmitJoinRequest = (req: Omit<JoinRequest, 'id' | 'status' | 'createdAt'>) => {
    const newReq: JoinRequest = {
      ...req,
      id: `req-${Date.now()}`,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    const grpName = db.groups.find((g) => g.id === req.groupId)?.name || 'Qrup';
    const notif: PlatformNotification = {
      id: `notif-${Date.now()}`,
      title: 'Yeni qoşulma müraciəti',
      message: `${req.studentName} "${grpName}" üçün qoşulma sorğusu göndərib.`,
      type: 'group',
      targetRoles: ['teacher'],
      groupId: req.groupId,
      createdAt: new Date().toISOString(),
      readByUserIds: [],
    };
    updateDb((prev) => ({
      ...prev,
      joinRequests: [newReq, ...prev.joinRequests],
      notifications: [notif, ...prev.notifications],
    }));
  };

  // Teacher & Student Admin Mutations
  const handleCreateGroup = (input: {
    name: string;
    subject: string;
    lessonDays: string[];
    startTime: string;
    description: string;
  }) => {
    if (!currentUser) return;
    if (!canCreateGroupUnderPlan(db, currentUser.plan).allowed) return;
    const newGroup: Group = {
      id: `grp-${Date.now()}`,
      name: input.name,
      subject: input.subject,
      lessonDays: input.lessonDays,
      startTime: input.startTime,
      description: input.description,
      inviteCode: generateInviteCode('AZ'),
      teacherId: currentUser.id,
      studentAdminId: null,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      groups: [newGroup, ...prev.groups],
    }));
  };

  const handleHandleJoinRequest = (requestId: string, action: 'approve' | 'reject') => {
    const req = db.joinRequests.find((r) => r.id === requestId);
    if (!req) return;
    if (action === 'approve' && !canAddStudentUnderPlan(db, activeTeacherPlan).allowed) {
      return;
    }
    updateDb((prev) => {
      const updatedRequests = prev.joinRequests.map((r) =>
        r.id === requestId
          ? { ...r, status: (action === 'approve' ? 'approved' : 'rejected') as JoinRequest['status'] }
          : r,
      );
      if (action === 'reject') {
        return { ...prev, joinRequests: updatedRequests };
      }
      const newStudent: Student = {
        id: `stu-${Date.now()}`,
        fullName: req.studentName,
        email: req.studentEmail,
        phone: req.parentPhone || '+994 50 000 00 00',
        parentName: `${req.studentName} (Valideyn)`,
        parentPhone: req.parentPhone || '+994 50 000 00 00',
        parentAccessCode: generateInviteCode('VAL'),
        groupId: req.groupId,
        teacherNotes: 'Dəvət linki ilə qrupa qoşulub.',
        isDemo: false,
        joinedAt: '2026-12-09',
      };
      return {
        ...prev,
        joinRequests: updatedRequests,
        students: [...prev.students, newStudent],
      };
    });
  };

  const handleAddStudent = (input: {
    groupId: string;
    fullName: string;
    email: string;
    phone: string;
    parentName: string;
    parentPhone: string;
  }) => {
    const planToCheck = currentUser?.role === 'teacher' ? currentUser.plan : activeTeacherPlan;
    if (!canAddStudentUnderPlan(db, planToCheck).allowed) return;
    const newStu: Student = {
      id: `stu-${Date.now()}`,
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      parentName: input.parentName,
      parentPhone: input.parentPhone,
      parentAccessCode: generateInviteCode('VAL'),
      groupId: input.groupId,
      teacherNotes: '',
      isDemo: false,
      joinedAt: '2026-12-09',
    };
    updateDb((prev) => ({
      ...prev,
      students: [...prev.students, newStu],
    }));
  };

  const handleRemoveStudent = (studentId: string) => {
    updateDb((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== studentId),
      groups: prev.groups.map((g) =>
        g.studentAdminId === studentId ? { ...g, studentAdminId: null } : g,
      ),
    }));
    if (selectedStudentId === studentId) {
      setSelectedStudentId(null);
    }
  };

  const handleSetStudentAdmin = (groupId: string, studentId: string | null) => {
    updateDb((prev) => ({
      ...prev,
      groups: prev.groups.map((g) =>
        g.id === groupId ? { ...g, studentAdminId: studentId } : g,
      ),
    }));
  };

  const handleSaveStudentNote = (studentId: string, note: string) => {
    const stu = db.students.find((s) => s.id === studentId);
    const notif: PlatformNotification = {
      id: `notif-${Date.now()}`,
      title: 'Müəllim yeni qeyd əlavə etdi',
      message: `${stu?.fullName || 'Şagird'} profilində müəllim qeydi yeniləndi.`,
      type: 'note',
      targetRoles: ['parent', 'student', 'student_admin'],
      studentId,
      groupId: stu?.groupId,
      createdAt: new Date().toISOString(),
      readByUserIds: [],
    };
    updateDb((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, teacherNotes: note } : s,
      ),
      notifications: [notif, ...prev.notifications],
    }));
  };

  const handleSaveAttendanceLesson = (input: {
    groupId: string;
    date: string;
    topic: string;
    notes: string;
    entries: StudentAttendanceEntry[];
  }) => {
    if (!currentUser) return;
    const newLesson: LessonRecord = {
      id: `les-${Date.now()}`,
      groupId: input.groupId,
      date: input.date,
      topic: input.topic,
      notes: input.notes,
      summary: `${input.entries.length} şagird üzrə davamiyyət qeydə alındı.`,
      entries: input.entries,
      files: [],
      createdBy: currentUser.fullName,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const notif: PlatformNotification = {
      id: `notif-${Date.now()}`,
      title: 'Davamiyyət məlumatı yeniləndi',
      message: `"${input.topic}" dərsi üzrə davamiyyət və hazırlıq nəticələri qeyd olundu.`,
      type: 'attendance',
      targetRoles: ['student', 'student_admin', 'parent'],
      groupId: input.groupId,
      createdAt: new Date().toISOString(),
      readByUserIds: [],
    };
    updateDb((prev) => ({
      ...prev,
      lessons: [newLesson, ...prev.lessons],
      notifications: [notif, ...prev.notifications],
    }));
  };

  const handleCreateHomework = (input: {
    groupId: string;
    title: string;
    description: string;
    deadline: string;
    attachments: UploadedFileItem[];
  }) => {
    if (!currentUser) return;
    const planToCheck = currentUser.role === 'teacher' ? currentUser.plan : activeTeacherPlan;
    if (!getPlanLimits(planToCheck).canAddHomework) return;
    const newHw = {
      id: `hw-${Date.now()}`,
      groupId: input.groupId,
      title: input.title,
      description: input.description,
      deadline: input.deadline,
      attachments: input.attachments,
      createdBy: currentUser.fullName,
      createdByRole: currentUser.role,
      createdAt: new Date().toISOString(),
    };
    const notif: PlatformNotification = {
      id: `notif-${Date.now()}`,
      title: 'Yeni ev tapşırığı əlavə edildi',
      message: `"${input.title}" tapşırığı paylaşıldı.`,
      type: 'homework',
      targetRoles: ['teacher', 'student', 'student_admin', 'parent'],
      groupId: input.groupId,
      createdAt: new Date().toISOString(),
      readByUserIds: [],
    };
    updateDb((prev) => ({
      ...prev,
      homeworks: [newHw, ...prev.homeworks],
      notifications: [notif, ...prev.notifications],
    }));
  };

  const handleReviewSubmission = (submissionId: string, feedback: string) => {
    const sub = db.submissions.find((s) => s.id === submissionId);
    const hw = db.homeworks.find((h) => h.id === sub?.homeworkId);
    const notif: PlatformNotification = {
      id: `notif-${Date.now()}`,
      title: 'Müəllim tapşırığı yoxladı',
      message: `"${hw?.title || 'Tapşırıq'}" üzrə rəy əlavə edildi: ${feedback}`,
      type: 'note',
      targetRoles: ['student', 'student_admin', 'parent'],
      groupId: hw?.groupId,
      studentId: sub?.studentId,
      createdAt: new Date().toISOString(),
      readByUserIds: [],
    };
    updateDb((prev) => ({
      ...prev,
      submissions: prev.submissions.map((s) =>
        s.id === submissionId
          ? {
              ...s,
              status: 'reviewed',
              teacherFeedback: feedback,
              reviewedAt: new Date().toISOString(),
            }
          : s,
      ),
      notifications: [notif, ...prev.notifications],
    }));
  };

  const handleSubmitHomework = (input: {
    homeworkId: string;
    studentId: string;
    answerText: string;
    attachments: UploadedFileItem[];
  }) => {
    const hw = db.homeworks.find((h) => h.id === input.homeworkId);
    const todayStr = '2026-12-09';
    const isLate = hw ? todayStr > hw.deadline : false;
    const stu = db.students.find((s) => s.id === input.studentId);

    updateDb((prev) => {
      const existing = prev.submissions.find(
        (s) => s.homeworkId === input.homeworkId && s.studentId === input.studentId,
      );
      const nextSubs = existing
        ? prev.submissions.map((s) =>
            s.id === existing.id
              ? {
                  ...s,
                  answerText: input.answerText,
                  attachments: input.attachments,
                  status: (isLate ? 'late' : 'submitted') as 'late' | 'submitted',
                  submittedAt: new Date().toISOString(),
                }
              : s,
          )
        : [
            {
              id: `sub-${Date.now()}`,
              homeworkId: input.homeworkId,
              studentId: input.studentId,
              answerText: input.answerText,
              attachments: input.attachments,
              status: (isLate ? 'late' : 'submitted') as 'late' | 'submitted',
              submittedAt: new Date().toISOString(),
            },
            ...prev.submissions,
          ];

      const notif: PlatformNotification = {
        id: `notif-${Date.now()}`,
        title: 'Ev tapşırığı təhvil verildi',
        message: `${stu?.fullName || 'Şagird'} "${hw?.title || 'tapşırıq'}" üzrə cavab göndərdi.`,
        type: 'homework',
        targetRoles: ['teacher'],
        groupId: hw?.groupId,
        createdAt: new Date().toISOString(),
        readByUserIds: [],
      };

      return {
        ...prev,
        submissions: nextSubs,
        notifications: [notif, ...prev.notifications],
      };
    });
  };

  const handleCreateArchiveLesson = (input: {
    groupId: string;
    date: string;
    topic: string;
    notes: string;
    summary: string;
    homeworkText: string;
    files: UploadedFileItem[];
  }) => {
    if (!currentUser) return;
    const newLesson: LessonRecord = {
      id: `les-${Date.now()}`,
      groupId: input.groupId,
      date: input.date,
      topic: input.topic,
      notes: input.notes,
      summary: input.summary,
      homeworkText: input.homeworkText || undefined,
      entries: [],
      files: input.files,
      createdBy: currentUser.fullName,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const notif: PlatformNotification = {
      id: `notif-${Date.now()}`,
      title: 'Yeni dərs materialı yükləndi',
      message: `${currentUser.fullName} "${input.topic}" dərsini arxivə əlavə etdi.`,
      type: 'material',
      targetRoles: ['teacher', 'student', 'student_admin', 'parent'],
      groupId: input.groupId,
      createdAt: new Date().toISOString(),
      readByUserIds: [],
    };
    updateDb((prev) => ({
      ...prev,
      lessons: [newLesson, ...prev.lessons],
      notifications: [notif, ...prev.notifications],
    }));
  };

  const handleAddFilesToLesson = (lessonId: string, files: UploadedFileItem[]) => {
    if (!currentUser) return;
    const les = db.lessons.find((l) => l.id === lessonId);
    const notif: PlatformNotification = {
      id: `notif-${Date.now()}`,
      title: 'Yeni dərs materialları yükləndi',
      message: `${currentUser.fullName} "${les?.topic || 'Dərs'}" üçün ${files.length} yeni fayl əlavə etdi.`,
      type: 'material',
      targetRoles: ['teacher', 'student', 'student_admin', 'parent'],
      groupId: les?.groupId,
      createdAt: new Date().toISOString(),
      readByUserIds: [],
    };
    updateDb((prev) => ({
      ...prev,
      lessons: prev.lessons.map((l) =>
        l.id === lessonId
          ? { ...l, files: [...l.files, ...files], updatedAt: new Date().toISOString() }
          : l,
      ),
      notifications: [notif, ...prev.notifications],
    }));
  };

  const handleUpdateLessonNotes = (lessonId: string, notes: string, summary: string) => {
    updateDb((prev) => ({
      ...prev,
      lessons: prev.lessons.map((l) =>
        l.id === lessonId
          ? { ...l, notes, summary, updatedAt: new Date().toISOString() }
          : l,
      ),
    }));
  };

  const handleMarkNotificationRead = (notificationId: string) => {
    if (!currentUser) return;
    updateDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notificationId && !n.readByUserIds.includes(currentUser.id)
          ? { ...n, readByUserIds: [...n.readByUserIds, currentUser.id] }
          : n,
      ),
    }));
  };

  const handleMarkAllNotificationsRead = () => {
    if (!currentUser) return;
    updateDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        !n.readByUserIds.includes(currentUser.id)
          ? { ...n, readByUserIds: [...n.readByUserIds, currentUser.id] }
          : n,
      ),
    }));
  };

  const handleUpdateTeacherProfile = (fullName: string, phone: string) => {
    if (!currentUser) return;
    updateDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, fullName, phone } : u,
      ),
    }));
  };

  const handleUpdateFullProfile = (patch: UserProfilePatch) => {
    if (!currentUser) return;
    updateDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, ...patch } : u,
      ),
    }));
  };

  const handleUpdateStudentPreparation = (
    lessonId: string,
    studentId: string,
    preparation: PreparationStatus,
  ) => {
    updateDb((prev) => ({
      ...prev,
      lessons: prev.lessons.map((l) => {
        if (l.id !== lessonId) return l;
        const exists = l.entries.some((e) => e.studentId === studentId);
        const nextEntries = exists
          ? l.entries.map((e) => (e.studentId === studentId ? { ...e, preparation } : e))
          : [...l.entries, { studentId, attendance: 'present' as const, preparation }];
        return { ...l, entries: nextEntries, updatedAt: new Date().toISOString() };
      }),
    }));
  };

  const handleResetDemoData = () => {
    const fresh = repository.resetDemoDatabase();
    setDb(fresh);
    const demoTeacher = fresh.users.find((u) => u.role === 'teacher');
    if (demoTeacher) {
      handleLoginSuccess(demoTeacher);
    }
  };

  // 1. Auth screen if not logged in
  if (!currentUser) {
    return (
      <AuthScreen
        db={db}
        initialInviteCode={initialInviteCode}
        theme={theme}
        onToggleTheme={toggleTheme}
        onLoginSuccess={handleLoginSuccess}
        onRegisterTeacher={handleRegisterTeacher}
        onRegisterParent={handleRegisterParent}
        onSubmitJoinRequest={handleSubmitJoinRequest}
      />
    );
  }

  // 2. Parent Interface
  if (currentUser.role === 'parent') {
    return (
      <ParentDashboardView
        db={db}
        currentUser={currentUser}
        theme={theme}
        onSetTheme={setTheme}
        onToggleTheme={toggleTheme}
        onLogout={handleLogout}
        onSwitchDemoRole={handleSwitchDemoRole}
        onUpdateProfile={handleUpdateFullProfile}
        onAddChildToParent={handleAddChildToParent}
      />
    );
  }

  // 3. Student & Student Administrator Interface
  if (currentUser.role === 'student' || currentUser.role === 'student_admin') {
    return (
      <StudentDashboardView
        db={db}
        currentUser={currentUser}
        teacherPlan={activeTeacherPlan}
        theme={theme}
        onSetTheme={setTheme}
        onToggleTheme={toggleTheme}
        onLogout={handleLogout}
        onSwitchDemoRole={handleSwitchDemoRole}
        onUpdateProfile={handleUpdateFullProfile}
        onCreateHomework={handleCreateHomework}
        onCreateArchiveLesson={handleCreateArchiveLesson}
        onAddFilesToLesson={handleAddFilesToLesson}
        onUpdateLessonNotes={handleUpdateLessonNotes}
        onSaveAttendanceLesson={handleSaveAttendanceLesson}
        onAddStudent={handleAddStudent}
      />
    );
  }

  // 4. Teacher Interface
  const pendingJoinRequests = db.joinRequests.filter((r) => r.status === 'pending').length;

  const teacherNavItems: NavItem[] = [
    { id: 'dashboard', label: t('navDashboard'), icon: LayoutDashboard },
    { id: 'groups', label: t('navGroups'), icon: Layers },
    { id: 'students', label: t('navStudents'), icon: Users },
    { id: 'exams', label: t('navExams'), icon: Award },
    { id: 'requests', label: t('navRequests'), icon: UserPlus, badgeCount: pendingJoinRequests },
    { id: 'plans', label: 'Plans', icon: Crown },
    { id: 'settings', label: t('navSettings'), icon: Settings },
  ];

  const activeGroup = selectedGroupId
    ? db.groups.find((g) => g.id === selectedGroupId) || null
    : null;
  const activeStudent = selectedStudentId
    ? db.students.find((s) => s.id === selectedStudentId) || null
    : null;

  const teacherPageTitles: Record<TeacherTab, string> = {
    dashboard: t('navDashboard'),
    groups: activeGroup ? activeGroup.name : t('navGroups'),
    students: activeStudent ? activeStudent.fullName : t('navStudents'),
    exams: t('navExams'),
    requests: t('navRequests'),
    plans: 'Plans',
    settings: t('navSettings'),
    search: t('navSearch'),
    profile: t('navProfile'),
    support: t('navSupport'),
  };

  const openPlansTab = () => {
    setTeacherTab('plans');
    setSelectedGroupId(null);
    setSelectedStudentId(null);
  };

  return (
    <AppShell
      user={currentUser}
      navItems={teacherNavItems}
      activeNavId={teacherTab}
      isProfileActive={teacherTab === 'profile'}
      isSupportActive={teacherTab === 'support'}
      isSearchActive={teacherTab === 'search'}
      searchQuery={peopleSearchQuery}
      onSelectNav={(id) => {
        setTeacherTab(id as TeacherTab);
        setSelectedGroupId(null);
        setSelectedStudentId(null);
      }}
      onOpenProfile={() => {
        setTeacherTab('profile');
        setSelectedGroupId(null);
        setSelectedStudentId(null);
      }}
      onOpenSupport={() => {
        setTeacherTab('support');
        setSelectedGroupId(null);
        setSelectedStudentId(null);
      }}
      onOpenSearch={() => {
        setTeacherTab('search');
        setSelectedGroupId(null);
        setSelectedStudentId(null);
      }}
      onSearchQueryChange={setPeopleSearchQuery}
      theme={theme}
      onToggleTheme={toggleTheme}
      pageTitle={teacherPageTitles[teacherTab]}
    >
      {teacherTab === 'dashboard' && (
        <TeacherDashboard
          db={db}
          onNavigate={(tab) => {
            if (tab === 'attendance' || tab === 'archive') {
              const firstGrp = db.groups[0]?.id;
              if (firstGrp) {
                setSelectedGroupId(firstGrp);
                setGroupInitialTab(tab === 'archive' ? 'archive' : 'attendance');
                setTeacherTab('groups');
                return;
              }
            }
            setTeacherTab(tab as TeacherTab);
          }}
          onOpenGroup={(grpId) => {
            setSelectedGroupId(grpId);
            setGroupInitialTab('attendance');
            setTeacherTab('groups');
          }}
          onStartAttendanceForGroup={(grpId) => {
            setSelectedGroupId(grpId);
            setGroupInitialTab('attendance');
            setTeacherTab('groups');
          }}
        />
      )}

      {teacherTab === 'groups' &&
        (activeGroup ? (
          <GroupDetailView
            db={db}
            currentUser={currentUser}
            group={activeGroup}
            initialTab={groupInitialTab}
            plan={currentUser.plan}
            onOpenPlans={openPlansTab}
            onBack={() => setSelectedGroupId(null)}
            onOpenStudent={(stuId) => {
              setSelectedStudentId(stuId);
              setTeacherTab('students');
            }}
            onAddStudent={handleAddStudent}
            onRemoveStudent={handleRemoveStudent}
            onSetStudentAdmin={handleSetStudentAdmin}
            onSaveAttendanceLesson={handleSaveAttendanceLesson}
            onCreateArchiveLesson={handleCreateArchiveLesson}
            onAddFilesToLesson={handleAddFilesToLesson}
            onUpdateLessonNotes={handleUpdateLessonNotes}
            onCreateHomework={handleCreateHomework}
            onAddExtraSession={handleAddExtraSession}
            onUpdateExtraSession={handleUpdateExtraSession}
            onDeleteExtraSession={handleDeleteExtraSession}
            onSaveExamResult={handleSaveExamResult}
            onUpdateStudentPreparation={handleUpdateStudentPreparation}
          />
        ) : (
          <GroupsView
            db={db}
            plan={currentUser.plan}
            onOpenPlans={openPlansTab}
            onOpenGroup={(grpId) => {
              setSelectedGroupId(grpId);
              setGroupInitialTab('attendance');
            }}
            onCreateGroup={handleCreateGroup}
          />
        ))}

      {teacherTab === 'students' &&
        (activeStudent ? (
          <StudentProfileView
            db={db}
            student={activeStudent}
            onBack={() => setSelectedStudentId(null)}
            onSaveNote={handleSaveStudentNote}
          />
        ) : (
          <StudentsView
            db={db}
            plan={currentUser.plan}
            onOpenPlans={openPlansTab}
            onOpenStudent={(stuId) => setSelectedStudentId(stuId)}
            onAddStudent={handleAddStudent}
          />
        ))}

      {teacherTab === 'exams' && (
        <OfficialExamsView
          db={db}
          currentUser={currentUser}
          onAddOfficialExam={handleAddOfficialExam}
        />
      )}

      {teacherTab === 'requests' && (
        <JoinRequestsView
          db={db}
          plan={currentUser.plan}
          onOpenPlans={openPlansTab}
          onHandleJoinRequest={handleHandleJoinRequest}
        />
      )}

      {teacherTab === 'plans' && (
        <PlansView
          db={db}
          currentPlan={currentUser.plan || 'free'}
          onSelectPlan={(plan) => handleUpdateFullProfile({ plan })}
        />
      )}

      {teacherTab === 'settings' && (
        <SettingsView
          db={db}
          currentUser={currentUser}
          theme={theme}
          onSetTheme={setTheme}
          onUpdateProfile={handleUpdateTeacherProfile}
          onSetStudentAdmin={handleSetStudentAdmin}
          onResetDemoData={handleResetDemoData}
        />
      )}

      {teacherTab === 'profile' && (
        <ProfileView
          user={currentUser}
          onUpdateProfile={handleUpdateFullProfile}
          onSwitchDemoRole={handleSwitchDemoRole}
          onLogout={handleLogout}
        />
      )}

      {teacherTab === 'support' && <SupportView />}

      {teacherTab === 'search' && (
        <PeopleSearchView
          db={db}
          query={peopleSearchQuery}
          onQueryChange={setPeopleSearchQuery}
        />
      )}
    </AppShell>
  );
}
