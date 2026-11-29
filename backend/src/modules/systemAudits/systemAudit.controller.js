import { sendSuccess } from '../../common/utils/response.js';
import { systemAuditService } from './systemAudit.service.js';

export const listAudits = async (req, res, next) => {
  try {
    const { items, pagination } = await systemAuditService.listAudits({
      actor: req.user,
      query: req.query,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'System audit logs retrieved successfully',
      data: items,
      pagination,
    });
  } catch (err) {
    return next(err);
  }
};
