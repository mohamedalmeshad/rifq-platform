import { QuranProgress } from './quranProgress.model.js';
import { Student } from '../students/student.model.js';
import { Teacher } from '../teachers/teacher.model.js';
import { Group } from '../groups/group.model.js';
import { Session } from '../sessions/session.model.js';
import { Parent } from '../parents/parent.model.js';
import { systemAuditService } from '../systemAudits/systemAudit.service.js';
import { getSurahMetadata, validateAyahRange } from '../../common/utils/quranMetadata.js';
import { parsePagination, buildPaginationMeta } from '../../common/utils/pagination.js';
import { ForbiddenError, NotFoundError } from '../../common/errors/index.js';

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const roundTwo = (value) => (Number.isFinite(value) ? Number(value.toFixed(2)) : 0);

export const createQuranProgressService = ({
  QuranProgressModel = QuranProgress,
  StudentModel = Student,
  TeacherModel = Teacher,
  GroupModel = Group,
  SessionModel = Session,
  ParentModel = Parent,
  auditService = systemAuditService,
} = {}) => {
  const getTeacherContextAndAssertStudentAccess = async (student, actor) => {
    const teacher = await TeacherModel.findOne({ userId: actor.userId })
      .select('_id branchId assignedGroupIds')
      .lean();

    if (!teacher) {
      throw new NotFoundError('Teacher profile not found', 'RESOURCE_NOT_FOUND');
    }

    if (String(teacher.branchId) !== String(student.branchId)) {
      throw new ForbiddenError(
        'Cross-branch student progress access is strictly prohibited',
        'SCOPE_BRANCH_ISOLATION'
      );
    }

    const assignedGroups = await GroupModel.find({
      branchId: teacher.branchId,
      $or: [
        { teacherId: teacher._id },
        ...(teacher.assignedGroupIds?.length > 0
          ? [{ _id: { $in: teacher.assignedGroupIds } }]
          : []),
      ],
    })
      .select('_id studentIds')
      .lean();

    const assignedGroupIds = new Set(assignedGroups.map((g) => String(g._id)));
    const studentGroupIds = [
      student.primaryGroupId,
      ...(student.secondaryGroupIds || []),
    ]
      .filter(Boolean)
      .map((id) => String(id));

    const belongsToTeacher =
      studentGroupIds.some((gid) => assignedGroupIds.has(gid)) ||
      assignedGroups.some((g) =>
        (g.studentIds || []).some((sid) => String(sid) === String(student._id))
      );

    if (!belongsToTeacher) {
      throw new ForbiddenError(
        'Teacher can only access Quran progress for students in assigned groups',
        'SCOPE_BRANCH_ISOLATION'
      );
    }

    return { teacher, assignedGroupIds };
  };

  const assertStudentReadAccess = async (student, actor) => {
    if (actor.role === 'ADMIN') {
      return;
    }

    if (actor.role === 'MANAGER') {
      if (String(student.branchId) !== String(actor.branchId)) {
        throw new ForbiddenError(
          'Cross-branch student progress access is strictly prohibited',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
      return;
    }

    if (actor.role === 'TEACHER') {
      await getTeacherContextAndAssertStudentAccess(student, actor);
      return;
    }

    if (actor.role === 'STUDENT') {
      if (String(student.userId) !== String(actor.userId)) {
        throw new ForbiddenError(
          'Students can only view their own Quran progress',
          'RBAC_FORBIDDEN'
        );
      }
      return;
    }

    if (actor.role === 'PARENT') {
      const parent = await ParentModel.findOne({ userId: actor.userId })
        .select('_id studentIds')
        .lean();
      const isLinked =
        parent &&
        ((parent.studentIds || []).some((sid) => String(sid) === String(student._id)) ||
          (student.parentIds || []).some((pid) => String(pid) === String(parent._id)));

      if (!isLinked) {
        throw new ForbiddenError(
          'Parents can only view Quran progress for linked children',
          'RBAC_FORBIDDEN'
        );
      }
      return;
    }

    throw new ForbiddenError('Unauthorized role for Quran progress', 'RBAC_FORBIDDEN');
  };

  const logQuranProgress = async ({ payload, actor, ipAddress }) => {
    const validatedRange = validateAyahRange(payload.surah, payload.startAyah, payload.endAyah);

    const student = await StudentModel.findById(payload.studentId).lean();
    if (!student) {
      throw new NotFoundError('Student profile not found', 'RESOURCE_NOT_FOUND');
    }

    const { teacher, assignedGroupIds } = await getTeacherContextAndAssertStudentAccess(
      student,
      actor
    );

    if (payload.sessionId) {
      const session = await SessionModel.findById(payload.sessionId).lean();
      if (!session) {
        throw new NotFoundError('Referenced session was not found', 'RESOURCE_NOT_FOUND');
      }
      if (!assignedGroupIds.has(String(session.groupId))) {
        throw new ForbiddenError(
          'Referenced session does not belong to your assigned groups',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
    }

    const record = await QuranProgressModel.create({
      studentId: student._id,
      teacherId: teacher._id,
      sessionId: payload.sessionId ?? null,
      surah: validatedRange.surah,
      startAyah: validatedRange.startAyah,
      endAyah: validatedRange.endAyah,
      type: payload.type,
      score: payload.score,
      tajweedScore: payload.tajweedScore,
      mistakeCount: payload.mistakeCount ?? 0,
      notes: payload.notes ?? '',
      source: 'TEACHER',
      verificationStatus: 'VERIFIED',
      monitoredBy: teacher._id,
    });

    await auditService.logAudit({
      action: `QURAN_PROGRESS_LOGGED:${record._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    const plainRecord = typeof record.toObject === 'function' ? record.toObject() : record;
    return {
      ...plainRecord,
      surahName: validatedRange.surahName,
      arabicName: validatedRange.arabicName,
    };
  };

  const listStudentQuranProgress = async ({ studentId, actor, query = {} }) => {
    const student = await StudentModel.findById(studentId).lean();
    if (!student) {
      throw new NotFoundError('Student profile not found', 'RESOURCE_NOT_FOUND');
    }

    await assertStudentReadAccess(student, actor);

    const { page, limit, skip, sort } = parsePagination(query);
    const filter = { studentId: student._id };

    if (query.surah !== undefined) filter.surah = Number(query.surah);
    if (query.type) filter.type = query.type;
    if (query.fromDate || query.toDate) {
      filter.createdAt = {};
      if (query.fromDate) filter.createdAt.$gte = new Date(query.fromDate);
      if (query.toDate) filter.createdAt.$lte = new Date(query.toDate);
    }

    const [rawItems, totalItems] = await Promise.all([
      QuranProgressModel.find(filter)
        .populate('teacherId', 'fullName')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      QuranProgressModel.countDocuments(filter),
    ]);

    const items = rawItems.map((item) => {
      const meta = getSurahMetadata(item.surah);
      return {
        ...item,
        surahName: meta?.englishName ?? null,
        arabicName: meta?.arabicName ?? null,
      };
    });

    return {
      items,
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    };
  };

  const getWeaknessAnalytics = async ({ studentId, actor, referenceDate = new Date() }) => {
    const student = await StudentModel.findById(studentId).lean();
    if (!student) {
      throw new NotFoundError('Student profile not found', 'RESOURCE_NOT_FOUND');
    }

    await assertStudentReadAccess(student, actor);

    const records = await QuranProgressModel.find({
      studentId: student._id,
      verificationStatus: 'VERIFIED',
    })
      .select('surah startAyah endAyah score tajweedScore mistakeCount createdAt updatedAt')
      .lean();

    if (!records || records.length === 0) {
      return {
        studentId: student._id,
        fullName: student.fullName,
        totalSurahsTracked: 0,
        surahs: [],
      };
    }

    const refMs = referenceDate.getTime();
    const bySurah = new Map();

    for (const rec of records) {
      const key = Number(rec.surah);
      if (!bySurah.has(key)) {
        bySurah.set(key, {
          surah: key,
          count: 0,
          scoreSum: 0,
          tajweedSum: 0,
          tajweedCount: 0,
          totalMistakes: 0,
          lastReviewedMs: 0,
        });
      }

      const agg = bySurah.get(key);
      agg.count += 1;
      agg.scoreSum += Number(rec.score) || 0;
      if (rec.tajweedScore != null && Number.isFinite(Number(rec.tajweedScore))) {
        agg.tajweedSum += Number(rec.tajweedScore);
        agg.tajweedCount += 1;
      }
      agg.totalMistakes += Math.max(0, Number(rec.mistakeCount) || 0);

      const recTime = new Date(rec.createdAt || rec.updatedAt || refMs).getTime();
      if (Number.isFinite(recTime) && recTime > agg.lastReviewedMs) {
        agg.lastReviewedMs = recTime;
      }
    }

    const surahs = [...bySurah.values()]
      .map((agg) => {
        const meta = getSurahMetadata(agg.surah);
        const avgScore = agg.scoreSum / agg.count;
        const avgTajweedScore =
          agg.tajweedCount > 0 ? agg.tajweedSum / agg.tajweedCount : avgScore;
        const daysSinceLastReview =
          agg.lastReviewedMs > 0 ? Math.max(0, (refMs - agg.lastReviewedMs) / MS_PER_DAY) : 0;
        const avgMistakes = agg.totalMistakes / agg.count;
        const weaknessScore =
          daysSinceLastReview * 1.5 +
          Math.max(0, 10 - avgScore) * 2.5 +
          Math.max(0, 10 - avgTajweedScore) * 1.5 +
          Math.min(avgMistakes, 20) * 2.0;

        return {
          surah: agg.surah,
          surahName: meta?.englishName ?? null,
          arabicName: meta?.arabicName ?? null,
          recordsCount: agg.count,
          averageScore: roundTwo(avgScore),
          averageTajweedScore: roundTwo(avgTajweedScore),
          totalMistakes: agg.totalMistakes,
          daysSinceLastReview: roundTwo(daysSinceLastReview),
          lastReviewedAt: agg.lastReviewedMs > 0 ? new Date(agg.lastReviewedMs).toISOString() : null,
          weaknessScore: roundTwo(weaknessScore),
        };
      })
      .sort((a, b) => b.weaknessScore - a.weaknessScore || a.surah - b.surah);

    return {
      studentId: student._id,
      fullName: student.fullName,
      totalSurahsTracked: surahs.length,
      surahs,
    };
  };

  return {
    logQuranProgress,
    listStudentQuranProgress,
    getWeaknessAnalytics,
  };
};

export const quranProgressService = createQuranProgressService();
export default quranProgressService;
