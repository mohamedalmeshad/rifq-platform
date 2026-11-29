import { sendSuccess } from '../../common/utils/response.js';
import { evaluationService } from './evaluation.service.js';

export const createEvaluation = async (req, res, next) => {
  try {
    const evaluation = await evaluationService.createEvaluation({
      payload: req.body,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Evaluation recorded successfully',
      data: evaluation,
    });
  } catch (err) {
    return next(err);
  }
};

export const listStudentEvaluations = async (req, res, next) => {
  try {
    const { items, pagination } = await evaluationService.listStudentEvaluations({
      studentId: req.params.studentId,
      actor: req.user,
      query: req.query,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Student evaluations retrieved successfully',
      data: items,
      pagination,
    });
  } catch (err) {
    return next(err);
  }
};
