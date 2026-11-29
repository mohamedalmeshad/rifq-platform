import { sendSuccess } from '../../common/utils/response.js';
import { onlineClassService } from './onlineClass.service.js';

export const createOnlineClass = async (req, res, next) => {
  try {
    const result = await onlineClassService.createOnlineClass({
      payload: req.body,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Online class scheduled successfully',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

export const listOnlineClasses = async (req, res, next) => {
  try {
    const { items, pagination } = await onlineClassService.listOnlineClasses({
      actor: req.user,
      query: req.query,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Online classes retrieved successfully',
      data: items,
      pagination,
    });
  } catch (err) {
    return next(err);
  }
};

export const updateOnlineClass = async (req, res, next) => {
  try {
    const updated = await onlineClassService.updateOnlineClass({
      onlineClassId: req.params.id,
      payload: req.body,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Online class updated successfully',
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
};

export const deleteOnlineClass = async (req, res, next) => {
  try {
    const result = await onlineClassService.deleteOnlineClass({
      onlineClassId: req.params.id,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Online class deleted successfully',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};
