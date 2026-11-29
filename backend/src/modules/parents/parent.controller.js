import { sendSuccess } from '../../common/utils/response.js';
import { parentService } from './parent.service.js';

export const createParent = async (req, res, next) => {
  try {
    const result = await parentService.createParent({
      payload: req.body,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Parent account created successfully',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

export const listParents = async (req, res, next) => {
  try {
    const { items, pagination } = await parentService.listParents({
      actor: req.user,
      query: req.query,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Parents retrieved successfully',
      data: items,
      pagination,
    });
  } catch (err) {
    return next(err);
  }
};

export const getMyChildren = async (req, res, next) => {
  try {
    const children = await parentService.getMyChildren({ actor: req.user });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Linked children retrieved successfully',
      data: children,
    });
  } catch (err) {
    return next(err);
  }
};

export const linkStudent = async (req, res, next) => {
  try {
    const result = await parentService.linkStudent({
      parentId: req.params.id,
      studentId: req.body.studentId,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Student linked to parent successfully',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

export const unlinkStudent = async (req, res, next) => {
  try {
    const result = await parentService.unlinkStudent({
      parentId: req.params.id,
      studentId: req.params.studentId,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Student unlinked from parent successfully',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};
