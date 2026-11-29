import { sendSuccess } from '../../common/utils/response.js';
import { sessionService } from './session.service.js';

export const createSession = async (req, res, next) => {
  try {
    const session = await sessionService.createSession({
      payload: req.body,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Session created successfully',
      data: session,
    });
  } catch (err) {
    return next(err);
  }
};

export const listSessions = async (req, res, next) => {
  try {
    const { items, pagination } = await sessionService.listSessions({
      actor: req.user,
      query: req.query,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Sessions retrieved successfully',
      data: items,
      pagination,
    });
  } catch (err) {
    return next(err);
  }
};

export const getSessionById = async (req, res, next) => {
  try {
    const session = await sessionService.getSessionById({
      sessionId: req.params.id,
      actor: req.user,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Session retrieved successfully',
      data: session,
    });
  } catch (err) {
    return next(err);
  }
};

export const updateSession = async (req, res, next) => {
  try {
    const session = await sessionService.updateSession({
      sessionId: req.params.id,
      payload: req.body,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Session updated successfully',
      data: session,
    });
  } catch (err) {
    return next(err);
  }
};
