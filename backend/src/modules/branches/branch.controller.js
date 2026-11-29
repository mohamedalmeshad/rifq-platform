import { sendSuccess } from '../../common/utils/response.js';
import { branchService } from './branch.service.js';

export const createBranch = async (req, res, next) => {
  try {
    const branch = await branchService.createBranch({
      payload: req.body,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Branch created successfully',
      data: branch,
    });
  } catch (err) {
    return next(err);
  }
};

export const listBranches = async (req, res, next) => {
  try {
    const { items, pagination } = await branchService.listBranches({
      actor: req.user,
      query: req.query,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Branches retrieved successfully',
      data: items,
      pagination,
    });
  } catch (err) {
    return next(err);
  }
};

export const getBranchById = async (req, res, next) => {
  try {
    const branch = await branchService.getBranchById({
      branchId: req.params.id,
      actor: req.user,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Branch retrieved successfully',
      data: branch,
    });
  } catch (err) {
    return next(err);
  }
};

export const updateBranch = async (req, res, next) => {
  try {
    const branch = await branchService.updateBranch({
      branchId: req.params.id,
      payload: req.body,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Branch updated successfully',
      data: branch,
    });
  } catch (err) {
    return next(err);
  }
};
