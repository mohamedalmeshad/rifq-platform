import { sendSuccess } from '../../common/utils/response.js';
import { revisionPlanService } from './revisionPlan.service.js';

export const generateRevisionPlan = async (req, res, next) => {
  try {
    const result = await revisionPlanService.generateRevisionPlan({
      payload: req.body,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Draft revision plan generated (awaiting approval)',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

export const listStudentRevisionPlans = async (req, res, next) => {
  try {
    const { items, pagination } = await revisionPlanService.listStudentRevisionPlans({
      studentId: req.params.studentId,
      actor: req.user,
      query: req.query,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Revision plans retrieved successfully',
      data: items,
      pagination,
    });
  } catch (err) {
    return next(err);
  }
};

export const updateDraftPlan = async (req, res, next) => {
  try {
    const plan = await revisionPlanService.updateDraftPlan({
      planId: req.params.id,
      payload: req.body,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Draft revision plan updated successfully',
      data: plan,
    });
  } catch (err) {
    return next(err);
  }
};

export const transitionPlanStatus = async (req, res, next) => {
  try {
    const plan = await revisionPlanService.transitionPlanStatus({
      planId: req.params.id,
      targetStatus: req.body.status,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: `Revision plan status transitioned to ${plan.status}`,
      data: plan,
    });
  } catch (err) {
    return next(err);
  }
};

export const togglePlanItem = async (req, res, next) => {
  try {
    const plan = await revisionPlanService.togglePlanItem({
      planId: req.params.id,
      itemId: req.params.itemId,
      actor: req.user,
      ipAddress: req.ip,
    });

    const message =
      plan.status === 'COMPLETED'
        ? 'Revision item completed — plan automatically transitioned to COMPLETED'
        : 'Revision item status updated';

    return sendSuccess(res, {
      statusCode: 200,
      message,
      data: plan,
    });
  } catch (err) {
    return next(err);
  }
};
