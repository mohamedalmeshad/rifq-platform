import { RevisionPlan } from './revisionPlan.model.js';
import { QuranProgress } from '../quranProgress/quranProgress.model.js';
import { Student } from '../students/student.model.js';
import { Teacher } from '../teachers/teacher.model.js';
import { Group } from '../groups/group.model.js';
import { Parent } from '../parents/parent.model.js';
import { systemAuditService } from '../systemAudits/systemAudit.service.js';
import { notificationService } from '../notifications/notification.service.js';
import { calculateRpiItems } from './rpiCalculator.js';
import { validateAyahRange } from '../../common/utils/quranMetadata.js';
import { parsePagination, buildPaginationMeta } from '../../common/utils/pagination.js';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../common/errors/index.js';

export const ALLOWED_STATUS_TRANSITIONS = Object.freeze({
  DRAFT: ['APPROVED', 'CANCELLED'],
  APPROVED: ['ACTIVE'],
  ACTIVE: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
});

export const createRevisionPlanService = ({
  RevisionPlanModel = RevisionPlan,
  QuranProgressModel = QuranProgress,
  StudentModel = Student,
  TeacherModel = Teacher,
  GroupModel = Group,
  ParentModel = Parent,
  auditService = systemAuditService,
  notifyService = notificationService,
  rpiCalculator = calculateRpiItems,
} = {}) => {
  const assertTeacherOrManagerScope = async (student, actor) => {
    if (actor.role === 'ADMIN') {
      return null;
    }

    if (actor.role === 'MANAGER') {
      if (String(student.branchId) !== String(actor.branchId)) {
        throw new ForbiddenError(
          'Cross-branch revision plan access is strictly prohibited',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
      return null;
    }

    if (actor.role === 'TEACHER') {
      const teacher = await TeacherModel.findOne({ userId: actor.userId })
        .select('_id branchId assignedGroupIds')
        .lean();

      if (!teacher || String(teacher.branchId) !== String(student.branchId)) {
        throw new ForbiddenError(
          'Cross-branch revision plan access is strictly prohibited',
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

      const sharesGroup =
        studentGroupIds.some((gid) => assignedGroupIds.has(gid)) ||
        assignedGroups.some((g) =>
          (g.studentIds || []).some((sid) => String(sid) === String(student._id))
        );

      if (!sharesGroup) {
        throw new ForbiddenError(
          'Teacher is not assigned to any group containing this student',
          'SCOPE_BRANCH_ISOLATION'
        );
      }

      return teacher;
    }

    throw new ForbiddenError('Unauthorized role for revision plan management', 'RBAC_FORBIDDEN');
  };

  const assertStudentReadScope = async (student, actor) => {
    if (actor.role === 'ADMIN' || actor.role === 'MANAGER' || actor.role === 'TEACHER') {
      await assertTeacherOrManagerScope(student, actor);
      return;
    }

    if (actor.role === 'STUDENT') {
      if (String(student.userId) !== String(actor.userId)) {
        throw new ForbiddenError('Students can only view their own revision plans', 'RBAC_FORBIDDEN');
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
          'Parents can only view revision plans for linked children',
          'RBAC_FORBIDDEN'
        );
      }
      return;
    }

    throw new ForbiddenError('Unauthorized role', 'RBAC_FORBIDDEN');
  };

  const generateRevisionPlan = async ({ payload, actor, ipAddress }) => {
    const student = await StudentModel.findById(payload.studentId).lean();
    if (!student) {
      throw new NotFoundError('Student profile not found', 'RESOURCE_NOT_FOUND');
    }

    await assertTeacherOrManagerScope(student, actor);

    const progressRecords = await QuranProgressModel.find({
      studentId: student._id,
      verificationStatus: 'VERIFIED',
    })
      .select('surah startAyah endAyah score tajweedScore mistakeCount verificationStatus createdAt updatedAt')
      .lean();

    const rpiItems = rpiCalculator(progressRecords, { maxItems: payload.maxItems ?? 5 });

    const persistedItems = rpiItems.map((item) => ({
      surah: item.surah,
      startAyah: item.startAyah,
      endAyah: item.endAyah,
      priorityIndex: item.priorityIndex,
      isCompleted: false,
    }));

    const plan = await RevisionPlanModel.create({
      studentId: student._id,
      status: 'DRAFT',
      items: persistedItems,
      approvedBy: null,
      approvedAt: null,
    });

    await auditService.logAudit({
      action: `REVISION_PLAN_GENERATED:${plan._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return {
      plan,
      rpiBreakdown: rpiItems,
    };
  };

  const listStudentRevisionPlans = async ({ studentId, actor, query = {} }) => {
    const student = await StudentModel.findById(studentId).lean();
    if (!student) {
      throw new NotFoundError('Student profile not found', 'RESOURCE_NOT_FOUND');
    }

    await assertStudentReadScope(student, actor);

    const { page, limit, skip, sort } = parsePagination(query);
    const filter = { studentId: student._id };
    const hideDrafts = actor.role === 'STUDENT' || actor.role === 'PARENT';

    if (hideDrafts) {
      if (query.status === 'DRAFT') {
        return {
          items: [],
          pagination: buildPaginationMeta({ page, limit, totalItems: 0 }),
        };
      }
      filter.status = query.status ? query.status : { $ne: 'DRAFT' };
    } else if (query.status) {
      filter.status = query.status;
    }

    const [items, totalItems] = await Promise.all([
      RevisionPlanModel.find(filter)
        .populate('approvedBy', 'fullName')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      RevisionPlanModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    };
  };

  const updateDraftPlan = async ({ planId, payload, actor, ipAddress }) => {
    const plan = await RevisionPlanModel.findById(planId);
    if (!plan) {
      throw new NotFoundError('Revision plan not found', 'RESOURCE_NOT_FOUND');
    }

    const student = await StudentModel.findById(plan.studentId).lean();
    if (!student) {
      throw new NotFoundError('Associated student not found', 'RESOURCE_NOT_FOUND');
    }

    await assertTeacherOrManagerScope(student, actor);

    if (plan.status === 'COMPLETED' || plan.status === 'CANCELLED') {
      throw new ValidationError(
        `Revision plan is ${plan.status} and cannot be modified`,
        'REVISION_PLAN_IMMUTABLE'
      );
    }

    if (plan.status !== 'DRAFT') {
      throw new ValidationError(
        'Revision plan items can only be edited while status is DRAFT',
        'VALIDATION_ERROR',
        [{ field: 'status', issue: `Current status is ${plan.status}; must be DRAFT` }]
      );
    }

    const validatedItems = payload.items.map((item) => {
      const range = validateAyahRange(item.surah, item.startAyah, item.endAyah);
      return {
        surah: range.surah,
        startAyah: range.startAyah,
        endAyah: range.endAyah,
        priorityIndex: item.priorityIndex ?? 0,
        isCompleted: Boolean(item.isCompleted),
      };
    });

    plan.items = validatedItems;
    await plan.save();

    await auditService.logAudit({
      action: `REVISION_PLAN_UPDATED:${plan._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return plan;
  };

  const transitionPlanStatus = async ({ planId, targetStatus, actor, ipAddress }) => {
    const plan = await RevisionPlanModel.findById(planId);
    if (!plan) {
      throw new NotFoundError('Revision plan not found', 'RESOURCE_NOT_FOUND');
    }

    const student = await StudentModel.findById(plan.studentId).lean();
    if (!student) {
      throw new NotFoundError('Associated student not found', 'RESOURCE_NOT_FOUND');
    }

    const teacher = await assertTeacherOrManagerScope(student, actor);

    const currentStatus = plan.status;
    if (currentStatus === 'COMPLETED' || currentStatus === 'CANCELLED') {
      throw new ValidationError(
        `Revision plan is ${currentStatus} and immutable`,
        'REVISION_PLAN_IMMUTABLE'
      );
    }

    const allowedTargets = ALLOWED_STATUS_TRANSITIONS[currentStatus] || [];
    if (!allowedTargets.includes(targetStatus)) {
      throw new ValidationError(
        `Invalid status transition from ${currentStatus} to ${targetStatus}`,
        'VALIDATION_ERROR',
        [
          {
            field: 'status',
            issue: `Allowed transitions from ${currentStatus}: ${allowedTargets.join(', ')}`,
          },
        ]
      );
    }

    if (currentStatus === 'DRAFT' && targetStatus === 'APPROVED') {
      plan.approvedBy = teacher?._id ?? null;
      plan.approvedAt = new Date();
    }

    if (currentStatus === 'APPROVED' && targetStatus === 'ACTIVE') {
      await RevisionPlanModel.updateMany(
        {
          studentId: plan.studentId,
          status: 'ACTIVE',
          _id: { $ne: plan._id },
        },
        { $set: { status: 'COMPLETED' } }
      );
    }

    plan.status = targetStatus;
    await plan.save();

    if (targetStatus === 'ACTIVE' && notifyService?.notifyStudentContext) {
      await notifyService.notifyStudentContext({
        studentId: student._id,
        title: 'New Active Revision Plan',
        message: `A new Quran revision plan with ${plan.items.length} prioritized items is now active.`,
      });
    }

    await auditService.logAudit({
      action: `REVISION_PLAN_STATUS_${targetStatus}:${plan._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return plan;
  };

  const togglePlanItem = async ({ planId, itemId, actor, ipAddress }) => {
    const plan = await RevisionPlanModel.findById(planId);
    if (!plan) {
      throw new NotFoundError('Revision plan not found', 'RESOURCE_NOT_FOUND');
    }

    const student = await StudentModel.findById(plan.studentId).lean();
    if (!student) {
      throw new NotFoundError('Associated student not found', 'RESOURCE_NOT_FOUND');
    }

    if (actor.role === 'STUDENT') {
      if (String(student.userId) !== String(actor.userId)) {
        throw new ForbiddenError(
          'Students can only toggle items on their own revision plan',
          'RBAC_FORBIDDEN'
        );
      }
    } else if (actor.role === 'TEACHER') {
      await assertTeacherOrManagerScope(student, actor);
    } else {
      throw new ForbiddenError(
        'Only the assigned teacher or student can toggle revision items',
        'RBAC_FORBIDDEN'
      );
    }

    if (plan.status === 'COMPLETED' || plan.status === 'CANCELLED') {
      throw new ValidationError(
        `Revision plan is ${plan.status} and cannot be modified`,
        'REVISION_PLAN_IMMUTABLE'
      );
    }

    if (plan.status !== 'ACTIVE') {
      throw new ValidationError(
        'Revision items can only be toggled on an ACTIVE revision plan',
        'VALIDATION_ERROR',
        [{ field: 'status', issue: `Plan status is ${plan.status}; must be ACTIVE` }]
      );
    }

    const targetItem = plan.items.find((item) => String(item._id) === String(itemId));
    if (!targetItem) {
      throw new NotFoundError('Revision plan item not found', 'RESOURCE_NOT_FOUND');
    }

    targetItem.isCompleted = !targetItem.isCompleted;

    const allCompleted =
      plan.items.length > 0 && plan.items.every((item) => item.isCompleted === true);
    if (allCompleted) {
      plan.status = 'COMPLETED';
    }

    await plan.save();

    await auditService.logAudit({
      action: `REVISION_PLAN_ITEM_TOGGLED:${plan._id}:${itemId}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return plan;
  };

  return {
    generateRevisionPlan,
    listStudentRevisionPlans,
    updateDraftPlan,
    transitionPlanStatus,
    togglePlanItem,
  };
};

export const revisionPlanService = createRevisionPlanService();
export default revisionPlanService;
