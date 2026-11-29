import { Session } from './session.model.js';
import { Group } from '../groups/group.model.js';
import { Teacher } from '../teachers/teacher.model.js';
import { Student } from '../students/student.model.js';
import { OnlineClass } from '../onlineClasses/onlineClass.model.js';
import { systemAuditService } from '../systemAudits/systemAudit.service.js';
import { parsePagination, buildPaginationMeta } from '../../common/utils/pagination.js';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../common/errors/index.js';

export const createSessionService = ({
  SessionModel = Session,
  GroupModel = Group,
  TeacherModel = Teacher,
  StudentModel = Student,
  OnlineClassModel = OnlineClass,
  auditService = systemAuditService,
} = {}) => {
  const resolveTeacherForActor = async (actor) => {
    const teacher = await TeacherModel.findOne({ userId: actor.userId })
      .select('_id branchId assignedGroupIds')
      .lean();
    if (!teacher) {
      throw new NotFoundError('Teacher profile not found for authenticated user', 'RESOURCE_NOT_FOUND');
    }
    return teacher;
  };

  const assertGroupAccess = async (group, actor) => {
    if (actor.role === 'ADMIN') {
      return null;
    }
    if (actor.role === 'MANAGER') {
      if (String(group.branchId) !== String(actor.branchId)) {
        throw new ForbiddenError('Cross-branch session access is prohibited', 'SCOPE_BRANCH_ISOLATION');
      }
      return null;
    }
    if (actor.role === 'TEACHER') {
      const teacher = await resolveTeacherForActor(actor);
      const isAssigned =
        String(teacher.branchId) === String(group.branchId) &&
        (String(group.teacherId) === String(teacher._id) ||
          (teacher.assignedGroupIds || []).some((gid) => String(gid) === String(group._id)));
      if (!isAssigned) {
        throw new ForbiddenError(
          'Teacher is not assigned to this group',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
      return teacher;
    }
    if (actor.role === 'STUDENT') {
      const student = await StudentModel.findOne({ userId: actor.userId })
        .select('_id primaryGroupId secondaryGroupIds')
        .lean();
      const isEnrolled =
        student &&
        (String(student.primaryGroupId) === String(group._id) ||
          (student.secondaryGroupIds || []).some((gid) => String(gid) === String(group._id)) ||
          (group.studentIds || []).some((sid) => String(sid) === String(student._id)));
      if (!isEnrolled) {
        throw new ForbiddenError('Student is not enrolled in this group', 'RBAC_FORBIDDEN');
      }
      return null;
    }
    throw new ForbiddenError('Unauthorized role for session access', 'RBAC_FORBIDDEN');
  };

  const createSession = async ({ payload, actor, ipAddress }) => {
    const group = await GroupModel.findById(payload.groupId).lean();
    if (!group) {
      throw new NotFoundError('Target group was not found', 'RESOURCE_NOT_FOUND');
    }

    const teacherContext = await assertGroupAccess(group, actor);

    let resolvedTeacherId = null;
    if (actor.role === 'TEACHER') {
      resolvedTeacherId = teacherContext._id;
    } else {
      resolvedTeacherId = payload.teacherId || group.teacherId || null;
      if (!resolvedTeacherId) {
        throw new ValidationError(
          'teacherId is required when the group has no assigned teacher',
          'VALIDATION_ERROR',
          [{ field: 'teacherId', issue: 'Must provide a valid teacherId' }]
        );
      }
      const teacher = await TeacherModel.findById(resolvedTeacherId).lean();
      if (!teacher) {
        throw new NotFoundError('Specified teacher was not found', 'RESOURCE_NOT_FOUND');
      }
      if (String(teacher.branchId) !== String(group.branchId)) {
        throw new ForbiddenError(
          'Session teacher must belong to the same branch as the group',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
    }

    if (payload.onlineClassId) {
      const onlineClass = await OnlineClassModel.findById(payload.onlineClassId).lean();
      if (!onlineClass) {
        throw new NotFoundError('Referenced online class was not found', 'RESOURCE_NOT_FOUND');
      }
      if (String(onlineClass.groupId) !== String(group._id)) {
        throw new ValidationError(
          'onlineClassId does not belong to the specified group',
          'VALIDATION_ERROR',
          [{ field: 'onlineClassId', issue: 'Online class must belong to the same group' }]
        );
      }
    }

    const session = await SessionModel.create({
      groupId: group._id,
      teacherId: resolvedTeacherId,
      date: payload.date,
      type: payload.type,
      onlineClassId: payload.onlineClassId ?? null,
      notes: payload.notes ?? '',
    });

    await auditService.logAudit({
      action: `SESSION_CREATED:${session._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return session;
  };

  const listSessions = async ({ actor, query = {} }) => {
    const { page, limit, skip, sort } = parsePagination({
      ...query,
      sort: query.sort || '-date',
    });

    const filter = {};
    let allowedGroupIds = null;

    if (actor.role === 'MANAGER') {
      const branchGroups = await GroupModel.find({ branchId: actor.branchId })
        .select('_id')
        .lean();
      allowedGroupIds = branchGroups.map((g) => String(g._id));
    } else if (actor.role === 'TEACHER') {
      const teacher = await resolveTeacherForActor(actor);
      const teacherGroups = await GroupModel.find({
        branchId: teacher.branchId,
        $or: [
          { teacherId: teacher._id },
          ...(teacher.assignedGroupIds?.length > 0 ? [{ _id: { $in: teacher.assignedGroupIds } }] : []),
        ],
      })
        .select('_id')
        .lean();
      allowedGroupIds = teacherGroups.map((g) => String(g._id));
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
          ...(student.secondaryGroupIds?.length > 0 ? [{ _id: { $in: student.secondaryGroupIds } }] : []),
        ],
      })
        .select('_id')
        .lean();
      allowedGroupIds = enrolledGroups.map((g) => String(g._id));
    }

    if (allowedGroupIds !== null) {
      if (query.groupId) {
        if (!allowedGroupIds.includes(String(query.groupId))) {
          throw new ForbiddenError(
            'Requested groupId is outside your authorized scope',
            'SCOPE_BRANCH_ISOLATION'
          );
        }
        filter.groupId = query.groupId;
      } else if (allowedGroupIds.length === 0) {
        return {
          items: [],
          pagination: buildPaginationMeta({ page, limit, totalItems: 0 }),
        };
      } else {
        filter.groupId = { $in: allowedGroupIds };
      }
    } else if (query.groupId) {
      filter.groupId = query.groupId;
    }

    if (query.type) {
      filter.type = query.type;
    }

    if (query.fromDate || query.toDate) {
      filter.date = {};
      if (query.fromDate) filter.date.$gte = new Date(query.fromDate);
      if (query.toDate) filter.date.$lte = new Date(query.toDate);
    }

    const [items, totalItems] = await Promise.all([
      SessionModel.find(filter)
        .populate('groupId', 'name trackType branchId')
        .populate('teacherId', 'fullName')
        .populate('onlineClassId', 'title meetingUrl scheduledAt')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      SessionModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    };
  };

  const getSessionById = async ({ sessionId, actor }) => {
    const session = await SessionModel.findById(sessionId)
      .populate('groupId', 'name trackType branchId teacherId studentIds')
      .populate('teacherId', 'fullName')
      .populate('onlineClassId', 'title meetingUrl scheduledAt')
      .lean();

    if (!session) {
      throw new NotFoundError('Session not found', 'RESOURCE_NOT_FOUND');
    }

    const group =
      session.groupId && typeof session.groupId === 'object' && session.groupId.branchId
        ? session.groupId
        : await GroupModel.findById(session.groupId).lean();

    if (!group) {
      throw new NotFoundError('Session group not found', 'RESOURCE_NOT_FOUND');
    }

    await assertGroupAccess(group, actor);
    return session;
  };

  const updateSession = async ({ sessionId, payload, actor, ipAddress }) => {
    const session = await SessionModel.findById(sessionId);
    if (!session) {
      throw new NotFoundError('Session not found', 'RESOURCE_NOT_FOUND');
    }

    const group = await GroupModel.findById(session.groupId).lean();
    if (!group) {
      throw new NotFoundError('Session group not found', 'RESOURCE_NOT_FOUND');
    }

    await assertGroupAccess(group, actor);

    if (payload.teacherId !== undefined) {
      const teacher = await TeacherModel.findById(payload.teacherId).lean();
      if (!teacher) {
        throw new NotFoundError('Specified teacher was not found', 'RESOURCE_NOT_FOUND');
      }
      if (String(teacher.branchId) !== String(group.branchId)) {
        throw new ForbiddenError(
          'Session teacher must belong to the same branch as the group',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
      session.teacherId = payload.teacherId;
    }

    if (payload.onlineClassId !== undefined) {
      if (payload.onlineClassId === null) {
        session.onlineClassId = null;
      } else {
        const onlineClass = await OnlineClassModel.findById(payload.onlineClassId).lean();
        if (!onlineClass) {
          throw new NotFoundError('Referenced online class was not found', 'RESOURCE_NOT_FOUND');
        }
        if (String(onlineClass.groupId) !== String(group._id)) {
          throw new ValidationError(
            'onlineClassId does not belong to the session group',
            'VALIDATION_ERROR',
            [{ field: 'onlineClassId', issue: 'Online class must belong to the same group' }]
          );
        }
        session.onlineClassId = payload.onlineClassId;
      }
    }

    if (payload.date !== undefined) session.date = payload.date;
    if (payload.type !== undefined) session.type = payload.type;
    if (payload.notes !== undefined) session.notes = payload.notes;

    await session.save();

    await auditService.logAudit({
      action: `SESSION_UPDATED:${session._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return session;
  };

  return {
    createSession,
    listSessions,
    getSessionById,
    updateSession,
  };
};

export const sessionService = createSessionService();
export default sessionService;
