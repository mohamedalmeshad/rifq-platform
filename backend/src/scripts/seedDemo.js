import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { validateAyahRange } from '../common/utils/quranMetadata.js';
import { evaluateStudentIndependence } from '../common/utils/ageHelper.js';
import { calculateRpiItems } from '../modules/revisionPlans/rpiCalculator.js';
import {
  User,
  Branch,
  Student,
  Teacher,
  Parent,
  Group,
  Session,
  Attendance,
  QuranProgress,
  RevisionPlan,
  Assignment,
  AssignmentSubmission,
  OnlineClass,
  Evaluation,
  Notification,
  SystemAudit,
} from '../models/index.js';

const DEFAULT_ADMIN_EMAIL = (process.env.SEED_ADMIN_EMAIL || 'admin@rifq.edu').trim().toLowerCase();
const DEFAULT_ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Admin@123456';
const DEMO_PASSWORD = 'Demo@123456';
const DEMO_EMAIL_REGEX = /@demo\.rifq\.edu$/i;

const BRANCH_NAMES = {
  TANTA: 'فرع طنطا الرئيسي',
  MANSOURA: 'فرع المنصورة',
};

const daysFromNow = (offsetDays, hourUtc = 15) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  d.setUTCHours(hourUtc, 0, 0, 0);
  return d;
};

const dateOfBirthYearsAgo = (yearsAgo, monthIndex = 4, day = 15) => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear() - yearsAgo, monthIndex, day));
};

const resetDemoData = async () => {
  console.info('[Seed:Demo] --reset flag detected. Removing previously seeded demo records...');

  const [demoBranches, demoUsers] = await Promise.all([
    Branch.find({ name: { $in: Object.values(BRANCH_NAMES) } }).select('_id').lean(),
    User.find({ email: DEMO_EMAIL_REGEX }).select('_id').lean(),
  ]);

  const branchIds = demoBranches.map((b) => b._id);
  const userIds = demoUsers.map((u) => u._id);

  const [demoStudents, demoTeachers, demoParents, demoGroups] = await Promise.all([
    Student.find({
      $or: [{ userId: { $in: userIds } }, { branchId: { $in: branchIds } }],
    })
      .select('_id')
      .lean(),
    Teacher.find({
      $or: [{ userId: { $in: userIds } }, { branchId: { $in: branchIds } }],
    })
      .select('_id')
      .lean(),
    Parent.find({ userId: { $in: userIds } }).select('_id').lean(),
    Group.find({ branchId: { $in: branchIds } }).select('_id').lean(),
  ]);

  const studentIds = demoStudents.map((s) => s._id);
  const teacherIds = demoTeachers.map((t) => t._id);
  const parentIds = demoParents.map((p) => p._id);
  const groupIds = demoGroups.map((g) => g._id);

  const [demoSessions, demoAssignments] = await Promise.all([
    Session.find({ groupId: { $in: groupIds } }).select('_id').lean(),
    Assignment.find({
      $or: [
        { groupId: { $in: groupIds } },
        { studentId: { $in: studentIds } },
        { createdBy: { $in: teacherIds } },
      ],
    })
      .select('_id')
      .lean(),
  ]);

  const sessionIds = demoSessions.map((s) => s._id);
  const assignmentIds = demoAssignments.map((a) => a._id);

  await Promise.all([
    SystemAudit.deleteMany({
      $or: [{ performedBy: { $in: userIds } }, { action: /^DEMO_SEED:/ }],
    }),
    Notification.deleteMany({
      $or: [{ recipientUserId: { $in: userIds } }, { branchId: { $in: branchIds } }],
    }),
    Evaluation.deleteMany({
      $or: [{ studentId: { $in: studentIds } }, { groupId: { $in: groupIds } }],
    }),
    RevisionPlan.deleteMany({ studentId: { $in: studentIds } }),
    QuranProgress.deleteMany({ studentId: { $in: studentIds } }),
    AssignmentSubmission.deleteMany({
      $or: [{ assignmentId: { $in: assignmentIds } }, { studentId: { $in: studentIds } }],
    }),
    Attendance.deleteMany({
      $or: [{ sessionId: { $in: sessionIds } }, { studentId: { $in: studentIds } }],
    }),
  ]);

  await Promise.all([
    Assignment.deleteMany({ _id: { $in: assignmentIds } }),
    Session.deleteMany({ _id: { $in: sessionIds } }),
    OnlineClass.deleteMany({ groupId: { $in: groupIds } }),
    Group.deleteMany({ _id: { $in: groupIds } }),
  ]);

  await Promise.all([
    Student.deleteMany({ _id: { $in: studentIds } }),
    Teacher.deleteMany({ _id: { $in: teacherIds } }),
    Parent.deleteMany({ _id: { $in: parentIds } }),
  ]);

  await Promise.all([
    User.deleteMany({ email: DEMO_EMAIL_REGEX }),
    Branch.deleteMany({ _id: { $in: branchIds } }),
  ]);

  console.info('[Seed:Demo] Demo records cleared cleanly (admin account preserved).');
};

const ensureUser = async ({ email, passwordHash, role, branchId = null }) => {
  const normalizedEmail = email.trim().toLowerCase();
  let user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    user = await User.create({
      email: normalizedEmail,
      passwordHash,
      role,
      branchId,
      academyId: null,
      status: 'ACTIVE',
      failedLoginAttempts: 0,
      lockUntil: null,
    });
  } else if (branchId && String(user.branchId) !== String(branchId)) {
    user.branchId = branchId;
    await user.save();
  }
  return user;
};

const ensureBranch = async ({ name, address, phone }) => {
  let branch = await Branch.findOne({ name });
  if (!branch) {
    branch = await Branch.create({
      name,
      address,
      phone,
      status: 'ACTIVE',
    });
  }
  return branch;
};

const ensureTeacherProfile = async ({ userId, fullName, branchId }) => {
  let teacher = await Teacher.findOne({ userId });
  if (!teacher) {
    teacher = await Teacher.create({
      userId,
      fullName,
      branchId,
      assignedGroupIds: [],
    });
  }
  return teacher;
};

const ensureParentProfile = async ({ userId, fullName, phone }) => {
  let parent = await Parent.findOne({ userId });
  if (!parent) {
    parent = await Parent.create({
      userId,
      fullName,
      phone,
      studentIds: [],
    });
  }
  return parent;
};

const ensureStudentProfile = async ({
  userId,
  fullName,
  dateOfBirth,
  branchId,
  parentIds = [],
  guardianContact = undefined,
}) => {
  const { isIndependent } = evaluateStudentIndependence(dateOfBirth);
  let student = await Student.findOne({ userId });
  if (!student) {
    student = await Student.create({
      userId,
      fullName,
      dateOfBirth,
      isIndependent,
      branchId,
      primaryGroupId: null,
      secondaryGroupIds: [],
      parentIds,
      guardianContact,
      status: 'ACTIVE',
    });
  }
  return student;
};

const ensureGroup = async ({
  name,
  branchId,
  teacherId,
  trackType,
  subject,
  curriculumDescription,
  schedule,
  level,
}) => {
  let group = await Group.findOne({ branchId, name });
  if (!group) {
    group = await Group.create({
      name,
      branchId,
      teacherId,
      trackType,
      subject,
      curriculumDescription,
      schedule,
      level,
      status: 'ACTIVE',
      studentIds: [],
    });
  }
  await Teacher.updateOne({ _id: teacherId }, { $addToSet: { assignedGroupIds: group._id } });
  return group;
};

const ensureOnlineClass = async ({ groupId, title, meetingUrl, scheduledAt, createdBy }) => {
  let onlineClass = await OnlineClass.findOne({ groupId, title });
  if (!onlineClass) {
    onlineClass = await OnlineClass.create({
      groupId,
      title,
      meetingUrl,
      scheduledAt,
      createdBy,
    });
  }
  return onlineClass;
};

const ensureSession = async ({ groupId, teacherId, date, type, onlineClassId = null, notes }) => {
  let session = await Session.findOne({ groupId, notes });
  if (!session) {
    session = await Session.create({
      groupId,
      teacherId,
      date,
      type,
      onlineClassId,
      notes,
    });
  }
  return session;
};

const ensureAssignment = async ({
  groupId = null,
  studentId = null,
  title,
  instructions,
  assignmentType,
  targetSurah = null,
  maxScore = 10,
  dueDate,
  createdBy,
}) => {
  let assignment = await Assignment.findOne({ title, createdBy });
  if (!assignment) {
    assignment = await Assignment.create({
      groupId,
      studentId,
      title,
      instructions,
      assignmentType,
      targetSurah,
      maxScore,
      dueDate,
      createdBy,
    });
  }
  return assignment;
};

const ensureSubmission = async ({
  assignmentId,
  studentId,
  submissionContent,
  submissionDate,
  isLate,
  score = null,
  feedback = '',
}) => {
  let submission = await AssignmentSubmission.findOne({ assignmentId, studentId });
  if (!submission) {
    submission = await AssignmentSubmission.create({
      assignmentId,
      studentId,
      submissionContent,
      submissionDate,
      isLate,
      score,
      feedback,
      integrityFlag: 'NONE',
    });
  }
  return submission;
};

const ensureQuranProgress = async ({
  studentId,
  teacherId,
  sessionId = null,
  surah,
  startAyah,
  endAyah,
  type,
  score,
  tajweedScore,
  mistakeCount,
  notes,
  recordedAt,
}) => {
  const validated = validateAyahRange(surah, startAyah, endAyah);
  let record = await QuranProgress.findOne({
    studentId,
    surah: validated.surah,
    startAyah: validated.startAyah,
    endAyah: validated.endAyah,
    type,
    notes,
  });

  if (!record) {
    record = await QuranProgress.create({
      studentId,
      teacherId,
      sessionId,
      surah: validated.surah,
      startAyah: validated.startAyah,
      endAyah: validated.endAyah,
      type,
      score,
      tajweedScore,
      mistakeCount,
      notes,
      source: 'TEACHER',
      verificationStatus: 'VERIFIED',
      monitoredBy: teacherId,
      createdAt: recordedAt,
      updatedAt: recordedAt,
    });
  }

  return record;
};

const ensureEvaluation = async ({
  studentId,
  teacherId,
  groupId,
  type,
  attendancePercentage,
  overallScore,
  comments,
}) => {
  let evaluation = await Evaluation.findOne({ studentId, groupId, type, comments });
  if (!evaluation) {
    evaluation = await Evaluation.create({
      studentId,
      teacherId,
      groupId,
      type,
      attendancePercentage,
      overallScore,
      comments,
    });
  }
  return evaluation;
};

const ensureNotification = async ({
  recipientUserId,
  branchId,
  title,
  message,
  deliveryChannels = ['IN_APP', 'PUSH'],
}) => {
  let notification = await Notification.findOne({ recipientUserId, title, message });
  if (!notification) {
    notification = await Notification.create({
      recipientUserId,
      branchId,
      title,
      message,
      deliveryChannels,
      isRead: false,
    });
  }
  return notification;
};

const ensureAudit = async ({ action, performedBy, ipAddress = '127.0.0.1' }) => {
  let audit = await SystemAudit.findOne({ action, performedBy });
  if (!audit) {
    audit = await SystemAudit.create({
      action,
      performedBy,
      ipAddress,
      timestamp: new Date(),
    });
  }
  return audit;
};

export const seedDemo = async ({ reset = false } = {}) => {
  await connectDB();

  try {
    if (reset) {
      await resetDemoData();
    }

    const [adminPasswordHash, demoPasswordHash] = await Promise.all([
      bcrypt.hash(DEFAULT_ADMIN_PASSWORD, env.BCRYPT_SALT_ROUNDS),
      bcrypt.hash(DEMO_PASSWORD, env.BCRYPT_SALT_ROUNDS),
    ]);

    // 1. Ensure Admin exists
    let adminUser = await User.findOne({
      $or: [{ email: DEFAULT_ADMIN_EMAIL }, { role: 'ADMIN' }],
    });
    if (!adminUser) {
      adminUser = await User.create({
        email: DEFAULT_ADMIN_EMAIL,
        passwordHash: adminPasswordHash,
        role: 'ADMIN',
        branchId: null,
        academyId: null,
        status: 'ACTIVE',
      });
      console.info(`[Seed:Demo] Created missing admin account: ${adminUser.email}`);
    }

    // 2. Two Branches (Branch Isolation 403 Demo)
    const branch1 = await ensureBranch({
      name: BRANCH_NAMES.TANTA,
      address: 'شارع البحر، طنطا، محافظة الغربية',
      phone: '+20403312345',
    });
    const branch2 = await ensureBranch({
      name: BRANCH_NAMES.MANSOURA,
      address: 'شارع الجمهورية، المنصورة، محافظة الدقهلية',
      phone: '+20502267890',
    });

    // 3. Staff Users & Profiles
    const manager1User = await ensureUser({
      email: 'manager.tanta@demo.rifq.edu',
      passwordHash: demoPasswordHash,
      role: 'MANAGER',
      branchId: branch1._id,
    });
    const manager2User = await ensureUser({
      email: 'manager.mansoura@demo.rifq.edu',
      passwordHash: demoPasswordHash,
      role: 'MANAGER',
      branchId: branch2._id,
    });

    // Link managers onto branches
    if (String(branch1.managerUserId) !== String(manager1User._id)) {
      branch1.managerUserId = manager1User._id;
      await branch1.save();
    }
    if (String(branch2.managerUserId) !== String(manager2User._id)) {
      branch2.managerUserId = manager2User._id;
      await branch2.save();
    }

    const teacher1User = await ensureUser({
      email: 'teacher.tanta@demo.rifq.edu',
      passwordHash: demoPasswordHash,
      role: 'TEACHER',
      branchId: branch1._id,
    });
    const teacher2User = await ensureUser({
      email: 'teacher.mansoura@demo.rifq.edu',
      passwordHash: demoPasswordHash,
      role: 'TEACHER',
      branchId: branch2._id,
    });

    const teacher1 = await ensureTeacherProfile({
      userId: teacher1User._id,
      fullName: 'الشيخ إبراهيم المنشاوي',
      branchId: branch1._id,
    });
    const teacher2 = await ensureTeacherProfile({
      userId: teacher2User._id,
      fullName: 'الشيخ عبد الله فتحي',
      branchId: branch2._id,
    });

    // 4. Parents & Age-Aware Students (< 18 vs >= 18 & Parent Isolation 403)
    const parent1User = await ensureUser({
      email: 'parent.omar@demo.rifq.edu',
      passwordHash: demoPasswordHash,
      role: 'PARENT',
      branchId: branch1._id,
    });
    const parent2User = await ensureUser({
      email: 'parent.other@demo.rifq.edu',
      passwordHash: demoPasswordHash,
      role: 'PARENT',
      branchId: branch1._id,
    });

    const parent1 = await ensureParentProfile({
      userId: parent1User._id,
      fullName: 'م. طارق يوسف',
      phone: '+201001112233',
    });
    const parent2 = await ensureParentProfile({
      userId: parent2User._id,
      fullName: 'د. سامي حسن',
      phone: '+201004445566',
    });

    const student1User = await ensureUser({
      email: 'student.minor@demo.rifq.edu',
      passwordHash: demoPasswordHash,
      role: 'STUDENT',
      branchId: branch1._id,
    });
    const student2User = await ensureUser({
      email: 'student.adult@demo.rifq.edu',
      passwordHash: demoPasswordHash,
      role: 'STUDENT',
      branchId: branch1._id,
    });
    const student3User = await ensureUser({
      email: 'student.mansoura@demo.rifq.edu',
      passwordHash: demoPasswordHash,
      role: 'STUDENT',
      branchId: branch2._id,
    });

    const student1 = await ensureStudentProfile({
      userId: student1User._id,
      fullName: 'عمر طارق يوسف',
      dateOfBirth: dateOfBirthYearsAgo(13, 2, 14),
      branchId: branch1._id,
      parentIds: [parent1._id],
      guardianContact: {
        name: 'م. طارق يوسف',
        phone: '+201001112233',
        relation: 'FATHER',
      },
    });
    const student2 = await ensureStudentProfile({
      userId: student2User._id,
      fullName: 'يوسف محمد علي',
      dateOfBirth: dateOfBirthYearsAgo(21, 5, 20),
      branchId: branch1._id,
      parentIds: [],
    });
    const student3 = await ensureStudentProfile({
      userId: student3User._id,
      fullName: 'بلال كريم أحمد',
      dateOfBirth: dateOfBirthYearsAgo(20, 7, 10),
      branchId: branch2._id,
      parentIds: [],
    });

    // Bidirectional Parent 1 <-> Student 1 sync
    await Promise.all([
      Parent.updateOne({ _id: parent1._id }, { $addToSet: { studentIds: student1._id } }),
      Student.updateOne({ _id: student1._id }, { $addToSet: { parentIds: parent1._id } }),
    ]);

    // 5. Multi-Track Groups (Branch 1, non-conflicting schedules for Teacher 1)
    const group1 = await ensureGroup({
      name: 'حلقة الفجر لحفظ القرآن',
      branchId: branch1._id,
      teacherId: teacher1._id,
      trackType: 'QURAN_MEMORIZATION',
      subject: 'حفظ ومراجعة القرآن الكريم (جزء تبارك وعم)',
      curriculumDescription: 'حلقة يومية للحفظ المتقن مع مراجعة ذكية مستمرة وفق مؤشر الأولوية RPI.',
      schedule: [
        { day: 'Saturday', time: '06:00' },
        { day: 'Monday', time: '06:00' },
        { day: 'Wednesday', time: '06:00' },
      ],
      level: 'متوسط',
    });

    const group2 = await ensureGroup({
      name: 'حلقة إتقان أحكام التجويد',
      branchId: branch1._id,
      teacherId: teacher1._id,
      trackType: 'TAJWEED_ONLY',
      subject: 'أحكام النون الساكنة والتنوين والمدود ومخارج الحروف',
      curriculumDescription: 'مسار تطبيقي لإتقان أحكام التجويد وتصحيح التلاوة العملية.',
      schedule: [
        { day: 'Sunday', time: '17:00' },
        { day: 'Tuesday', time: '17:00' },
      ],
      level: 'تأسيسي متقدم',
    });

    // Enroll Student 1 & Student 2 into Group 1 (primary), Student 1 into Group 2 (secondary)
    await Promise.all([
      Group.updateOne(
        { _id: group1._id },
        { $addToSet: { studentIds: { $each: [student1._id, student2._id] } } }
      ),
      Group.updateOne({ _id: group2._id }, { $addToSet: { studentIds: student1._id } }),
      Student.updateOne(
        { _id: student1._id },
        { $set: { primaryGroupId: group1._id }, $addToSet: { secondaryGroupIds: group2._id } }
      ),
      Student.updateOne({ _id: student2._id }, { $set: { primaryGroupId: group1._id } }),
    ]);

    // 6. Sessions, Online Classes & Attendance (Branch 1, Group 1)
    const pastOnlineClass = await ensureOnlineClass({
      groupId: group1._id,
      title: 'جلسة أونلاين: تصحيح تلاوة سورة الملك',
      meetingUrl: 'https://meet.google.com/rifq-tanta-mulk',
      scheduledAt: daysFromNow(-3, 18),
      createdBy: teacher1User._id,
    });

    const upcomingOnlineClass = await ensureOnlineClass({
      groupId: group1._id,
      title: 'جلسة أونلاين قادمة: مراجعة سورة النبأ وأحكام الإخفاء',
      meetingUrl: 'https://zoom.us/j/98451203647',
      scheduledAt: daysFromNow(2, 18),
      createdBy: teacher1User._id,
    });

    const session1 = await ensureSession({
      groupId: group1._id,
      teacherId: teacher1._id,
      date: daysFromNow(-18, 6),
      type: 'MEMORIZATION',
      notes: 'جلسة حفظ سورة الملك (الآيات ١ - ١٥)',
    });
    const session2 = await ensureSession({
      groupId: group1._id,
      teacherId: teacher1._id,
      date: daysFromNow(-10, 6),
      type: 'MEMORIZATION',
      notes: 'جلسة حفظ سورة النبأ (الآيات ١ - ٤٠)',
    });
    const session3 = await ensureSession({
      groupId: group1._id,
      teacherId: teacher1._id,
      date: daysFromNow(-5, 6),
      type: 'REVISION',
      notes: 'جلسة مراجعة الفاتحة وقصار السور',
    });
    const session4 = await ensureSession({
      groupId: group1._id,
      teacherId: teacher1._id,
      date: daysFromNow(-3, 18),
      type: 'ONLINE',
      onlineClassId: pastOnlineClass._id,
      notes: 'جلسة أونلاين تفاعلية - تصحيح التلاوة',
    });

    // Attendance across 4 past sessions:
    // Student 1: 3 PRESENT + 1 EXCUSED = 100%
    // Student 2: 2 PRESENT + 1 EXCUSED + 1 ABSENT = 75%
    const attendanceData = [
      { sessionId: session1._id, studentId: student1._id, status: 'PRESENT', notes: 'حضور مبكر ومنتظم' },
      { sessionId: session2._id, studentId: student1._id, status: 'PRESENT', notes: 'مشاركة متميزة' },
      { sessionId: session3._id, studentId: student1._id, status: 'EXCUSED', notes: 'عذر مرضي بإبلاغ ولي الأمر' },
      { sessionId: session4._id, studentId: student1._id, status: 'PRESENT', notes: 'حضور كامل عبر الجلسة المرئية' },
      { sessionId: session1._id, studentId: student2._id, status: 'PRESENT', notes: '' },
      { sessionId: session2._id, studentId: student2._id, status: 'EXCUSED', notes: 'عذر جامعي مقبول' },
      { sessionId: session3._id, studentId: student2._id, status: 'ABSENT', notes: 'غياب بدون عذر مسبق' },
      { sessionId: session4._id, studentId: student2._id, status: 'PRESENT', notes: 'تلاوة جيدة' },
    ];

    await Attendance.bulkWrite(
      attendanceData.map((rec) => ({
        updateOne: {
          filter: { sessionId: rec.sessionId, studentId: rec.studentId },
          update: { $set: { status: rec.status, notes: rec.notes } },
          upsert: true,
        },
      }))
    );

    // 7. Dual-Targeted Assignments & Submissions
    const assignment1 = await ensureAssignment({
      groupId: group1._id,
      studentId: null,
      title: 'تسميع ومراجعة سورة الملك',
      instructions: 'تسميع سورة الملك كاملة من الآية ١ إلى ٣٠ مع مراعاة أحكام الغنة والمدود.',
      assignmentType: 'RECITING',
      targetSurah: 67,
      maxScore: 10,
      dueDate: daysFromNow(-2, 21),
      createdBy: teacher1._id,
    });

    const assignment2 = await ensureAssignment({
      groupId: group2._id,
      studentId: student1._id,
      title: 'تدريب مخارج الحروف - سورة النبأ',
      instructions: 'تسجيل تلاوة أول ٢٠ آية من سورة النبأ مع التركيز على مخرج القاف والضاد.',
      assignmentType: 'RECITING',
      targetSurah: 78,
      maxScore: 10,
      dueDate: daysFromNow(5, 21),
      createdBy: teacher1._id,
    });

    // Student 1 submitted on time & graded; Student 2 submitted late & ungraded for live demo
    await ensureSubmission({
      assignmentId: assignment1._id,
      studentId: student1._id,
      submissionContent: 'https://storage.rifq.app/demo/recitations/omar_al_mulk.m4a',
      submissionDate: daysFromNow(-3, 19),
      isLate: false,
      score: 9,
      feedback: 'أداء متميز وثبات واضح في الحفظ، بارك الله فيك يا عمر.',
    });

    const student2Submission = await ensureSubmission({
      assignmentId: assignment1._id,
      studentId: student2._id,
      submissionContent: 'https://storage.rifq.app/demo/recitations/youssef_al_mulk_late.m4a',
      submissionDate: daysFromNow(-1, 10),
      isLate: true,
      score: null,
      feedback: '',
    });

    // 8. Quran Progress (Designed to Showcase RPI Priority Ordering)
    const student1Records = [
      await ensureQuranProgress({
        studentId: student1._id,
        teacherId: teacher1._id,
        sessionId: session1._id,
        surah: 67,
        startAyah: 1,
        endAyah: 30,
        type: 'NEW_MEMORIZATION',
        score: 5,
        tajweedScore: 6,
        mistakeCount: 6,
        notes: 'تحتاج مراجعة مكثفة على أواخر السورة وأحكام الإدغام.',
        recordedAt: daysFromNow(-18, 7),
      }),
      await ensureQuranProgress({
        studentId: student1._id,
        teacherId: teacher1._id,
        sessionId: session2._id,
        surah: 78,
        startAyah: 1,
        endAyah: 40,
        type: 'NEW_MEMORIZATION',
        score: 7,
        tajweedScore: 7,
        mistakeCount: 3,
        notes: 'تردد بسيط في وسط السورة، والتجويد جيد عموماً.',
        recordedAt: daysFromNow(-10, 7),
      }),
      await ensureQuranProgress({
        studentId: student1._id,
        teacherId: teacher1._id,
        sessionId: session3._id,
        surah: 1,
        startAyah: 1,
        endAyah: 7,
        type: 'REVISION',
        score: 9,
        tajweedScore: 8,
        mistakeCount: 1,
        notes: 'تلاوة متقنة مع تنبيه يسير على مد اللازم الكلمي المثقل.',
        recordedAt: daysFromNow(-5, 7),
      }),
      await ensureQuranProgress({
        studentId: student1._id,
        teacherId: teacher1._id,
        sessionId: session4._id,
        surah: 112,
        startAyah: 1,
        endAyah: 4,
        type: 'REVISION',
        score: 10,
        tajweedScore: 9,
        mistakeCount: 0,
        notes: 'إتقان ممتاز للقلقلة والمخارج دون أخطاء.',
        recordedAt: daysFromNow(-2, 18),
      }),
    ];

    const student2Records = [
      await ensureQuranProgress({
        studentId: student2._id,
        teacherId: teacher1._id,
        sessionId: session1._id,
        surah: 67,
        startAyah: 1,
        endAyah: 15,
        type: 'NEW_MEMORIZATION',
        score: 7,
        tajweedScore: 7.5,
        mistakeCount: 3,
        notes: 'حفظ جيد ويحتاج لتثبيت الربط بين الآيات.',
        recordedAt: daysFromNow(-14, 7),
      }),
      await ensureQuranProgress({
        studentId: student2._id,
        teacherId: teacher1._id,
        sessionId: session4._id,
        surah: 103,
        startAyah: 1,
        endAyah: 3,
        type: 'REVISION',
        score: 9.5,
        tajweedScore: 9,
        mistakeCount: 0,
        notes: 'مراجعة سريعة ومتقنة.',
        recordedAt: daysFromNow(-3, 18),
      }),
    ];

    // 9. Smart Revision Plans computed via actual rpiCalculator.js
    let activePlan = await RevisionPlan.findOne({ studentId: student1._id, status: 'ACTIVE' });
    if (!activePlan) {
      const rpiItems = calculateRpiItems(student1Records, { maxItems: 5 });
      const persistedItems = rpiItems.map((item) => ({
        surah: item.surah,
        startAyah: item.startAyah,
        endAyah: item.endAyah,
        priorityIndex: item.priorityIndex,
        // Mark the lowest-priority stable item (Al-Ikhlas) completed so progress (1/4) is visible
        isCompleted: item.surah === 112,
      }));

      activePlan = await RevisionPlan.create({
        studentId: student1._id,
        status: 'ACTIVE',
        items: persistedItems,
        approvedBy: teacher1._id,
        approvedAt: daysFromNow(-1, 12),
      });
    }

    let draftPlan = await RevisionPlan.findOne({ studentId: student2._id, status: 'DRAFT' });
    if (!draftPlan) {
      const rpiItemsStudent2 = calculateRpiItems(student2Records, { maxItems: 5 });
      draftPlan = await RevisionPlan.create({
        studentId: student2._id,
        status: 'DRAFT',
        items: rpiItemsStudent2.map((item) => ({
          surah: item.surah,
          startAyah: item.startAyah,
          endAyah: item.endAyah,
          priorityIndex: item.priorityIndex,
          isCompleted: false,
        })),
        approvedBy: null,
        approvedAt: null,
      });
    }

    // 10. Evaluations (linked to exact Attendance Percentages: 100% and 75%)
    await ensureEvaluation({
      studentId: student1._id,
      teacherId: teacher1._id,
      groupId: group1._id,
      type: 'REGULAR',
      attendancePercentage: 100,
      overallScore: 8.5,
      comments: 'التزام ممتاز بالحضور، ويُنصح بالتركيز على خطة المراجعة الذكية لسورة الملك.',
    });

    await ensureEvaluation({
      studentId: student2._id,
      teacherId: teacher1._id,
      groupId: group1._id,
      type: 'REGULAR',
      attendancePercentage: 75,
      overallScore: 7.5,
      comments: 'مستوى جيد في التلاوة، مع أهمية الالتزام بحضور جميع جلسات المراجعة.',
    });

    // 11. Age-Aware Notifications (Minor -> Parent 1 + Student 1; Adult -> Student 2 only)
    await Promise.all([
      ensureNotification({
        recipientUserId: parent1User._id,
        branchId: branch1._id,
        title: 'تفعيل خطة المراجعة الذكية للطالب عمر طارق يوسف',
        message: 'تم اعتماد وتفعيل خطة مراجعة ذكية جديدة لنجلكم (عمر) تتضمن ٤ سور مرتبة حسب الأولوية.',
        deliveryChannels: ['IN_APP', 'PUSH'],
      }),
      ensureNotification({
        recipientUserId: student1User._id,
        branchId: branch1._id,
        title: 'خطة مراجعتك الذكية جاهزة الآن',
        message: 'بارك الله فيك يا عمر، ابدأ بمراجعة سورة الملك اليوم ضمن خطتك النشطة.',
        deliveryChannels: ['IN_APP', 'PUSH'],
      }),
      ensureNotification({
        recipientUserId: parent1User._id,
        branchId: branch1._id,
        title: 'صدور التقييم الدوري للطالب عمر طارق يوسف',
        message: 'حصل نجلكم على درجة 8.5/10 في التقييم الدوري بنسبة حضور 100%.',
        deliveryChannels: ['IN_APP', 'PUSH'],
      }),
      ensureNotification({
        recipientUserId: student2User._id,
        branchId: branch1._id,
        title: 'صدور التقييم الدوري الخاص بك',
        message: 'تم تسجيل تقييمك الدوري في حلقة الفجر بدرجة 7.5/10 ونسبة حضور 75%.',
        deliveryChannels: ['IN_APP', 'PUSH'],
      }),
    ]);

    // 12. Sample SystemAudit logs
    await Promise.all([
      ensureAudit({
        action: `DEMO_SEED:BRANCH_CREATED:${branch1._id}`,
        performedBy: adminUser._id,
      }),
      ensureAudit({
        action: `DEMO_SEED:BRANCH_CREATED:${branch2._id}`,
        performedBy: adminUser._id,
      }),
      ensureAudit({
        action: `DEMO_SEED:TEACHER_ASSIGNED:${teacher1._id}`,
        performedBy: manager1User._id,
      }),
      ensureAudit({
        action: `DEMO_SEED:REVISION_PLAN_ACTIVATED:${activePlan._id}`,
        performedBy: teacher1User._id,
      }),
    ]);

    // 13. Clean Demo Cheat-Sheet Console Output
    const border = '='.repeat(86);
    console.log(`\n${border}`);
    console.log('  RIFQ PLATFORM (v1.6) — LIVE SUPERVISOR DEMO CHEAT-SHEET');
    console.log(`${border}\n`);

    console.log('  [1] DEMO LOGIN CREDENTIALS (POST /api/v1/auth/login)');
    console.log('  ------------------------------------------------------------------------------------');
    const credentials = [
      ['ADMIN', adminUser.email, DEFAULT_ADMIN_PASSWORD, 'Global Governance'],
      ['MANAGER (B1)', manager1User.email, DEMO_PASSWORD, 'فرع طنطا الرئيسي — أ. محمود عبد الرحمن'],
      ['MANAGER (B2)', manager2User.email, DEMO_PASSWORD, 'فرع المنصورة — أ. خالد السيد'],
      ['TEACHER (B1)', teacher1User.email, DEMO_PASSWORD, 'فرع طنطا — الشيخ إبراهيم المنشاوي'],
      ['TEACHER (B2)', teacher2User.email, DEMO_PASSWORD, 'فرع المنصورة — الشيخ عبد الله فتحي'],
      ['PARENT 1 (B1)', parent1User.email, DEMO_PASSWORD, 'م. طارق يوسف (Linked to Student 1)'],
      ['PARENT 2 (B1)', parent2User.email, DEMO_PASSWORD, 'د. سامي حسن (Unlinked -> 403 Demo)'],
      ['STUDENT 1 (<18)', student1User.email, DEMO_PASSWORD, 'عمر طارق يوسف (Minor, 100% Att, Active RPI)'],
      ['STUDENT 2 (18+)', student2User.email, DEMO_PASSWORD, 'يوسف محمد علي (Adult, 75% Att, Late Sub)'],
      ['STUDENT 3 (B2)', student3User.email, DEMO_PASSWORD, 'بلال كريم أحمد (Branch 2 -> 403 Isolation)'],
    ];
    for (const [role, email, pass, note] of credentials) {
      console.log(`  ${role.padEnd(16)} | ${email.padEnd(32)} | ${pass.padEnd(12)} | ${note}`);
    }

    console.log('\n  [2] KEY MONGODB OBJECT IDS (COPY-PASTE INTO SWAGGER UI)');
    console.log('  ------------------------------------------------------------------------------------');
    const ids = {
      branch1Id: String(branch1._id),
      branch2Id: String(branch2._id),
      teacher1Id: String(teacher1._id),
      teacher2Id: String(teacher2._id),
      group1Id: String(group1._id),
      group2Id: String(group2._id),
      studentMinorId: String(student1._id),
      studentAdultId: String(student2._id),
      studentBranch2Id: String(student3._id),
      parent1Id: String(parent1._id),
      parent2Id: String(parent2._id),
      session1Id: String(session1._id),
      upcomingOnlineClassId: String(upcomingOnlineClass._id),
      assignment1Id: String(assignment1._id),
      assignment2Id: String(assignment2._id),
      student2LateSubmissionId: String(student2Submission._id),
      activePlanId: String(activePlan._id),
      draftPlanId: String(draftPlan._id),
    };
    for (const [label, value] of Object.entries(ids)) {
      console.log(`  ${label.padEnd(26)} : ${value}`);
    }

    console.log('\n  [3] ACTIVE RPI PLAN PRIORITY ORDER (Student 1 — عمر طارق يوسف)');
    console.log('  ------------------------------------------------------------------------------------');
    for (const item of activePlan.items) {
      console.log(
        `  Surah ${String(item.surah).padStart(3)} (${item.startAyah}-${item.endAyah}) | RPI: ${String(item.priorityIndex).padEnd(6)} | completed: ${item.isCompleted}`
      );
    }
    console.log(`${border}\n`);

    return ids;
  } finally {
    await disconnectDB();
  }
};

const isDirectExecution =
  process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));

if (isDirectExecution) {
  const shouldReset = process.argv.includes('--reset');
  seedDemo({ reset: shouldReset })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed:Demo] Failed to seed demo dataset:', err);
      process.exit(1);
    });
}
