import { Evaluation } from './evaluation.model.js';
import { Student } from '../students/student.model.js';
import { Group } from '../groups/group.model.js';
import { Teacher } from '../teachers/teacher.model.js';
import { Parent } from '../parents/parent.model.js';
import { calculateStudentAttendancePercentage } from '../attendance/attendance.service.js';
import { notificationService } from '../notifications/notification.service.js';
import { systemAuditService } from '../systemAudits/systemAudit.service.js';
import { parsePagination, buildPaginationMeta } from '../../common/utils/pagination.js';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../common/errors/index.js';

export const createEvaluationService = ({
  EvaluationModel = Evaluation,
  StudentModel = Student,
  GroupModel = Group,
  TeacherModel = Teacher,
  ParentModel = Parent,
  getAttendancePercentage = calculateStudentAttendancePercentage,
  notifyService = notificationService,
  auditService = systemAuditService,
} = {}) => {
  const createEvaluation = async ({ payload, actor, ipAddress }) => {
    const [student, group] = await Promise.all([
      StudentModel.findById(payload.studentId).lean(),
      GroupModel.findById(payload.groupId).lean(),
    ]);

    if (!student) {
      throw new NotFoundError('Student profile not found', 'RESOURCE_NOT_FOUND');
    }
    if (!group) {
      throw new NotFoundError('Group not found', 'RESOURCE_NOT_FOUND');
    }

    if (String(student.branchId) !== String(group.branchId)) {
      throw new ForbiddenError(
        'Student and group must belong to the same branch',
        'SCOPE_BRANCH_ISOLATION'
      );
    }

    const isEnrolled =
      String(student.primaryGroupId) === String(group._id) ||
      (student.secondaryGroupIds || []).some((gid) => String(gid) === String(group._id)) ||
      (group.studentIds || []).some((sid) => String(sid) === String(student._id));

    if (!isEnrolled) {
      throw new ValidationError(
        'Student is not enrolled in the specified group',
        'VALIDATION_ERROR',
        [{ field: 'groupId', issue: 'Student must be enrolled in this group to be evaluated' }]
      );
    }

    let resolvedTeacherId = null;

    if (actor.role === 'MANAGER') {
      if (String(group.branchId) !== String(actor.branchId)) {
        throw new ForbiddenError(
          'Cross-branch evaluation creation is strictly prohibited',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
      resolvedTeacherId = payload.teacherId || group.teacherId || null;
    } else if (actor.role === 'TEACHER') {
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
          'Teacher can only record evaluations for their own assigned groups',
          'SCOPE_BRANCH_ISOLATION'
        );
      }

      resolvedTeacherId = teacher._id;
    } else {
      resolvedTeacherId = payload.teacherId || group.teacherId || null;
    }

    if (!resolvedTeacherId) {
      throw new ValidationError(
        'teacherId is required when the group has no assigned teacher',
        'VALIDATION_ERROR',
        [{ field: 'teacherId', issue: 'Must provide a valid teacherId' }]
      );
    }

    const attendancePercentage = await getAttendancePercentage(student._id, group._id);

    const evaluation = await EvaluationModel.create({
      studentId: student._id,
      teacherId: resolvedTeacherId,
      groupId: group._id,
      type: payload.type,
      attendancePercentage: Number.isFinite(attendancePercentage) ? attendancePercentage : 0,
      overallScore: payload.overallScore,
      comments: payload.comments ?? '',
    });

    if (notifyService?.notifyStudentContext) {
      await notifyService.notifyStudentContext({
        studentId: student._id,
        title: `${payload.type === 'FINAL' ? 'Final' : 'Regular'} Evaluation Published`,
        message: `New ${payload.type.toLowerCase()} evaluation recorded for ${group.name} (Score: ${payload.overallScore}/10, Attendance: ${evaluation.attendancePercentage}%).`,
      });
    }

    await auditService.logAudit({
      action: `EVALUATION_CREATED:${evaluation._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return evaluation;
  };

  const listStudentEvaluations = async ({ studentId, actor, query = {} }) => {
    const student = await StudentModel.findById(studentId).lean();
    if (!student) {
      throw new NotFoundError('Student profile not found', 'RESOURCE_NOT_FOUND');
    }

    if (actor.role === 'MANAGER') {
      if (String(student.branchId) !== String(actor.branchId)) {
        throw new ForbiddenError(
          'Cross-branch evaluation access is strictly prohibited',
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
          'Teacher can only view evaluations for students in assigned groups',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
    } else if (actor.role === 'STUDENT') {
      if (String(student.userId) !== String(actor.userId)) {
        throw new ForbiddenError('Students can only view their own evaluations', 'RBAC_FORBIDDEN');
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
          'Parents can only view evaluations for linked children',
          'RBAC_FORBIDDEN'
        );
      }
    }

    const { page, limit, skip, sort } = parsePagination(query);
    const filter = { studentId: student._id };

    if (query.groupId) filter.groupId = query.groupId;
    if (query.type) filter.type = query.type;

    const [items, totalItems] = await Promise.all([
      EvaluationModel.find(filter)
        .populate('teacherId', 'fullName')
        .populate('groupId', 'name trackType')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      EvaluationModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    };
  };

  return {
    createEvaluation,
    listStudentEvaluations,
  };
};

export const evaluationService = createEvaluationService();
export default evaluationService;
