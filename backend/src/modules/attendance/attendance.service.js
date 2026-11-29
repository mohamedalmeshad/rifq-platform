import { Attendance } from './attendance.model.js';
import { Session } from '../sessions/session.model.js';
import { Group } from '../groups/group.model.js';
import { Student } from '../students/student.model.js';
import { Teacher } from '../teachers/teacher.model.js';
import { Parent } from '../parents/parent.model.js';
import { systemAuditService } from '../systemAudits/systemAudit.service.js';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../common/errors/index.js';

const roundPercentage = (numerator, denominator) => {
  if (!denominator) return 0;
  return Number(((numerator / denominator) * 100).toFixed(2));
};

export const createAttendanceService = ({
  AttendanceModel = Attendance,
  SessionModel = Session,
  GroupModel = Group,
  StudentModel = Student,
  TeacherModel = Teacher,
  ParentModel = Parent,
  auditService = systemAuditService,
} = {}) => {
  const assertSessionManagementAccess = async (session, actor) => {
    const group = await GroupModel.findById(session.groupId).lean();
    if (!group) {
      throw new NotFoundError('Session group not found', 'RESOURCE_NOT_FOUND');
    }

    if (actor.role === 'ADMIN') {
      return group;
    }

    if (actor.role === 'MANAGER') {
      if (String(group.branchId) !== String(actor.branchId)) {
        throw new ForbiddenError(
          'Cross-branch attendance access is strictly prohibited',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
      return group;
    }

    if (actor.role === 'TEACHER') {
      const teacher = await TeacherModel.findOne({ userId: actor.userId })
        .select('_id branchId assignedGroupIds')
        .lean();
      const isAssigned =
        teacher &&
        String(teacher.branchId) === String(group.branchId) &&
        (String(group.teacherId) === String(teacher._id) ||
          (teacher.assignedGroupIds || []).some((gid) => String(gid) === String(group._id)));

      if (!isAssigned) {
        throw new ForbiddenError(
          'Teacher is not assigned to this session group',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
      return group;
    }

    throw new ForbiddenError('Unauthorized role for session attendance', 'RBAC_FORBIDDEN');
  };

  const computeStudentAttendanceStats = async (studentId, groupId = null) => {
    const filter = { studentId };

    if (groupId) {
      const groupSessions = await SessionModel.find({ groupId }).select('_id').lean();
      const sessionIds = groupSessions.map((s) => s._id);
      if (sessionIds.length === 0) {
        return {
          totalSessions: 0,
          counts: { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 },
          attendancePercentage: 0,
        };
      }
      filter.sessionId = { $in: sessionIds };
    }

    const records = await AttendanceModel.find(filter).select('status').lean();
    const counts = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 };

    for (const rec of records) {
      if (counts[rec.status] !== undefined) {
        counts[rec.status] += 1;
      }
    }

    const totalSessions = records.length;
    const attendancePercentage =
      totalSessions === 0
        ? 0
        : roundPercentage(counts.PRESENT + counts.EXCUSED, totalSessions);

    return {
      totalSessions,
      counts,
      attendancePercentage,
    };
  };

  /**
   * Reusable helper exported for Track 3's Evaluations module.
   * Formula: ((PRESENT + EXCUSED) / totalSessions) * 100 (returns 0 if totalSessions === 0).
   */
  const calculateStudentAttendancePercentage = async (studentId, groupId = null) => {
    const stats = await computeStudentAttendanceStats(studentId, groupId);
    return stats.attendancePercentage;
  };

  const recordSessionAttendance = async ({ sessionId, records, actor, ipAddress }) => {
    const session = await SessionModel.findById(sessionId).lean();
    if (!session) {
      throw new NotFoundError('Session not found', 'RESOURCE_NOT_FOUND');
    }

    const group = await assertSessionManagementAccess(session, actor);

    const enrolledStudents = await StudentModel.find({
      $or: [
        { _id: { $in: group.studentIds || [] } },
        { primaryGroupId: group._id },
        { secondaryGroupIds: group._id },
      ],
    })
      .select('_id')
      .lean();

    const allowedStudentSet = new Set([
      ...(group.studentIds || []).map((id) => String(id)),
      ...enrolledStudents.map((s) => String(s._id)),
    ]);

    // Deduplicate incoming records by studentId (last record wins) while validating membership
    const dedupedRecords = new Map();
    const invalidStudentIds = [];

    for (const rec of records) {
      const sid = String(rec.studentId);
      if (!allowedStudentSet.has(sid)) {
        invalidStudentIds.push(sid);
      } else {
        dedupedRecords.set(sid, rec);
      }
    }

    if (invalidStudentIds.length > 0) {
      throw new ValidationError(
        'One or more students do not belong to this session group',
        'VALIDATION_ERROR',
        invalidStudentIds.map((sid) => ({
          field: 'records.studentId',
          issue: `Student ${sid} is not enrolled in group "${group.name}"`,
        }))
      );
    }

    const uniqueEntries = [...dedupedRecords.values()];
    const bulkOps = uniqueEntries.map((rec) => ({
      updateOne: {
        filter: { sessionId: session._id, studentId: rec.studentId },
        update: {
          $set: {
            status: rec.status,
            notes: rec.notes ?? '',
          },
        },
        upsert: true,
      },
    }));

    const bulkResult = await AttendanceModel.bulkWrite(bulkOps, { ordered: false });

    const summary = { present: 0, absent: 0, late: 0, excused: 0 };
    for (const rec of uniqueEntries) {
      const key = rec.status.toLowerCase();
      if (summary[key] !== undefined) {
        summary[key] += 1;
      }
    }

    await auditService.logAudit({
      action: `ATTENDANCE_RECORDED:${session._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return {
      sessionId: session._id,
      groupId: group._id,
      recordedCount: uniqueEntries.length,
      upsertedCount: bulkResult?.upsertedCount ?? 0,
      modifiedCount: bulkResult?.modifiedCount ?? 0,
      summary,
    };
  };

  const getSessionAttendance = async ({ sessionId, actor }) => {
    const session = await SessionModel.findById(sessionId).lean();
    if (!session) {
      throw new NotFoundError('Session not found', 'RESOURCE_NOT_FOUND');
    }

    const group = await assertSessionManagementAccess(session, actor);

    const records = await AttendanceModel.find({ sessionId: session._id })
      .populate('studentId', 'fullName status')
      .sort({ createdAt: 1 })
      .lean();

    return {
      sessionId: session._id,
      groupId: group._id,
      groupName: group.name,
      date: session.date,
      type: session.type,
      records,
    };
  };

  const getStudentAttendanceSummary = async ({ studentId, groupId = null, actor }) => {
    const student = await StudentModel.findById(studentId).lean();
    if (!student) {
      throw new NotFoundError('Student profile not found', 'RESOURCE_NOT_FOUND');
    }

    if (actor.role === 'MANAGER') {
      if (String(student.branchId) !== String(actor.branchId)) {
        throw new ForbiddenError(
          'Cross-branch student attendance access is strictly prohibited',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
    } else if (actor.role === 'TEACHER') {
      const teacher = await TeacherModel.findOne({ userId: actor.userId })
        .select('_id branchId assignedGroupIds')
        .lean();

      const assignedGroups = teacher
        ? await GroupModel.find({
            branchId: teacher.branchId,
            $or: [
              { teacherId: teacher._id },
              ...(teacher.assignedGroupIds?.length > 0
                ? [{ _id: { $in: teacher.assignedGroupIds } }]
                : []),
            ],
          })
            .select('_id studentIds')
            .lean()
        : [];

      const assignedGroupIds = new Set(assignedGroups.map((g) => String(g._id)));
      const studentGroupIds = [
        student.primaryGroupId,
        ...(student.secondaryGroupIds || []),
      ]
        .filter(Boolean)
        .map((id) => String(id));

      const sharesGroup =
        studentGroupIds.some((gid) => assignedGroupIds.has(gid)) ||
        assignedGroups.some((g) =>
          (g.studentIds || []).some((sid) => String(sid) === String(student._id))
        );

      if (!teacher || String(teacher.branchId) !== String(student.branchId) || !sharesGroup) {
        throw new ForbiddenError(
          'Teacher can only view attendance for students in assigned groups',
          'SCOPE_BRANCH_ISOLATION'
        );
      }

      if (groupId && !assignedGroupIds.has(String(groupId))) {
        throw new ForbiddenError(
          'Teacher is not assigned to the requested groupId',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
    } else if (actor.role === 'STUDENT') {
      if (String(student.userId) !== String(actor.userId)) {
        throw new ForbiddenError(
          'Students can only view their own attendance summary',
          'RBAC_FORBIDDEN'
        );
      }
    } else if (actor.role === 'PARENT') {
      const parent = await ParentModel.findOne({ userId: actor.userId })
        .select('_id studentIds')
        .lean();
      const isLinked =
        parent &&
        ((parent.studentIds || []).some((sid) => String(sid) === String(student._id)) ||
          (student.parentIds || []).some((pid) => String(pid) === String(parent._id)));

      if (!isLinked) {
        throw new ForbiddenError(
          'Parents can only view attendance summaries for linked children',
          'RBAC_FORBIDDEN'
        );
      }
    }

    const stats = await computeStudentAttendanceStats(student._id, groupId);

    return {
      studentId: student._id,
      fullName: student.fullName,
      ...(groupId ? { groupId } : {}),
      ...stats,
    };
  };

  return {
    calculateStudentAttendancePercentage,
    recordSessionAttendance,
    getSessionAttendance,
    getStudentAttendanceSummary,
  };
};

export const attendanceService = createAttendanceService();
export const calculateStudentAttendancePercentage = (studentId, groupId = null) =>
  attendanceService.calculateStudentAttendancePercentage(studentId, groupId);
export default attendanceService;
