import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGroupInviteUrl,
  buildWhatsAppShareUrl,
  calculateGroupStats,
  calculateStudentStats,
  calculateTeacherOverview,
  formatAzDate,
  getParentIsolatedData,
  getRolePermissions,
  getStudentMonthlyAbsences,
  getPlanLimits,
  calculateAnnualPlanPrice,
  calculateTermPlanPrice,
  canCreateGroupUnderPlan,
  canAddStudentUnderPlan,
  canAddExtraSessionUnderPlan,
  getVisibleNotifications,
  isLessonActiveNow,
  resolveSubmissionStatus,
  validateGroupForm,
  validateHomeworkForm,
  validateLoginForm,
} from './calculations';
import type { AppDatabase, Group, HomeworkAssignment, LessonRecord, Student } from '../types/domain';

const sampleGroup: Group = {
  id: 'g1',
  name: 'Riyaziyyat — 11A',
  subject: 'Riyaziyyat',
  lessonDays: ['Bazar ertəsi', 'Çərşənbə'],
  startTime: '15:00',
  description: 'Buraxılış imtahanına hazırlıq',
  inviteCode: 'RIY-11A',
  teacherId: 't1',
  studentAdminId: 's1',
  isActive: true,
  createdAt: '2026-10-01T10:00:00Z',
};

const sampleStudents: Student[] = [
  {
    id: 's1',
    fullName: 'Aysel Həsənova',
    email: 'aysel@demo.az',
    phone: '+994501112233',
    parentName: 'Kamran Həsənov',
    parentPhone: '+994501110000',
    parentAccessCode: 'VAL-1111',
    groupId: 'g1',
    teacherNotes: 'Fəaldır',
    isDemo: true,
    joinedAt: '2026-10-01',
  },
  {
    id: 's2',
    fullName: 'Murad Əliyev',
    email: 'murad@demo.az',
    phone: '+994502223344',
    parentName: 'Leyla Əliyeva',
    parentPhone: '+994502220000',
    parentAccessCode: 'VAL-2222',
    groupId: 'g1',
    teacherNotes: 'Ev tapşırıqlarına diqqət etməlidir',
    isDemo: true,
    joinedAt: '2026-10-01',
  },
];

const sampleLessons: LessonRecord[] = [
  {
    id: 'l1',
    groupId: 'g1',
    date: '2026-12-01',
    topic: 'Loqarifmik tənliklər',
    notes: 'Əsas düsturlar təkrarlandı',
    summary: '15 məsələ həll edildi',
    entries: [
      { studentId: 's1', attendance: 'present', preparation: 'prepared' },
      { studentId: 's2', attendance: 'absent', preparation: 'not_prepared', preparationNote: 'Gəlmədi' },
    ],
    files: [],
    createdBy: 't1',
    createdAt: '2026-12-01T17:00:00Z',
    updatedAt: '2026-12-01T17:00:00Z',
  },
  {
    id: 'l2',
    groupId: 'g1',
    date: '2026-12-04',
    topic: 'Üstlü bərabərsizliklər',
    notes: 'Qrafik üsul izah olundu',
    summary: 'Test tapşırıqları işləndi',
    entries: [
      { studentId: 's1', attendance: 'late', preparation: 'partially_prepared' },
      { studentId: 's2', attendance: 'absent', preparation: 'not_prepared', preparationNote: 'Ev tapşırığını etməyib' },
    ],
    files: [],
    createdBy: 't1',
    createdAt: '2026-12-04T17:00:00Z',
    updatedAt: '2026-12-04T17:00:00Z',
  },
];

const sampleHomeworks: HomeworkAssignment[] = [
  {
    id: 'hw1',
    groupId: 'g1',
    title: 'Loqarifm testləri',
    description: 'Səhifə 42-dəki bütün misalları həll edin.',
    deadline: '2026-12-05',
    attachments: [],
    createdBy: 't1',
    createdByRole: 'teacher',
    createdAt: '2026-12-01T17:30:00Z',
  },
];

test('formatAzDate formats numeric and long Azerbaijani dates accurately', () => {
  assert.equal(formatAzDate('2026-12-09', 'numeric'), '09.12.2026');
  assert.equal(formatAzDate('2026-12-09', 'long'), '9 dekabr 2026');
  assert.equal(formatAzDate('2026-01-05', 'long'), '5 yanvar 2026');
});

test('calculateStudentStats computes attendance, preparation, and attention flags', () => {
  const s1Stats = calculateStudentStats('s1', 'g1', sampleLessons, sampleHomeworks, [
    {
      id: 'sub1',
      homeworkId: 'hw1',
      studentId: 's1',
      answerText: 'Həll olundu',
      attachments: [],
      status: 'reviewed',
      submittedAt: '2026-12-04T12:00:00Z',
      teacherFeedback: 'Əla',
    },
  ]);

  assert.equal(s1Stats.totalLessons, 2);
  assert.equal(s1Stats.presentCount, 1);
  assert.equal(s1Stats.lateCount, 1);
  assert.equal(s1Stats.absentCount, 0);
  assert.equal(s1Stats.attendancePercentage, 100);
  assert.equal(s1Stats.preparationPercentage, 75);
  assert.equal(s1Stats.homeworkReviewedCount, 1);
  assert.equal(s1Stats.needsAttention, false);

  const s2Stats = calculateStudentStats('s2', 'g1', sampleLessons, sampleHomeworks, []);
  assert.equal(s2Stats.attendancePercentage, 0);
  assert.equal(s2Stats.absentCount, 2);
  assert.equal(s2Stats.needsAttention, true);
  assert.ok(s2Stats.attentionReasons.length >= 1);
});

test('calculateGroupStats and teacher overview aggregate numbers accurately', () => {
  const gStats = calculateGroupStats(sampleGroup, sampleStudents, sampleLessons, sampleHomeworks);
  assert.equal(gStats.studentCount, 2);
  assert.equal(gStats.lessonCount, 2);
  assert.equal(gStats.attendancePercentage, 50);

  const db: AppDatabase = {
    users: [],
    groups: [sampleGroup],
    joinRequests: [],
    students: sampleStudents,
    lessons: sampleLessons,
    homeworks: sampleHomeworks,
    submissions: [],
    notifications: [],
  };

  const overview = calculateTeacherOverview(db, 2026, 12);
  assert.equal(overview.totalStudents, 2);
  assert.equal(overview.activeGroupsCount, 1);
  assert.equal(overview.lessonsThisMonthCount, 2);
  assert.equal(overview.overallAttendancePercentage, 50);
  assert.equal(overview.studentsWithAttention.length, 1);
});

test('getRolePermissions enforces Student Administrator restrictions', () => {
  const adminPerms = getRolePermissions('student_admin');
  assert.equal(adminPerms.canManageLessonNotesAndFiles, true);
  assert.equal(adminPerms.canCreateHomework, true);
  assert.equal(adminPerms.canSubmitHomework, true);
  assert.equal(adminPerms.canRemoveStudent, false);
  assert.equal(adminPerms.canManageAttendance, false);
  assert.equal(adminPerms.canAppointStudentAdmin, false);

  const teacherPerms = getRolePermissions('teacher');
  assert.equal(teacherPerms.canManageAttendance, true);
  assert.equal(teacherPerms.canRemoveStudent, true);
  assert.equal(teacherPerms.canAppointStudentAdmin, true);
});

test('getParentIsolatedData strips other students attendance records', () => {
  const db: AppDatabase = {
    users: [],
    groups: [sampleGroup],
    joinRequests: [],
    students: sampleStudents,
    lessons: sampleLessons,
    homeworks: sampleHomeworks,
    submissions: [],
    notifications: [],
  };

  const isolated = getParentIsolatedData(db, 's1');
  assert.ok(isolated);
  assert.equal(isolated.student.id, 's1');
  for (const lesson of isolated.lessons) {
    assert.equal(lesson.entries.length, 1);
    assert.equal(lesson.entries[0].studentId, 's1');
  }
});

test('getVisibleNotifications filters by role and linked student', () => {
  const notifications = [
    {
      id: 'n1',
      title: 'Yeni qeyd',
      message: 's1 üçün qeyd',
      type: 'note' as const,
      targetRoles: ['parent' as const, 'student' as const],
      studentId: 's1',
      groupId: 'g1',
      createdAt: '2026-12-09T10:00:00Z',
      readByUserIds: [],
    },
    {
      id: 'n2',
      title: 'Digər şagird qeydi',
      message: 's2 üçün qeyd',
      type: 'note' as const,
      targetRoles: ['parent' as const],
      studentId: 's2',
      groupId: 'g1',
      createdAt: '2026-12-09T11:00:00Z',
      readByUserIds: [],
    },
  ];

  const parentS1 = {
    id: 'p1',
    fullName: 'Kamran Həsənov',
    email: 'p1@demo.az',
    passwordHash: '1234',
    role: 'parent' as const,
    linkedStudentId: 's1',
    linkedGroupId: 'g1',
    createdAt: '2026-10-01',
  };

  const visible = getVisibleNotifications(notifications, parentS1);
  assert.equal(visible.length, 1);
  assert.equal(visible[0].id, 'n1');
});

test('resolveSubmissionStatus detects pending vs late when unsubmitted', () => {
  assert.equal(resolveSubmissionStatus(sampleHomeworks[0], undefined, '2026-12-04'), 'pending');
  assert.equal(resolveSubmissionStatus(sampleHomeworks[0], undefined, '2026-12-09'), 'late');
});

test('invite URL and WhatsApp URL helpers generate valid links', () => {
  const inviteUrl = buildGroupInviteUrl('https://tutorhub.az/', 'RIY-11A');
  assert.equal(inviteUrl, 'https://tutorhub.az/?invite=RIY-11A');
  const wa = buildWhatsAppShareUrl('Riyaziyyat — 11A', inviteUrl);
  assert.ok(wa.startsWith('https://wa.me/?text='));
});

test('form validators return clear Azerbaijani error messages', () => {
  const loginErr = validateLoginForm('invalid-email', '12');
  assert.ok(loginErr.email);
  assert.ok(loginErr.password);

  const grpErr = validateGroupForm({ name: '', subject: '', lessonDays: [], startTime: '' });
  assert.ok(grpErr.name);
  assert.ok(grpErr.subject);
  assert.ok(grpErr.lessonDays);
  assert.ok(grpErr.startTime);

  const hwErr = validateHomeworkForm({ title: '', description: '', deadline: '', groupId: '' });
  assert.ok(hwErr.title);
  assert.ok(hwErr.description);
  assert.ok(hwErr.deadline);
  assert.ok(hwErr.groupId);
});

test('isLessonActiveNow validates scheduled weekday and time window', () => {
  // 2026-12-09 is a Wednesday (Çərşənbə), sampleGroup starts at 15:00
  const duringLesson = new Date(2026, 11, 9, 15, 25, 0);
  const outsideTime = new Date(2026, 11, 9, 19, 0, 0);
  const wrongDay = new Date(2026, 11, 10, 15, 15, 0); // Thursday

  assert.equal(isLessonActiveNow(sampleGroup, [], duringLesson), true);
  assert.equal(isLessonActiveNow(sampleGroup, [], outsideTime), false);
  assert.equal(isLessonActiveNow(sampleGroup, [], wrongDay), false);

  const extraActive = isLessonActiveNow(
    sampleGroup,
    [
      {
        id: 'ext-live',
        groupId: 'g1',
        type: 'extra_lesson',
        title: 'Əlavə dərs',
        date: '2026-12-10',
        time: '15:00',
        createdAt: '2026-12-10T10:00:00Z',
      },
    ],
    wrongDay,
  );
  assert.equal(extraActive, true);
});

test('getStudentMonthlyAbsences counts monthly absent records accurately', () => {
  assert.equal(getStudentMonthlyAbsences('s2', sampleLessons, '2026-12'), 2);
  assert.equal(getStudentMonthlyAbsences('s1', sampleLessons, '2026-12'), 0);
  assert.equal(getStudentMonthlyAbsences('s2', sampleLessons, '2026-11'), 0);
});

test('subscription plan limits and pricing rules match specifications', () => {
  const free = getPlanLimits('free');
  assert.equal(free.maxGroups, 2);
  assert.equal(free.maxStudents, 20);
  assert.equal(free.maxExtraLessonsPerGroup, 0);
  assert.equal(free.maxExamsPerGroup, 0);
  assert.equal(free.canAddHomework, false);

  const plus = getPlanLimits('plus');
  assert.equal(plus.monthlyPriceAzn, 10);
  assert.equal(plus.annualDiscountPct, 10);
  assert.equal(calculateTermPlanPrice('plus', 9), 81);
  assert.equal(calculateAnnualPlanPrice('plus'), 108);
  assert.equal(plus.maxGroups, 4);
  assert.equal(plus.maxStudents, 60);
  assert.equal(plus.maxExtraLessonsPerGroup, 1);
  assert.equal(plus.maxExamsPerGroup, 1);
  assert.equal(plus.canAddHomework, true);

  const pro = getPlanLimits('pro');
  assert.equal(pro.monthlyPriceAzn, 21);
  assert.equal(pro.annualDiscountPct, 15);
  assert.equal(pro.freeTrialMonths, 1);
  assert.equal(calculateTermPlanPrice('pro', 9), 160.65);
  assert.equal(calculateAnnualPlanPrice('pro'), 214.2);
  assert.equal(pro.maxGroups, 6);
  assert.equal(pro.maxStudents, 100);
  assert.equal(pro.maxExtraLessonsPerGroup, 2);
  assert.equal(pro.maxExamsPerGroup, 2);
  assert.equal(pro.canAddHomework, true);

  const ultra = getPlanLimits('ultra');
  assert.equal(ultra.monthlyPriceAzn, 29);
  assert.equal(ultra.annualDiscountPct, 20);
  assert.equal(ultra.firstMonthDiscountPct, 50);
  assert.equal(ultra.firstDiscountMonths, 3);
  assert.equal(calculateTermPlanPrice('ultra', 9), 208.8);
  assert.equal(calculateAnnualPlanPrice('ultra'), 278.4);
  assert.equal(ultra.maxGroups, null);
  assert.equal(ultra.maxStudents, null);
  assert.equal(ultra.maxExtraLessonsPerGroup, null);
  assert.equal(ultra.maxExamsPerGroup, null);
  assert.equal(ultra.canAddHomework, true);

  const db: AppDatabase = {
    users: [],
    groups: [sampleGroup, { ...sampleGroup, id: 'g2' }],
    joinRequests: [],
    students: sampleStudents,
    lessons: [],
    homeworks: [],
    submissions: [],
    notifications: [],
    extraSessions: [
      { id: 'e1', groupId: 'g1', type: 'exam', title: 'S1', date: '2026-12-10', time: '10:00', createdAt: '' },
    ],
  };

  assert.equal(canCreateGroupUnderPlan(db, 'free').allowed, false);
  assert.equal(canCreateGroupUnderPlan(db, 'plus').allowed, true);
  assert.equal(canAddStudentUnderPlan(db, 'free').allowed, true);
  assert.equal(canAddExtraSessionUnderPlan(db, 'g1', 'exam', 'free').allowed, false);
  assert.equal(canAddExtraSessionUnderPlan(db, 'g1', 'exam', 'plus').allowed, false);
  assert.equal(canAddExtraSessionUnderPlan(db, 'g1', 'exam', 'pro').allowed, true);
  assert.equal(canAddExtraSessionUnderPlan(db, 'g1', 'extra_lesson', 'plus').allowed, true);
  assert.equal(canAddExtraSessionUnderPlan(db, 'g1', 'exam', 'ultra').allowed, true);
});

