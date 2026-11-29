import { Assignment } from './assignment.model.js';
import { AssignmentSubmission } from './assignmentSubmission.model.js';
import { Group } from '../groups/group.model.js';
import { Student } from '../students/student.model.js';
import { Teacher } from '../teachers/teacher.model.js';
import { Parent } from '../parents/parent.model.js';
import { systemAuditService } from '../systemAudits/systemAudit.service.js';
import { parsePagination, buildPaginationMeta } from '../../common/utils/pagination.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../common/errors/index.js';

export const createAssignmentService = ({
  AssignmentModel = Assignment,
  AssignmentSubmissionModel = AssignmentSubmission,
  GroupModel = Group,
  StudentModel = Student,
  TeacherModel = Teacher,
  ParentModel = Parent,
  auditService = systemAuditService,
} = {}) => {
  const getTeacherScope = async (actor) => {
    const teacher = await TeacherModel.findOne({ userId: actor.userId })
      .select('_id branchId assignedGroupIds')
      .lean();
    if (!teacher) {
      throw new NotFoundError('Teacher profile not found', 'RESOURCE_NOT_FOUND');
    }

    const groups = await GroupModel.find({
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

    const groupIdSet = new Set(groups.map((g) => String(g._id)));
    const studentIdSet = new Set(
      groups.flatMap((g) => (g.studentIds || []).map((sid) => String(sid)))
    );

    return { teacher, groupIdSet, studentIdSet };
  };

  const resolveAssignmentBranchAndTargets = async (assignment) => {
    const [group, student] = await Promise.all([
      assignment.groupId ? GroupModel.findById(assignment.groupId).lean() : Promise.resolve(null),
      assignment.studentId
        ? StudentModel.findById(assignment.studentId).lean()
        : Promise.resolve(null),
    ]);

    const branchId = group?.branchId || student?.branchId || null;
    return { group, student, branchId };
  };

  const assertTeacherOrManagerOwnsAssignment = async (assignment, actor) => {
    const { group, student, branchId } = await resolveAssignmentBranchAndTargets(assignment);

    if (actor.role === 'ADMIN') {
      return { group, student, branchId };
    }

    if (actor.role === 'MANAGER') {
      if (!branchId || String(branchId) !== String(actor.branchId)) {
        throw new ForbiddenError(
          'Cross-branch assignment access is strictly prohibited',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
      return { group, student, branchId };
    }

    if (actor.role === 'TEACHER') {
      const { teacher, groupIdSet, studentIdSet } = await getTeacherScope(actor);

      if (branchId && String(branchId) !== String(teacher.branchId)) {
        throw new ForbiddenError(
          'Cross-branch assignment access is strictly prohibited',
          'SCOPE_BRANCH_ISOLATION'
        );
      }

      const isCreator = String(assignment.createdBy) === String(teacher._id);
      const ownsGroup = group && groupIdSet.has(String(group._id));
      const ownsStudent =
        student &&
        (studentIdSet.has(String(student._id)) ||
          (student.primaryGroupId && groupIdSet.has(String(student.primaryGroupId))) ||
          (student.secondaryGroupIds || []).some((gid) => groupIdSet.has(String(gid))));

      if (!isCreator && !ownsGroup && !ownsStudent) {
        throw new ForbiddenError(
          'Teacher is not authorized for this assignment group or student',
          'SCOPE_BRANCH_ISOLATION'
        );
      }

      return { group, student, branchId };
    }

    throw new ForbiddenError('Unauthorized role for assignment management', 'RBAC_FORBIDDEN');
  };

  const createAssignment = async ({ payload, actor, ipAddress }) => {
    const groupId = payload.groupId || null;
    const studentId = payload.studentId || null;

    if (!groupId && !studentId) {
      throw new ValidationError(
        'Assignment must target either a groupId or a studentId',
        'VALIDATION_ERROR',
        [{ field: 'groupId', issue: 'Either groupId or studentId must be supplied' }]
      );
    }

    const [group, student] = await Promise.all([
      groupId ? GroupModel.findById(groupId).lean() : Promise.resolve(null),
      studentId ? StudentModel.findById(studentId).lean() : Promise.resolve(null),
    ]);

    if (groupId && !group) {
      throw new NotFoundError('Target group was not found', 'RESOURCE_NOT_FOUND');
    }
    if (studentId && !student) {
      throw new NotFoundError('Target student was not found', 'RESOURCE_NOT_FOUND');
    }

    if (group && student && String(group.branchId) !== String(student.branchId)) {
      throw new ForbiddenError(
        'Target group and student must belong to the same branch',
        'SCOPE_BRANCH_ISOLATION'
      );
    }

    const targetBranchId = group?.branchId || student?.branchId;
    let createdByTeacherId = null;

    if (actor.role === 'MANAGER') {
      if (String(targetBranchId) !== String(actor.branchId)) {
        throw new ForbiddenError(
          'Cross-branch assignment creation is strictly prohibited',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
      createdByTeacherId = payload.teacherId || group?.teacherId || null;
      if (!createdByTeacherId && student?.primaryGroupId) {
        const primaryGroup = await GroupModel.findById(student.primaryGroupId)
          .select('teacherId')
          .lean();
        createdByTeacherId = primaryGroup?.teacherId || null;
      }
    } else if (actor.role === 'TEACHER') {
      const { teacher, groupIdSet, studentIdSet } = await getTeacherScope(actor);

      if (String(targetBranchId) !== String(teacher.branchId)) {
        throw new ForbiddenError(
          'Cross-branch assignment creation is strictly prohibited',
          'SCOPE_BRANCH_ISOLATION'
        );
      }

      if (group && !groupIdSet.has(String(group._id))) {
        throw new ForbiddenError(
          'Teacher is not assigned to the target group',
          'SCOPE_BRANCH_ISOLATION'
        );
      }

      if (student) {
        const studentInTeacherGroups =
          studentIdSet.has(String(student._id)) ||
          (student.primaryGroupId && groupIdSet.has(String(student.primaryGroupId))) ||
          (student.secondaryGroupIds || []).some((gid) => groupIdSet.has(String(gid)));

        if (!studentInTeacherGroups) {
          throw new ForbiddenError(
            'Target student is not enrolled in any of your assigned groups',
            'SCOPE_BRANCH_ISOLATION'
          );
        }
      }

      createdByTeacherId = teacher._id;
    } else {
      createdByTeacherId = payload.teacherId || group?.teacherId || null;
      if (!createdByTeacherId && student?.primaryGroupId) {
        const primaryGroup = await GroupModel.findById(student.primaryGroupId)
          .select('teacherId')
          .lean();
        createdByTeacherId = primaryGroup?.teacherId || null;
      }
    }

    if (!createdByTeacherId) {
      throw new ValidationError(
        'teacherId is required when no teacher is assigned to the target group',
        'VALIDATION_ERROR',
        [{ field: 'teacherId', issue: 'Must provide a valid teacherId' }]
      );
    }

    const assignment = await AssignmentModel.create({
      groupId,
      studentId,
      title: payload.title,
      instructions: payload.instructions ?? '',
      assignmentType: payload.assignmentType,
      targetSurah: payload.targetSurah ?? null,
      maxScore: payload.maxScore ?? 10,
      dueDate: payload.dueDate,
      timeLimitMinutes: payload.timeLimitMinutes ?? null,
      isLiveRecordingOnly: payload.isLiveRecordingOnly ?? false,
      randomizeQuestions: payload.randomizeQuestions ?? false,
      createdBy: createdByTeacherId,
    });

    await auditService.logAudit({
      action: `ASSIGNMENT_CREATED:${assignment._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return assignment;
  };

  const listAssignments = async ({ actor, query = {} }) => {
    const { page, limit, skip, sort } = parsePagination({
      ...query,
      sort: query.sort || '-dueDate',
    });

    const scopeClauses = [];

    if (actor.role === 'MANAGER') {
      const [branchGroups, branchStudents] = await Promise.all([
        GroupModel.find({ branchId: actor.branchId }).select('_id').lean(),
        StudentModel.find({ branchId: actor.branchId }).select('_id').lean(),
      ]);
      const groupIds = branchGroups.map((g) => g._id);
      const studentIds = branchStudents.map((s) => s._id);

      if (groupIds.length === 0 && studentIds.length === 0) {
        return {
          items: [],
          pagination: buildPaginationMeta({ page, limit, totalItems: 0 }),
        };
      }

      scopeClauses.push({
        $or: [
          ...(groupIds.length > 0 ? [{ groupId: { $in: groupIds } }] : []),
          ...(studentIds.length > 0 ? [{ studentId: { $in: studentIds } }] : []),
        ],
      });
    } else if (actor.role === 'TEACHER') {
      const { teacher, groupIdSet, studentIdSet } = await getTeacherScope(actor);
      const groupIds = [...groupIdSet];
      const studentIds = [...studentIdSet];

      scopeClauses.push({
        $or: [
          { createdBy: teacher._id },
          ...(groupIds.length > 0 ? [{ groupId: { $in: groupIds } }] : []),
          ...(studentIds.length > 0 ? [{ studentId: { $in: studentIds } }] : []),
        ],
      });
    } else if (actor.role === 'STUDENT') {
      const student = await StudentModel.findOne({ userId: actor.userId })
        .select('_id primaryGroupId secondaryGroupIds')
        .lean();
      if (!student) {
        return {
          items: [],
          pagination: buildPaginationMeta({ page, limit, totalItems: 0 }),
        };
      }
      const enrolledGroups = await GroupModel.find({
        $or: [
          { studentIds: student._id },
          ...(student.primaryGroupId ? [{ _id: student.primaryGroupId }] : []),
          ...(student.secondaryGroupIds?.length > 0
            ? [{ _id: { $in: student.secondaryGroupIds } }]
            : []),
        ],
      })
        .select('_id')
        .lean();
      const groupIds = enrolledGroups.map((g) => g._id);

      scopeClauses.push({
        $or: [
          { studentId: student._id },
          ...(groupIds.length > 0 ? [{ groupId: { $in: groupIds }, studentId: null }] : []),
          ...(groupIds.length > 0 ? [{ groupId: { $in: groupIds }, studentId: student._id }] : []),
        ],
      });
    } else if (actor.role === 'PARENT') {
      const parent = await ParentModel.findOne({ userId: actor.userId })
        .select('studentIds')
        .lean();
      if (!parent || !parent.studentIds?.length) {
        return {
          items: [],
          pagination: buildPaginationMeta({ page, limit, totalItems: 0 }),
        };
      }

      const children = await StudentModel.find({ _id: { $in: parent.studentIds } })
        .select('_id primaryGroupId secondaryGroupIds')
        .lean();
      const childIds = children.map((c) => c._id);
      const explicitGroupIds = children.flatMap((c) => [
        ...(c.primaryGroupId ? [c.primaryGroupId] : []),
        ...(c.secondaryGroupIds || []),
      ]);
      const childGroups = await GroupModel.find({
        $or: [
          { studentIds: { $in: childIds } },
          ...(explicitGroupIds.length > 0 ? [{ _id: { $in: explicitGroupIds } }] : []),
        ],
      })
        .select('_id')
        .lean();
      const groupIds = childGroups.map((g) => g._id);

      scopeClauses.push({
        $or: [
          { studentId: { $in: childIds } },
          ...(groupIds.length > 0 ? [{ groupId: { $in: groupIds }, studentId: null }] : []),
        ],
      });
    }

    if (query.groupId) scopeClauses.push({ groupId: query.groupId });
    if (query.studentId) scopeClauses.push({ studentId: query.studentId });
    if (query.assignmentType) scopeClauses.push({ assignmentType: query.assignmentType });

    const filter = scopeClauses.length > 0 ? { $and: scopeClauses } : {};

    const [items, totalItems] = await Promise.all([
      AssignmentModel.find(filter)
        .populate('groupId', 'name trackType')
        .populate('studentId', 'fullName')
        .populate('createdBy', 'fullName')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      AssignmentModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    };
  };

  const getAssignmentById = async ({ assignmentId, actor }) => {
    const assignment = await AssignmentModel.findById(assignmentId)
      .populate('groupId', 'name trackType branchId studentIds')
      .populate('studentId', 'fullName branchId primaryGroupId secondaryGroupIds parentIds')
      .populate('createdBy', 'fullName')
      .lean();

    if (!assignment) {
      throw new NotFoundError('Assignment not found', 'RESOURCE_NOT_FOUND');
    }

    const rawAssignment = {
      ...assignment,
      groupId: assignment.groupId?._id || assignment.groupId || null,
      studentId: assignment.studentId?._id || assignment.studentId || null,
      createdBy: assignment.createdBy?._id || assignment.createdBy,
    };

    if (actor.role === 'ADMIN' || actor.role === 'MANAGER' || actor.role === 'TEACHER') {
      await assertTeacherOrManagerOwnsAssignment(rawAssignment, actor);
      return assignment;
    }

    if (actor.role === 'STUDENT') {
      const student = await StudentModel.findOne({ userId: actor.userId })
        .select('_id primaryGroupId secondaryGroupIds')
        .lean();
      if (!student) {
        throw new ForbiddenError('Student profile not found', 'RBAC_FORBIDDEN');
      }

      const isDirectTarget =
        rawAssignment.studentId && String(rawAssignment.studentId) === String(student._id);
      const isGroupMember =
        !rawAssignment.studentId &&
        rawAssignment.groupId &&
        (String(student.primaryGroupId) === String(rawAssignment.groupId) ||
          (student.secondaryGroupIds || []).some(
            (gid) => String(gid) === String(rawAssignment.groupId)
          ) ||
          (assignment.groupId?.studentIds || []).some(
            (sid) => String(sid) === String(student._id)
          ));

      if (!isDirectTarget && !isGroupMember) {
        throw new ForbiddenError('Student is not authorized to view this assignment', 'RBAC_FORBIDDEN');
      }
      return assignment;
    }

    if (actor.role === 'PARENT') {
      const parent = await ParentModel.findOne({ userId: actor.userId })
        .select('_id studentIds')
        .lean();
      if (!parent || !parent.studentIds?.length) {
        throw new ForbiddenError('Parent has no linked children', 'RBAC_FORBIDDEN');
      }

      const linkedStudentSet = new Set(parent.studentIds.map((id) => String(id)));
      const isDirectChildTarget =
        rawAssignment.studentId && linkedStudentSet.has(String(rawAssignment.studentId));

      let isChildInTargetGroup = false;
      if (!rawAssignment.studentId && rawAssignment.groupId) {
        const children = await StudentModel.find({ _id: { $in: parent.studentIds } })
          .select('_id primaryGroupId secondaryGroupIds')
          .lean();
        isChildInTargetGroup = children.some(
          (c) =>
            String(c.primaryGroupId) === String(rawAssignment.groupId) ||
            (c.secondaryGroupIds || []).some(
              (gid) => String(gid) === String(rawAssignment.groupId)
            ) ||
            (assignment.groupId?.studentIds || []).some((sid) => String(sid) === String(c._id))
        );
      }

      if (!isDirectChildTarget && !isChildInTargetGroup) {
        throw new ForbiddenError(
          'Parent can only view assignments targeting their linked children',
          'RBAC_FORBIDDEN'
        );
      }
      return assignment;
    }

    throw new ForbiddenError('Unauthorized role', 'RBAC_FORBIDDEN');
  };

  const submitAssignment = async ({ assignmentId, payload, actor, ipAddress }) => {
    const student = await StudentModel.findOne({ userId: actor.userId }).lean();
    if (!student) {
      throw new NotFoundError('Student profile not found', 'RESOURCE_NOT_FOUND');
    }

    const assignment = await AssignmentModel.findById(assignmentId).lean();
    if (!assignment) {
      throw new NotFoundError('Assignment not found', 'RESOURCE_NOT_FOUND');
    }

    let isEligible = false;
    if (assignment.studentId) {
      isEligible = String(assignment.studentId) === String(student._id);
    } else if (assignment.groupId) {
      const group = await GroupModel.findById(assignment.groupId).select('_id studentIds').lean();
      isEligible =
        String(student.primaryGroupId) === String(assignment.groupId) ||
        (student.secondaryGroupIds || []).some(
          (gid) => String(gid) === String(assignment.groupId)
        ) ||
        (group?.studentIds || []).some((sid) => String(sid) === String(student._id));
    }

    if (!isEligible) {
      throw new ForbiddenError(
        'You are not eligible to submit this assignment',
        'RBAC_FORBIDDEN'
      );
    }

    const existingSubmission = await AssignmentSubmissionModel.findOne({
      assignmentId: assignment._id,
      studentId: student._id,
    }).lean();

    if (existingSubmission) {
      throw new ConflictError(
        'A submission for this assignment already exists',
        'DUPLICATE_RESOURCE'
      );
    }

    const submissionDate = new Date();
    const isLate = submissionDate.getTime() > new Date(assignment.dueDate).getTime();

    const submission = await AssignmentSubmissionModel.create({
      assignmentId: assignment._id,
      studentId: student._id,
      submissionContent: payload.submissionContent,
      submissionDate,
      isLate,
      submissionDurationSeconds: payload.submissionDurationSeconds ?? null,
      tabSwitchesCount: payload.tabSwitchesCount ?? 0,
      pasteEventCount: payload.pasteEventCount ?? 0,
      isLiveAudioVerified: payload.isLiveAudioVerified ?? false,
      integrityFlag: 'NONE',
      score: null,
      feedback: '',
    });

    await auditService.logAudit({
      action: `ASSIGNMENT_SUBMITTED:${assignment._id}:${submission._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return submission;
  };

  const listAssignmentSubmissions = async ({ assignmentId, actor, query = {} }) => {
    const assignment = await AssignmentModel.findById(assignmentId).lean();
    if (!assignment) {
      throw new NotFoundError('Assignment not found', 'RESOURCE_NOT_FOUND');
    }

    await assertTeacherOrManagerOwnsAssignment(assignment, actor);

    const { page, limit, skip, sort } = parsePagination({
      ...query,
      sort: query.sort || '-submissionDate',
    });

    const filter = { assignmentId: assignment._id };

    const [items, totalItems] = await Promise.all([
      AssignmentSubmissionModel.find(filter)
        .populate('studentId', 'fullName status')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      AssignmentSubmissionModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    };
  };

  const gradeSubmission = async ({ submissionId, payload, actor, ipAddress }) => {
    const submission = await AssignmentSubmissionModel.findById(submissionId);
    if (!submission) {
      throw new NotFoundError('Assignment submission not found', 'RESOURCE_NOT_FOUND');
    }

    const assignment = await AssignmentModel.findById(submission.assignmentId).lean();
    if (!assignment) {
      throw new NotFoundError('Parent assignment not found', 'RESOURCE_NOT_FOUND');
    }

    await assertTeacherOrManagerOwnsAssignment(assignment, actor);

    if (payload.score < 0 || payload.score > assignment.maxScore) {
      throw new ValidationError(
        `Score must be between 0 and ${assignment.maxScore}`,
        'VALIDATION_ERROR',
        [{ field: 'score', issue: `Must be between 0 and ${assignment.maxScore}` }]
      );
    }

    submission.score = payload.score;
    if (payload.feedback !== undefined) {
      submission.feedback = payload.feedback;
    }

    await submission.save();

    await auditService.logAudit({
      action: `SUBMISSION_GRADED:${submission._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return submission;
  };

  return {
    createAssignment,
    listAssignments,
    getAssignmentById,
    submitAssignment,
    listAssignmentSubmissions,
    gradeSubmission,
  };
};

export const assignmentService = createAssignmentService();
export default assignmentService;
