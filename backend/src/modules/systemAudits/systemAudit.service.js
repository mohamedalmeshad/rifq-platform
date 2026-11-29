import { SystemAudit } from './systemAudit.model.js';
import { User } from '../users/user.model.js';
import { parsePagination, buildPaginationMeta } from '../../common/utils/pagination.js';
import { ForbiddenError } from '../../common/errors/index.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const createSystemAuditService = ({
  SystemAuditModel = SystemAudit,
  UserModel = User,
} = {}) => {
  /**
   * Reusable audit logger (SRP/DIP) so feature services record security & governance actions
   * without directly depending on the SystemAudit Mongoose model.
   */
  const logAudit = async ({ action, performedBy, ipAddress = '' }) => {
    if (!action || !performedBy) {
      return null;
    }

    return SystemAuditModel.create({
      action: String(action).trim(),
      performedBy,
      ipAddress: ipAddress ? String(ipAddress).trim() : '',
      timestamp: new Date(),
    });
  };

  const listAudits = async ({ actor, query = {} }) => {
    const { page, limit, skip, sort } = parsePagination({
      ...query,
      sort: query.sort || '-timestamp',
    });

    const filter = {};

    if (query.action) {
      filter.action = { $regex: escapeRegex(query.action), $options: 'i' };
    }

    if (query.from || query.to) {
      filter.timestamp = {};
      if (query.from) filter.timestamp.$gte = new Date(query.from);
      if (query.to) filter.timestamp.$lte = new Date(query.to);
    }

    if (actor.role === 'MANAGER') {
      if (!actor.branchId) {
        throw new ForbiddenError('Manager has no assigned branch scope', 'SCOPE_BRANCH_ISOLATION');
      }
      const branchUsers = await UserModel.find({ branchId: actor.branchId })
        .select('_id')
        .lean();
      const branchUserIds = branchUsers.map((u) => u._id);

      if (branchUserIds.length === 0) {
        return {
          items: [],
          pagination: buildPaginationMeta({ page, limit, totalItems: 0 }),
        };
      }

      filter.performedBy = { $in: branchUserIds };
    }

    const [items, totalItems] = await Promise.all([
      SystemAuditModel.find(filter)
        .populate('performedBy', 'email role branchId status')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      SystemAuditModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    };
  };

  return {
    logAudit,
    listAudits,
  };
};

export const systemAuditService = createSystemAuditService();
export default systemAuditService;
