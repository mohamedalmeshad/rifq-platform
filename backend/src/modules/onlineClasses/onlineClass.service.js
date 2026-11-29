import { OnlineClass } from './onlineClass.model.js';
import { Group } from '../groups/group.model.js';
import { Session } from '../sessions/session.model.js';
import { Teacher } from '../teachers/teacher.model.js';
import { Student } from '../students/student.model.js';
import { Parent } from '../parents/parent.model.js';
import { systemAuditService } from '../systemAudits/systemAudit.service.js';
import { parsePagination, buildPaginationMeta } from '../../common/utils/pagination.js';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../common/errors/index.js';

export const createOnlineClassService = ({
  OnlineClassModel = OnlineClass,
  GroupModel = Group,
  SessionModel = Session,
  TeacherModel = Teacher,
  StudentModel = Student,
  ParentModel = Parent,
  auditService = systemAuditService,
} = {}) => {
  const resolveTeacher = async (actor) => {
    const teacher = await TeacherModel.findOne({ userId: actor.userId })
      .select('_id branchId assignedGroupIds')
      .lean();
    if (!teacher) {
      throw new NotFoundError('Teacher profile not found', 'RESOURCE_NOT_FOUND');
    }
    return teacher;
  };

  const createOnlineClass = async ({ payload, actor, ipAddress }) => {
    const group = await GroupModel.findById(payload.groupId).lean();
    if (!group) {
      throw new NotFoundError('Target group was not found', 'RESOURCE_NOT_FOUND');
    }

    let teacherContext = null;
    if (actor.role === 'MANAGER') {
      if (String(group.branchId) !== String(actor.branchId)) {
        throw new ForbiddenError(
          'Cross-branch online class creation is prohibited',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
    } else if (actor.role === 'TEACHER') {
      teacherContext = await resolveTeacher(actor);
      const isAssigned =
        String(teacherContext.branchId) === String(group.branchId) &&
        (String(group.teacherId) === String(teacherContext._id) ||
          (teacherContext.assignedGroupIds || []).some(
            (gid) => String(gid) === String(group._id)
          ));
      if (!isAssigned) {
        throw new ForbiddenError(
          'Teacher is not assigned to this group',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
    }

    let existingSession = null;
    if (payload.sessionId) {
      existingSession = await SessionModel.findById(payload.sessionId);
      if (!existingSession) {
        throw new NotFoundError('Specified session was not found', 'RESOURCE_NOT_FOUND');
      }
      if (String(existingSession.groupId) !== String(group._id)) {
        throw new ValidationError(
          'Specified sessionId does not belong to the online class group',
          'VALIDATION_ERROR',
          [{ field: 'sessionId', issue: 'Session must belong to the same group' }]
        );
      }
    }

    const onlineClass = await OnlineClassModel.create({
      groupId: group._id,
      title: payload.title,
      meetingUrl: payload.meetingUrl,
      scheduledAt: payload.scheduledAt,
      createdBy: actor.userId,
    });

    let linkedSession = null;
    if (existingSession) {
      existingSession.onlineClassId = onlineClass._id;
      existingSession.type = 'ONLINE';
      await existingSession.save();
      linkedSession = existingSession;
    } else if (payload.createSession) {
      const sessionTeacherId = teacherContext?._id || group.teacherId;
      if (sessionTeacherId) {
        linkedSession = await SessionModel.create({
          groupId: group._id,
          teacherId: sessionTeacherId,
          date: payload.scheduledAt,
          type: 'ONLINE',
          onlineClassId: onlineClass._id,
          notes: payload.sessionNotes || payload.title,
        });
      }
    }

    await auditService.logAudit({
      action: `ONLINE_CLASS_CREATED:${onlineClass._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return {
      onlineClass,
      ...(linkedSession ? { session: linkedSession } : {}),
    };
  };

  const listOnlineClasses = async ({ actor, query = {} }) => {
    const defaultSort = query.upcoming ? 'scheduledAt' : '-scheduledAt';
    const { page, limit, skip, sort } = parsePagination({
      ...query,
      sort: query.sort || defaultSort,
    });

    const filter = {};
    let allowedGroupIds = null;

    if (actor.role === 'MANAGER') {
      const branchGroups = await GroupModel.find({ branchId: actor.branchId })
        .select('_id')
        .lean();
      allowedGroupIds = branchGroups.map((g) => String(g._id));
    } else if (actor.role === 'TEACHER') {
      const teacher = await resolveTeacher(actor);
      const teacherGroups = await GroupModel.find({
        branchId: teacher.branchId,
        $or: [
          { teacherId: teacher._id },
          ...(teacher.assignedGroupIds?.length > 0
            ? [{ _id: { $in: teacher.assignedGroupIds } }]
            : []),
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
      const studentGroups = await GroupModel.find({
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
      allowedGroupIds = studentGroups.map((g) => String(g._id));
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
      allowedGroupIds = childGroups.map((g) => String(g._id));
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

    if (query.upcoming === true) {
      filter.scheduledAt = { $gte: new Date() };
    }

    const [items, totalItems] = await Promise.all([
      OnlineClassModel.find(filter)
        .populate('groupId', 'name trackType branchId')
        .populate('createdBy', 'email role')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      OnlineClassModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    };
  };

  const assertMutationAccess = async (onlineClass, actor) => {
    const group = await GroupModel.findById(onlineClass.groupId).lean();
    if (!group) {
      throw new NotFoundError('Associated group not found', 'RESOURCE_NOT_FOUND');
    }

    if (actor.role === 'ADMIN') {
      return;
    }

    if (actor.role === 'MANAGER') {
      if (String(group.branchId) !== String(actor.branchId)) {
        throw new ForbiddenError(
          'Cross-branch online class modification is prohibited',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
      return;
    }

    if (actor.role === 'TEACHER') {
      if (String(onlineClass.createdBy) !== String(actor.userId)) {
        throw new ForbiddenError(
          'Only the creator teacher or branch manager can modify this online class',
          'RBAC_FORBIDDEN'
        );
      }
      return;
    }

    throw new ForbiddenError('Unauthorized role for online class modification', 'RBAC_FORBIDDEN');
  };

  const updateOnlineClass = async ({ onlineClassId, payload, actor, ipAddress }) => {
    const onlineClass = await OnlineClassModel.findById(onlineClassId);
    if (!onlineClass) {
      throw new NotFoundError('Online class not found', 'RESOURCE_NOT_FOUND');
    }

    await assertMutationAccess(onlineClass, actor);

    if (payload.title !== undefined) onlineClass.title = payload.title;
    if (payload.meetingUrl !== undefined) onlineClass.meetingUrl = payload.meetingUrl;
    if (payload.scheduledAt !== undefined) onlineClass.scheduledAt = payload.scheduledAt;

    await onlineClass.save();

    await auditService.logAudit({
      action: `ONLINE_CLASS_UPDATED:${onlineClass._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return onlineClass;
  };

  const deleteOnlineClass = async ({ onlineClassId, actor, ipAddress }) => {
    const onlineClass = await OnlineClassModel.findById(onlineClassId);
    if (!onlineClass) {
      throw new NotFoundError('Online class not found', 'RESOURCE_NOT_FOUND');
    }

    await assertMutationAccess(onlineClass, actor);

    await SessionModel.updateMany(
      { onlineClassId: onlineClass._id },
      { $set: { onlineClassId: null } }
    );
    await OnlineClassModel.deleteOne({ _id: onlineClass._id });

    await auditService.logAudit({
      action: `ONLINE_CLASS_DELETED:${onlineClass._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return { deletedId: onlineClass._id };
  };

  return {
    createOnlineClass,
    listOnlineClasses,
    updateOnlineClass,
    deleteOnlineClass,
  };
};

export const onlineClassService = createOnlineClassService();
export default onlineClassService;
