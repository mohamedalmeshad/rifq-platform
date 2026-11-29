import { Group } from './group.model.js';
import { Branch } from '../branches/branch.model.js';
import { Teacher } from '../teachers/teacher.model.js';
import { Student } from '../students/student.model.js';
import { systemAuditService } from '../systemAudits/systemAudit.service.js';
import { parsePagination, buildPaginationMeta } from '../../common/utils/pagination.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../common/errors/index.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeSlotKey = (slot) =>
  `${String(slot.day).trim().toLowerCase()}|${String(slot.time).trim().toLowerCase()}`;

export const createGroupService = ({
  GroupModel = Group,
  BranchModel = Branch,
  TeacherModel = Teacher,
  StudentModel = Student,
  auditService = systemAuditService,
} = {}) => {
  const validateTeacherInBranch = async (teacherId, branchId) => {
    const teacher = await TeacherModel.findById(teacherId).lean();
    if (!teacher) {
      throw new NotFoundError('Assigned teacher was not found', 'RESOURCE_NOT_FOUND');
    }
    if (String(teacher.branchId) !== String(branchId)) {
      throw new ForbiddenError(
        'Assigned teacher must belong to the same branch as the group',
        'SCOPE_BRANCH_ISOLATION'
      );
    }
    return teacher;
  };

  const assertNoTeacherScheduleConflict = async ({
    teacherId,
    schedule = [],
    status = 'ACTIVE',
    excludeGroupId = null,
  }) => {
    if (!teacherId || status !== 'ACTIVE' || !Array.isArray(schedule) || schedule.length === 0) {
      return;
    }

    const incomingSlotMap = new Map();
    for (const slot of schedule) {
      const key = normalizeSlotKey(slot);
      if (incomingSlotMap.has(key)) {
        throw new ValidationError(
          `Duplicate schedule slot (${slot.day} at ${slot.time}) within the same group`,
          'VALIDATION_ERROR',
          [{ field: 'schedule', issue: `Duplicate slot: ${slot.day} ${slot.time}` }]
        );
      }
      incomingSlotMap.set(key, slot);
    }

    const query = {
      teacherId,
      status: 'ACTIVE',
      ...(excludeGroupId ? { _id: { $ne: excludeGroupId } } : {}),
    };

    const existingActiveGroups = await GroupModel.find(query)
      .select('_id name schedule')
      .lean();

    for (const otherGroup of existingActiveGroups) {
      for (const existingSlot of otherGroup.schedule || []) {
        const key = normalizeSlotKey(existingSlot);
        if (incomingSlotMap.has(key)) {
          throw new ConflictError(
            `Teacher has an overlapping schedule conflict on ${existingSlot.day} at ${existingSlot.time} with active group "${otherGroup.name}"`,
            'DUPLICATE_RESOURCE',
            [
              {
                field: 'schedule',
                issue: `Overlaps with group "${otherGroup.name}" (${existingSlot.day} ${existingSlot.time})`,
              },
            ]
          );
        }
      }
    }
  };

  const createGroup = async ({ payload, actor, ipAddress }) => {
    let targetBranchId = payload.branchId ?? null;

    if (actor.role === 'MANAGER') {
      if (!actor.branchId) {
        throw new ForbiddenError('Manager has no assigned branch scope', 'SCOPE_BRANCH_ISOLATION');
      }
      if (targetBranchId && String(targetBranchId) !== String(actor.branchId)) {
        throw new ForbiddenError(
          'Cross-branch group creation is strictly prohibited',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
      targetBranchId = actor.branchId;
    }

    if (!targetBranchId) {
      throw new ValidationError('branchId is required to create a group', 'VALIDATION_ERROR', [
        { field: 'branchId', issue: 'Must specify a valid branchId' },
      ]);
    }

    const branch = await BranchModel.findById(targetBranchId).lean();
    if (!branch) {
      throw new NotFoundError('Target branch was not found', 'RESOURCE_NOT_FOUND');
    }

    const duplicateName = await GroupModel.findOne({
      branchId: targetBranchId,
      name: payload.name,
    }).lean();
    if (duplicateName) {
      throw new ConflictError(
        'A group with this name already exists in this branch',
        'DUPLICATE_RESOURCE',
        [{ field: 'name', issue: 'Group name must be unique within the branch' }]
      );
    }

    const teacherId = payload.teacherId ?? null;
    if (teacherId) {
      await validateTeacherInBranch(teacherId, targetBranchId);
      await assertNoTeacherScheduleConflict({
        teacherId,
        schedule: payload.schedule,
        status: payload.status ?? 'ACTIVE',
      });
    }

    const group = await GroupModel.create({
      name: payload.name,
      branchId: targetBranchId,
      teacherId,
      trackType: payload.trackType ?? 'QURAN_MEMORIZATION',
      subject: payload.subject ?? '',
      curriculumDescription: payload.curriculumDescription ?? '',
      schedule: payload.schedule ?? [],
      level: payload.level ?? '',
      status: payload.status ?? 'ACTIVE',
      studentIds: [],
    });

    if (teacherId) {
      await TeacherModel.updateOne(
        { _id: teacherId },
        { $addToSet: { assignedGroupIds: group._id } }
      );
    }

    await auditService.logAudit({
      action: `GROUP_CREATED:${group._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return group;
  };

  const listGroups = async ({ actor, query = {} }) => {
    const { page, limit, skip, sort } = parsePagination(query);
    const filter = {};

    if (actor.role === 'MANAGER') {
      if (!actor.branchId) {
        throw new ForbiddenError('Manager has no assigned branch scope', 'SCOPE_BRANCH_ISOLATION');
      }
      if (query.branchId && String(query.branchId) !== String(actor.branchId)) {
        throw new ForbiddenError('Cross-branch access is strictly prohibited', 'SCOPE_BRANCH_ISOLATION');
      }
      filter.branchId = actor.branchId;
    } else if (actor.role === 'TEACHER') {
      const teacher = await TeacherModel.findOne({ userId: actor.userId })
        .select('_id branchId assignedGroupIds')
        .lean();
      if (!teacher) {
        return {
          items: [],
          pagination: buildPaginationMeta({ page, limit, totalItems: 0 }),
        };
      }
      filter.branchId = teacher.branchId;
      filter.$or = [
        { teacherId: teacher._id },
        ...(teacher.assignedGroupIds?.length > 0 ? [{ _id: { $in: teacher.assignedGroupIds } }] : []),
      ];
    } else if (actor.role === 'STUDENT') {
      const student = await StudentModel.findOne({ userId: actor.userId })
        .select('_id branchId primaryGroupId secondaryGroupIds')
        .lean();
      if (!student) {
        return {
          items: [],
          pagination: buildPaginationMeta({ page, limit, totalItems: 0 }),
        };
      }
      const enrolledIds = [
        ...(student.primaryGroupId ? [student.primaryGroupId] : []),
        ...(student.secondaryGroupIds || []),
      ];
      filter.branchId = student.branchId;
      filter.$or = [
        { studentIds: student._id },
        ...(enrolledIds.length > 0 ? [{ _id: { $in: enrolledIds } }] : []),
      ];
    } else if (query.branchId) {
      filter.branchId = query.branchId;
    }

    if (query.trackType) filter.trackType = query.trackType;
    if (query.status) filter.status = query.status;
    if (query.teacherId && actor.role !== 'TEACHER') filter.teacherId = query.teacherId;
    if (query.search) {
      filter.name = { $regex: escapeRegex(query.search), $options: 'i' };
    }

    const [items, totalItems] = await Promise.all([
      GroupModel.find(filter)
        .populate('teacherId', 'fullName branchId')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      GroupModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    };
  };

  const getGroupById = async ({ groupId, actor }) => {
    const group = await GroupModel.findById(groupId)
      .populate('teacherId', 'fullName branchId')
      .populate('studentIds', 'fullName status isIndependent')
      .lean();

    if (!group) {
      throw new NotFoundError('Group not found', 'RESOURCE_NOT_FOUND');
    }

    if (actor.role === 'MANAGER') {
      if (String(group.branchId) !== String(actor.branchId)) {
        throw new ForbiddenError('Cross-branch group access is prohibited', 'SCOPE_BRANCH_ISOLATION');
      }
    } else if (actor.role === 'TEACHER') {
      const teacher = await TeacherModel.findOne({ userId: actor.userId })
        .select('_id branchId assignedGroupIds')
        .lean();
      const groupTeacherId = group.teacherId?._id || group.teacherId;
      const isAssigned =
        teacher &&
        String(teacher.branchId) === String(group.branchId) &&
        (String(groupTeacherId) === String(teacher._id) ||
          (teacher.assignedGroupIds || []).some((gid) => String(gid) === String(group._id)));

      if (!isAssigned) {
        throw new ForbiddenError('Teacher is not assigned to this group', 'SCOPE_BRANCH_ISOLATION');
      }
    } else if (actor.role === 'STUDENT') {
      const student = await StudentModel.findOne({ userId: actor.userId })
        .select('_id primaryGroupId secondaryGroupIds')
        .lean();
      const isEnrolled =
        student &&
        (String(student.primaryGroupId) === String(group._id) ||
          (student.secondaryGroupIds || []).some((gid) => String(gid) === String(group._id)) ||
          (group.studentIds || []).some((s) => String(s?._id || s) === String(student._id)));

      if (!isEnrolled) {
        throw new ForbiddenError('Student is not enrolled in this group', 'RBAC_FORBIDDEN');
      }
    }

    return group;
  };

  const updateGroup = async ({ groupId, payload, actor, ipAddress }) => {
    const group = await GroupModel.findById(groupId);
    if (!group) {
      throw new NotFoundError('Group not found', 'RESOURCE_NOT_FOUND');
    }

    if (actor.role === 'MANAGER' && String(group.branchId) !== String(actor.branchId)) {
      throw new ForbiddenError('Cross-branch group update is prohibited', 'SCOPE_BRANCH_ISOLATION');
    }

    if (payload.name && payload.name !== group.name) {
      const duplicate = await GroupModel.findOne({
        branchId: group.branchId,
        name: payload.name,
        _id: { $ne: group._id },
      }).lean();
      if (duplicate) {
        throw new ConflictError(
          'A group with this name already exists in this branch',
          'DUPLICATE_RESOURCE',
          [{ field: 'name', issue: 'Group name must be unique within the branch' }]
        );
      }
      group.name = payload.name;
    }

    const previousTeacherId = group.teacherId ? String(group.teacherId) : null;
    const nextTeacherId =
      payload.teacherId !== undefined ? payload.teacherId : group.teacherId;
    const nextSchedule =
      payload.schedule !== undefined ? payload.schedule : group.schedule;
    const nextStatus = payload.status !== undefined ? payload.status : group.status;

    if (nextTeacherId) {
      await validateTeacherInBranch(nextTeacherId, group.branchId);
    }

    if (
      payload.teacherId !== undefined ||
      payload.schedule !== undefined ||
      payload.status !== undefined
    ) {
      await assertNoTeacherScheduleConflict({
        teacherId: nextTeacherId,
        schedule: nextSchedule,
        status: nextStatus,
        excludeGroupId: group._id,
      });
    }

    if (payload.teacherId !== undefined) group.teacherId = nextTeacherId;
    if (payload.trackType !== undefined) group.trackType = payload.trackType;
    if (payload.subject !== undefined) group.subject = payload.subject;
    if (payload.curriculumDescription !== undefined) {
      group.curriculumDescription = payload.curriculumDescription;
    }
    if (payload.schedule !== undefined) group.schedule = payload.schedule;
    if (payload.level !== undefined) group.level = payload.level;
    if (payload.status !== undefined) group.status = payload.status;

    await group.save();

    const currentTeacherId = group.teacherId ? String(group.teacherId) : null;
    if (previousTeacherId !== currentTeacherId) {
      const syncTasks = [];
      if (previousTeacherId) {
        syncTasks.push(
          TeacherModel.updateOne(
            { _id: previousTeacherId },
            { $pull: { assignedGroupIds: group._id } }
          )
        );
      }
      if (currentTeacherId) {
        syncTasks.push(
          TeacherModel.updateOne(
            { _id: currentTeacherId },
            { $addToSet: { assignedGroupIds: group._id } }
          )
        );
      }
      await Promise.all(syncTasks);
    }

    await auditService.logAudit({
      action: `GROUP_UPDATED:${group._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return group;
  };

  const enrollStudent = async ({ groupId, studentId, actor, ipAddress }) => {
    const [group, student] = await Promise.all([
      GroupModel.findById(groupId).lean(),
      StudentModel.findById(studentId).lean(),
    ]);

    if (!group) {
      throw new NotFoundError('Group not found', 'RESOURCE_NOT_FOUND');
    }
    if (!student) {
      throw new NotFoundError('Student profile not found', 'RESOURCE_NOT_FOUND');
    }

    if (actor.role === 'MANAGER' && String(group.branchId) !== String(actor.branchId)) {
      throw new ForbiddenError('Cross-branch group enrollment is prohibited', 'SCOPE_BRANCH_ISOLATION');
    }

    if (String(student.branchId) !== String(group.branchId)) {
      throw new ForbiddenError(
        'Cannot enroll a student from a different branch into this group',
        'SCOPE_BRANCH_ISOLATION'
      );
    }

    const assignAsPrimary =
      group.trackType === 'QURAN_MEMORIZATION' && !student.primaryGroupId;
    const isAlreadyPrimary =
      student.primaryGroupId && String(student.primaryGroupId) === String(group._id);

    const studentUpdate = assignAsPrimary
      ? {
          $set: { primaryGroupId: group._id },
          $pull: { secondaryGroupIds: group._id },
        }
      : isAlreadyPrimary
      ? {}
      : { $addToSet: { secondaryGroupIds: group._id } };

    const [updatedGroup, updatedStudent] = await Promise.all([
      GroupModel.findByIdAndUpdate(
        group._id,
        { $addToSet: { studentIds: student._id } },
        { new: true }
      ).lean(),
      Object.keys(studentUpdate).length > 0
        ? StudentModel.findByIdAndUpdate(student._id, studentUpdate, { new: true }).lean()
        : Promise.resolve(student),
    ]);

    await auditService.logAudit({
      action: `GROUP_STUDENT_ENROLLED:${group._id}:${student._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return {
      group: updatedGroup,
      student: updatedStudent,
    };
  };

  const removeStudent = async ({ groupId, studentId, actor, ipAddress }) => {
    const [group, student] = await Promise.all([
      GroupModel.findById(groupId).lean(),
      StudentModel.findById(studentId).lean(),
    ]);

    if (!group) {
      throw new NotFoundError('Group not found', 'RESOURCE_NOT_FOUND');
    }
    if (!student) {
      throw new NotFoundError('Student profile not found', 'RESOURCE_NOT_FOUND');
    }

    if (actor.role === 'MANAGER' && String(group.branchId) !== String(actor.branchId)) {
      throw new ForbiddenError('Cross-branch group update is prohibited', 'SCOPE_BRANCH_ISOLATION');
    }

    const studentUpdate = {
      $pull: { secondaryGroupIds: group._id },
    };
    if (student.primaryGroupId && String(student.primaryGroupId) === String(group._id)) {
      studentUpdate.$set = { primaryGroupId: null };
    }

    const [updatedGroup, updatedStudent] = await Promise.all([
      GroupModel.findByIdAndUpdate(
        group._id,
        { $pull: { studentIds: student._id } },
        { new: true }
      ).lean(),
      StudentModel.findByIdAndUpdate(student._id, studentUpdate, { new: true }).lean(),
    ]);

    await auditService.logAudit({
      action: `GROUP_STUDENT_REMOVED:${group._id}:${student._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return {
      group: updatedGroup,
      student: updatedStudent,
    };
  };

  return {
    createGroup,
    listGroups,
    getGroupById,
    updateGroup,
    enrollStudent,
    removeStudent,
  };
};

export const groupService = createGroupService();
export default groupService;
