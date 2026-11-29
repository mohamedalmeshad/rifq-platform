import bcrypt from 'bcryptjs';
import { env } from '../../config/env.js';
import { User } from './user.model.js';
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

const sanitizeUser = (userDoc) => {
  const obj = typeof userDoc.toObject === 'function' ? userDoc.toObject() : { ...userDoc };
  delete obj.passwordHash;
  return obj;
};

export const createUserService = ({
  UserModel = User,
  BranchModel = Branch,
  TeacherModel = Teacher,
  StudentModel = Student,
  auditService = systemAuditService,
} = {}) => {
  const createUser = async ({ payload, actor, ipAddress }) => {
    let targetBranchId = payload.branchId ?? null;

    if (actor.role === 'MANAGER') {
      if (payload.role !== 'TEACHER') {
        throw new ForbiddenError(
          'Branch managers can only create TEACHER accounts',
          'RBAC_FORBIDDEN'
        );
      }

      if (!actor.branchId) {
        throw new ForbiddenError('Manager has no assigned branch scope', 'SCOPE_BRANCH_ISOLATION');
      }

      if (targetBranchId && String(targetBranchId) !== String(actor.branchId)) {
        throw new ForbiddenError(
          'Cross-branch user creation is strictly prohibited',
          'SCOPE_BRANCH_ISOLATION'
        );
      }

      targetBranchId = actor.branchId;
    }

    if (payload.role === 'TEACHER' && !targetBranchId) {
      throw new ValidationError('branchId is required when creating a TEACHER', 'VALIDATION_ERROR', [
        { field: 'branchId', issue: 'Must specify a valid branchId for teacher accounts' },
      ]);
    }

    if (targetBranchId) {
      const branch = await BranchModel.findById(targetBranchId).lean();
      if (!branch) {
        throw new NotFoundError('Target branch was not found', 'RESOURCE_NOT_FOUND');
      }
    }

    const existing = await UserModel.findOne({ email: payload.email }).lean();
    if (existing) {
      throw new ConflictError('A user with this email already exists', 'DUPLICATE_RESOURCE', [
        { field: 'email', issue: 'Email address is already registered' },
      ]);
    }

    const passwordHash = await bcrypt.hash(payload.password, env.BCRYPT_SALT_ROUNDS);

    const user = await UserModel.create({
      email: payload.email,
      passwordHash,
      role: payload.role,
      branchId: targetBranchId,
      academyId: payload.academyId ?? actor.academyId ?? null,
      status: 'ACTIVE',
    });

    let teacherProfile = null;
    if (payload.role === 'TEACHER') {
      try {
        teacherProfile = await TeacherModel.create({
          userId: user._id,
          fullName: payload.fullName,
          branchId: targetBranchId,
          assignedGroupIds: [...new Set(payload.assignedGroupIds || [])],
        });
      } catch (err) {
        await UserModel.deleteOne({ _id: user._id });
        throw err;
      }
    }

    await auditService.logAudit({
      action: `USER_CREATED:${user.role}:${user._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return {
      user: sanitizeUser(user),
      ...(teacherProfile ? { teacher: teacherProfile } : {}),
    };
  };

  const listUsers = async ({ actor, query = {} }) => {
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
    } else if (query.branchId) {
      filter.branchId = query.branchId;
    }

    if (query.role) {
      filter.role = query.role;
    }

    if (query.status) {
      filter.status = query.status;
    }

    if (query.search) {
      filter.email = { $regex: escapeRegex(query.search), $options: 'i' };
    }

    const [items, totalItems] = await Promise.all([
      UserModel.find(filter)
        .select('-passwordHash')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      UserModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    };
  };

  const updateUserStatus = async ({ userId, status, unlockAccount = false, actor, ipAddress }) => {
    const targetUser = await UserModel.findById(userId);
    if (!targetUser) {
      throw new NotFoundError('User account not found', 'RESOURCE_NOT_FOUND');
    }

    if (actor.role === 'MANAGER') {
      if (targetUser.role === 'ADMIN') {
        throw new ForbiddenError(
          'Branch managers cannot modify ADMIN accounts',
          'RBAC_FORBIDDEN'
        );
      }

      if (String(targetUser.branchId) !== String(actor.branchId)) {
        throw new ForbiddenError(
          'Cross-branch access is strictly prohibited',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
    }

    if (String(targetUser._id) === String(actor.userId) && status === 'INACTIVE') {
      throw new ValidationError('You cannot deactivate your own account', 'VALIDATION_ERROR', [
        { field: 'status', issue: 'Self-deactivation is not permitted' },
      ]);
    }

    targetUser.status = status;
    if (unlockAccount || status === 'ACTIVE') {
      targetUser.failedLoginAttempts = 0;
      targetUser.lockUntil = null;
    }

    await targetUser.save();

    if (targetUser.role === 'STUDENT' && StudentModel?.updateOne) {
      await StudentModel.updateOne({ userId: targetUser._id }, { $set: { status } });
    }

    await auditService.logAudit({
      action: `USER_STATUS_${status}:${targetUser._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return sanitizeUser(targetUser);
  };

  return {
    createUser,
    listUsers,
    updateUserStatus,
  };
};

export const userService = createUserService();
export default userService;
