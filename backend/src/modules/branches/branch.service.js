import { Branch } from './branch.model.js';
import { User } from '../users/user.model.js';
import { systemAuditService } from '../systemAudits/systemAudit.service.js';
import { parsePagination, buildPaginationMeta } from '../../common/utils/pagination.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../common/errors/index.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const createBranchService = ({
  BranchModel = Branch,
  UserModel = User,
  auditService = systemAuditService,
} = {}) => {
  const validateManagerUser = async (managerUserId) => {
    const manager = await UserModel.findById(managerUserId);
    if (!manager) {
      throw new NotFoundError('Assigned manager user was not found', 'RESOURCE_NOT_FOUND');
    }
    if (manager.role !== 'MANAGER') {
      throw new ValidationError(
        'Assigned managerUserId must belong to a user with role MANAGER',
        'VALIDATION_ERROR',
        [{ field: 'managerUserId', issue: 'User must have role MANAGER' }]
      );
    }
    if (manager.status !== 'ACTIVE') {
      throw new ValidationError(
        'Assigned manager account must be ACTIVE',
        'VALIDATION_ERROR',
        [{ field: 'managerUserId', issue: 'Manager account is currently inactive' }]
      );
    }
    return manager;
  };

  const createBranch = async ({ payload, actor, ipAddress }) => {
    const existing = await BranchModel.findOne({ name: payload.name }).lean();
    if (existing) {
      throw new ConflictError('A branch with this name already exists', 'DUPLICATE_RESOURCE', [
        { field: 'name', issue: 'Branch name must be unique' },
      ]);
    }

    let managerUser = null;
    if (payload.managerUserId) {
      managerUser = await validateManagerUser(payload.managerUserId);
    }

    const branch = await BranchModel.create({
      name: payload.name,
      address: payload.address ?? '',
      phone: payload.phone ?? '',
      managerUserId: payload.managerUserId ?? null,
      status: payload.status ?? 'ACTIVE',
    });

    if (managerUser) {
      managerUser.branchId = branch._id;
      await managerUser.save();
    }

    await auditService.logAudit({
      action: `BRANCH_CREATED:${branch._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return branch;
  };

  const listBranches = async ({ actor, query = {} }) => {
    const { page, limit, skip, sort } = parsePagination(query);
    const filter = {};

    if (actor.role === 'MANAGER') {
      if (!actor.branchId) {
        return {
          items: [],
          pagination: buildPaginationMeta({ page, limit, totalItems: 0 }),
        };
      }
      filter._id = actor.branchId;
    }

    if (query.status) {
      filter.status = query.status;
    }

    if (query.search) {
      filter.name = { $regex: escapeRegex(query.search), $options: 'i' };
    }

    const [items, totalItems] = await Promise.all([
      BranchModel.find(filter)
        .populate('managerUserId', 'email role status branchId')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      BranchModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    };
  };

  const getBranchById = async ({ branchId, actor }) => {
    if (actor.role === 'MANAGER' && String(actor.branchId) !== String(branchId)) {
      throw new ForbiddenError('Cross-branch access is strictly prohibited', 'SCOPE_BRANCH_ISOLATION');
    }

    const branch = await BranchModel.findById(branchId)
      .populate('managerUserId', 'email role status branchId')
      .lean();

    if (!branch) {
      throw new NotFoundError('Branch not found', 'RESOURCE_NOT_FOUND');
    }

    return branch;
  };

  const updateBranch = async ({ branchId, payload, actor, ipAddress }) => {
    const branch = await BranchModel.findById(branchId);
    if (!branch) {
      throw new NotFoundError('Branch not found', 'RESOURCE_NOT_FOUND');
    }

    if (payload.name && payload.name !== branch.name) {
      const duplicate = await BranchModel.findOne({
        name: payload.name,
        _id: { $ne: branch._id },
      }).lean();
      if (duplicate) {
        throw new ConflictError('A branch with this name already exists', 'DUPLICATE_RESOURCE', [
          { field: 'name', issue: 'Branch name must be unique' },
        ]);
      }
      branch.name = payload.name;
    }

    if (payload.address !== undefined) branch.address = payload.address;
    if (payload.phone !== undefined) branch.phone = payload.phone;
    if (payload.status !== undefined) branch.status = payload.status;

    if (payload.managerUserId !== undefined) {
      if (payload.managerUserId === null) {
        branch.managerUserId = null;
      } else {
        const managerUser = await validateManagerUser(payload.managerUserId);
        branch.managerUserId = managerUser._id;
        managerUser.branchId = branch._id;
        await managerUser.save();
      }
    }

    await branch.save();

    await auditService.logAudit({
      action: `BRANCH_UPDATED:${branch._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return branch;
  };

  return {
    createBranch,
    listBranches,
    getBranchById,
    updateBranch,
  };
};

export const branchService = createBranchService();
export default branchService;
