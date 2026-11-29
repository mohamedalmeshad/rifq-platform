import { sendSuccess } from '../../common/utils/response.js';
import { userService } from './user.service.js';

export const createUser = async (req, res, next) => {
  try {
    const result = await userService.createUser({
      payload: req.body,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'User account created successfully',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

export const listUsers = async (req, res, next) => {
  try {
    const { items, pagination } = await userService.listUsers({
      actor: req.user,
      query: req.query,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Users retrieved successfully',
      data: items,
      pagination,
    });
  } catch (err) {
    return next(err);
  }
};

export const updateUserStatus = async (req, res, next) => {
  try {
    const updated = await userService.updateUserStatus({
      userId: req.params.id,
      status: req.body.status,
      unlockAccount: req.body.unlockAccount,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: `User account status updated to ${updated.status}`,
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
};
