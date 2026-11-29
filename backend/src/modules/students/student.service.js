import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../../config/env.js';
import { Student } from './student.model.js';
import { User } from '../users/user.model.js';
import { Branch } from '../branches/branch.model.js';
import { Parent } from '../parents/parent.model.js';
import { Teacher } from '../teachers/teacher.model.js';
import { Group } from '../groups/group.model.js';
import { systemAuditService } from '../systemAudits/systemAudit.service.js';
import { evaluateStudentIndependence } from '../../common/utils/ageHelper.js';
import { parsePagination, buildPaginationMeta } from '../../common/utils/pagination.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../common/errors/index.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const deduplicateIds = (ids = []) => [...new Set(ids.map((id) => String(id)))];
const generateTemporaryPassword = () => `Rifq#${crypto.randomBytes(4).toString('hex')}`;

export const createStudentService = ({
  StudentModel = Student,
  UserModel = User,
  BranchModel = Branch,
  ParentModel = Parent,
  TeacherModel = Teacher,
  GroupModel = Group,
  auditService = systemAuditService,
} = {}) => {
  const validateParentsExist = async (parentIds) => {
    const uniqueParentIds = deduplicateIds(parentIds);
    if (uniqueParentIds.length === 0) {
      return [];
    }

    const foundParents = await ParentModel.find({ _id: { $in: uniqueParentIds } })
      .select('_id')
      .lean();

    if (foundParents.length !== uniqueParentIds.length) {
      throw new ValidationError(
        'One or more supplied parentIds do not reference valid Parent profiles',
        'STUDENT_GUARDIAN_REQUIRED',
        [{ field: 'parentIds', issue: 'All provided parentIds must exist' }]
      );
    }

    return uniqueParentIds;
  };

  const validateGroupsInBranch = async (groupIds, branchId) => {
    const uniqueGroupIds = deduplicateIds(groupIds.filter(Boolean));
    if (uniqueGroupIds.length === 0) {
      return [];
    }

    const groups = await GroupModel.find({ _id: { $in: uniqueGroupIds } })
      .select('_id branchId')
      .lean();

    if (groups.length !== uniqueGroupIds.length) {
      throw new NotFoundError('One or more specified groups were not found', 'RESOURCE_NOT_FOUND');
    }

    const crossBranch = groups.find((g) => String(g.branchId) !== String(branchId));
    if (crossBranch) {
      throw new ForbiddenError(
        'Cannot assign student to a group outside the student branch',
        'SCOPE_BRANCH_ISOLATION'
      );
    }

    return uniqueGroupIds;
  };

  const createStudent = async ({ payload, actor, ipAddress }) => {
    let targetBranchId = payload.branchId ?? null;

    if (actor.role === 'MANAGER') {
      if (!actor.branchId) {
        throw new ForbiddenError('Manager has no assigned branch scope', 'SCOPE_BRANCH_ISOLATION');
      }
      if (targetBranchId && String(targetBranchId) !== String(actor.branchId)) {
        throw new ForbiddenError(
          'Cross-branch student enrollment is strictly prohibited',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
      targetBranchId = actor.branchId;
    }

    if (!targetBranchId) {
      throw new ValidationError('branchId is required for student enrollment', 'VALIDATION_ERROR', [
        { field: 'branchId', issue: 'Must specify a valid branchId' },
      ]);
    }

    const branch = await BranchModel.findById(targetBranchId).lean();
    if (!branch) {
      throw new NotFoundError('Target branch was not found', 'RESOURCE_NOT_FOUND');
    }

    const { isIndependent } = evaluateStudentIndependence(payload.dateOfBirth);
    const uniqueParentIds = deduplicateIds(payload.parentIds || []);

    if (!isIndependent && uniqueParentIds.length === 0) {
      throw new ValidationError(
        'Students under 18 require at least one valid guardian in parentIds',
        'STUDENT_GUARDIAN_REQUIRED',
        [{ field: 'parentIds', issue: 'At least one valid parentId is required for minor students' }]
      );
    }

    await validateParentsExist(uniqueParentIds);

    const primaryGroupId = payload.primaryGroupId || null;
    const secondaryGroupIds = deduplicateIds(payload.secondaryGroupIds || []).filter(
      (gid) => gid !== (primaryGroupId ? String(primaryGroupId) : null)
    );
    const allGroupIds = await validateGroupsInBranch(
      [primaryGroupId, ...secondaryGroupIds],
      targetBranchId
    );

    const existingUser = await UserModel.findOne({ email: payload.email }).lean();
    if (existingUser) {
      throw new ConflictError('A user with this email already exists', 'DUPLICATE_RESOURCE', [
        { field: 'email', issue: 'Email address is already registered' },
      ]);
    }

    const temporaryPassword = payload.password ? null : generateTemporaryPassword();
    const plainPassword = payload.password || temporaryPassword;
    const passwordHash = await bcrypt.hash(plainPassword, env.BCRYPT_SALT_ROUNDS);

    const user = await UserModel.create({
      email: payload.email,
      passwordHash,
      role: 'STUDENT',
      branchId: targetBranchId,
      academyId: actor.academyId ?? null,
      status: 'ACTIVE',
    });

    let student;
    try {
      student = await StudentModel.create({
        userId: user._id,
        fullName: payload.fullName,
        dateOfBirth: payload.dateOfBirth,
        isIndependent,
        branchId: targetBranchId,
        primaryGroupId,
        secondaryGroupIds,
        parentIds: uniqueParentIds,
        guardianContact: payload.guardianContact,
        status: 'ACTIVE',
      });
    } catch (err) {
      await UserModel.deleteOne({ _id: user._id });
      throw err;
    }

    const syncTasks = [];
    if (uniqueParentIds.length > 0) {
      syncTasks.push(
        ParentModel.updateMany(
          { _id: { $in: uniqueParentIds } },
          { $addToSet: { studentIds: student._id } }
        )
      );
    }
    if (allGroupIds.length > 0) {
      syncTasks.push(
        GroupModel.updateMany(
          { _id: { $in: allGroupIds } },
          { $addToSet: { studentIds: student._id } }
        )
      );
    }
    await Promise.all(syncTasks);

    await auditService.logAudit({
      action: `STUDENT_ENROLLED:${student._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return {
      student,
      ...(temporaryPassword ? { temporaryPassword } : {}),
    };
  };

  const listStudents = async ({ actor, query = {} }) => {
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
        .select('branchId assignedGroupIds')
        .lean();
      if (!teacher || !teacher.assignedGroupIds || teacher.assignedGroupIds.length === 0) {
        return {
          items: [],
          pagination: buildPaginationMeta({ page, limit, totalItems: 0 }),
        };
      }

      const assignedIds = teacher.assignedGroupIds.map((id) => String(id));
      if (query.groupId && !assignedIds.includes(String(query.groupId))) {
        throw new ForbiddenError(
          'Teacher is not assigned to the requested group',
          'SCOPE_BRANCH_ISOLATION'
        );
      }

      filter.branchId = teacher.branchId;
      const scopedGroupIds = query.groupId ? [query.groupId] : teacher.assignedGroupIds;
      filter.$or = [
        { primaryGroupId: { $in: scopedGroupIds } },
        { secondaryGroupIds: { $in: scopedGroupIds } },
      ];
    } else if (query.branchId) {
      filter.branchId = query.branchId;
    }

    if (query.groupId && actor.role !== 'TEACHER') {
      filter.$or = [{ primaryGroupId: query.groupId }, { secondaryGroupIds: query.groupId }];
    }

    if (query.status) {
      filter.status = query.status;
    }

    if (query.search) {
      filter.fullName = { $regex: escapeRegex(query.search), $options: 'i' };
    }

    const [items, totalItems] = await Promise.all([
      StudentModel.find(filter)
        .populate('primaryGroupId', 'name trackType')
        .populate('parentIds', 'fullName phone')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      StudentModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    };
  };

  const getStudentById = async ({ studentId, actor }) => {
    const student = await StudentModel.findById(studentId)
      .populate('primaryGroupId', 'name trackType')
      .populate('secondaryGroupIds', 'name trackType')
      .populate('parentIds', 'fullName phone')
      .lean();

    if (!student) {
      throw new NotFoundError('Student profile not found', 'RESOURCE_NOT_FOUND');
    }

    if (actor.role === 'MANAGER') {
      if (String(student.branchId) !== String(actor.branchId)) {
        throw new ForbiddenError(
          'Cross-branch student access is strictly prohibited',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
    } else if (actor.role === 'TEACHER') {
      const teacher = await TeacherModel.findOne({ userId: actor.userId })
        .select('branchId assignedGroupIds')
        .lean();

      const assignedSet = new Set((teacher?.assignedGroupIds || []).map((id) => String(id)));
      const studentGroupIds = [
        student.primaryGroupId?._id || student.primaryGroupId,
        ...(student.secondaryGroupIds || []).map((g) => g?._id || g),
      ]
        .filter(Boolean)
        .map((id) => String(id));

      const sharesGroup = studentGroupIds.some((gid) => assignedSet.has(gid));
      if (!teacher || String(teacher.branchId) !== String(student.branchId) || !sharesGroup) {
        throw new ForbiddenError(
          'Teacher can only view students enrolled in their assigned groups',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
    } else if (actor.role === 'STUDENT') {
      if (String(student.userId) !== String(actor.userId)) {
        throw new ForbiddenError('Students can only view their own profile', 'RBAC_FORBIDDEN');
      }
    } else if (actor.role === 'PARENT') {
      const parent = await ParentModel.findOne({ userId: actor.userId })
        .select('_id studentIds')
        .lean();

      const linkedToStudent =
        parent &&
        ((parent.studentIds || []).some((sid) => String(sid) === String(student._id)) ||
          (student.parentIds || []).some((p) => String(p?._id || p) === String(parent._id)));

      if (!linkedToStudent) {
        throw new ForbiddenError(
          'Parents can only access profiles of their linked children',
          'RBAC_FORBIDDEN'
        );
      }
    }

    return student;
  };

  const updateStudent = async ({ studentId, payload, actor, ipAddress }) => {
    const student = await StudentModel.findById(studentId);
    if (!student) {
      throw new NotFoundError('Student profile not found', 'RESOURCE_NOT_FOUND');
    }

    if (actor.role === 'MANAGER' && String(student.branchId) !== String(actor.branchId)) {
      throw new ForbiddenError(
        'Cross-branch student update is strictly prohibited',
        'SCOPE_BRANCH_ISOLATION'
      );
    }

    const effectiveDob = payload.dateOfBirth ?? student.dateOfBirth;
    const { isIndependent } = evaluateStudentIndependence(effectiveDob);

    const previousParentIds = deduplicateIds(student.parentIds || []);
    const effectiveParentIds =
      payload.parentIds !== undefined ? deduplicateIds(payload.parentIds) : previousParentIds;

    if (!isIndependent && effectiveParentIds.length === 0) {
      throw new ValidationError(
        'Students under 18 must retain at least one linked guardian in parentIds',
        'STUDENT_GUARDIAN_REQUIRED',
        [{ field: 'parentIds', issue: 'At least one valid parentId is required for minor students' }]
      );
    }

    if (payload.parentIds !== undefined) {
      await validateParentsExist(effectiveParentIds);
    }

    const previousGroupIds = deduplicateIds([
      ...(student.primaryGroupId ? [student.primaryGroupId] : []),
      ...(student.secondaryGroupIds || []),
    ]);

    const nextPrimaryGroupId =
      payload.primaryGroupId !== undefined ? payload.primaryGroupId : student.primaryGroupId;
    const nextSecondaryGroupIds = (
      payload.secondaryGroupIds !== undefined
        ? deduplicateIds(payload.secondaryGroupIds)
        : deduplicateIds(student.secondaryGroupIds || [])
    ).filter((gid) => gid !== (nextPrimaryGroupId ? String(nextPrimaryGroupId) : null));

    const nextGroupIds = deduplicateIds([
      ...(nextPrimaryGroupId ? [nextPrimaryGroupId] : []),
      ...nextSecondaryGroupIds,
    ]);

    if (payload.primaryGroupId !== undefined || payload.secondaryGroupIds !== undefined) {
      await validateGroupsInBranch(nextGroupIds, student.branchId);
    }

    if (payload.fullName !== undefined) student.fullName = payload.fullName;
    if (payload.dateOfBirth !== undefined) student.dateOfBirth = payload.dateOfBirth;
    student.isIndependent = isIndependent;
    if (payload.primaryGroupId !== undefined) student.primaryGroupId = nextPrimaryGroupId;
    if (payload.secondaryGroupIds !== undefined || payload.primaryGroupId !== undefined) {
      student.secondaryGroupIds = nextSecondaryGroupIds;
    }
    if (payload.parentIds !== undefined) student.parentIds = effectiveParentIds;
    if (payload.guardianContact !== undefined) student.guardianContact = payload.guardianContact;
    if (payload.status !== undefined) student.status = payload.status;

    await student.save();

    const syncTasks = [];
    if (payload.parentIds !== undefined) {
      const addedParents = effectiveParentIds.filter((id) => !previousParentIds.includes(id));
      const removedParents = previousParentIds.filter((id) => !effectiveParentIds.includes(id));

      if (addedParents.length > 0) {
        syncTasks.push(
          ParentModel.updateMany(
            { _id: { $in: addedParents } },
            { $addToSet: { studentIds: student._id } }
          )
        );
      }
      if (removedParents.length > 0) {
        syncTasks.push(
          ParentModel.updateMany(
            { _id: { $in: removedParents } },
            { $pull: { studentIds: student._id } }
          )
        );
      }
    }

    if (payload.primaryGroupId !== undefined || payload.secondaryGroupIds !== undefined) {
      const addedGroups = nextGroupIds.filter((id) => !previousGroupIds.includes(id));
      const removedGroups = previousGroupIds.filter((id) => !nextGroupIds.includes(id));

      if (addedGroups.length > 0) {
        syncTasks.push(
          GroupModel.updateMany(
            { _id: { $in: addedGroups } },
            { $addToSet: { studentIds: student._id } }
          )
        );
      }
      if (removedGroups.length > 0) {
        syncTasks.push(
          GroupModel.updateMany(
            { _id: { $in: removedGroups } },
            { $pull: { studentIds: student._id } }
          )
        );
      }
    }

    await Promise.all(syncTasks);

    await auditService.logAudit({
      action: `STUDENT_UPDATED:${student._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return student;
  };

  return {
    createStudent,
    listStudents,
    getStudentById,
    updateStudent,
  };
};

export const studentService = createStudentService();
export default studentService;
