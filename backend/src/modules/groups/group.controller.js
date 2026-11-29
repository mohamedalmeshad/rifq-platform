import { sendSuccess } from '../../common/utils/response.js';
import { groupService } from './group.service.js';

export const createGroup = async (req, res, next) => {
  try {
    const group = await groupService.createGroup({
      payload: req.body,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Group created successfully',
      data: group,
    });
  } catch (err) {
    return next(err);
  }
};

export const listGroups = async (req, res, next) => {
  try {
    const { items, pagination } = await groupService.listGroups({
      actor: req.user,
      query: req.query,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Groups retrieved successfully',
      data: items,
      pagination,
    });
  } catch (err) {
    return next(err);
  }
};

export const getGroupById = async (req, res, next) => {
  try {
    const group = await groupService.getGroupById({
      groupId: req.params.id,
      actor: req.user,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Group retrieved successfully',
      data: group,
    });
  } catch (err) {
    return next(err);
  }
};

export const updateGroup = async (req, res, next) => {
  try {
    const group = await groupService.updateGroup({
      groupId: req.params.id,
      payload: req.body,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Group updated successfully',
      data: group,
    });
  } catch (err) {
    return next(err);
  }
};

export const enrollStudent = async (req, res, next) => {
  try {
    const result = await groupService.enrollStudent({
      groupId: req.params.id,
      studentId: req.body.studentId,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Student enrolled in group successfully',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

export const removeStudent = async (req, res, next) => {
  try {
    const result = await groupService.removeStudent({
      groupId: req.params.id,
      studentId: req.params.studentId,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Student removed from group successfully',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};
