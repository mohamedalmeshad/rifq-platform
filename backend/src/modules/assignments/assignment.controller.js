import { sendSuccess } from '../../common/utils/response.js';
import { assignmentService } from './assignment.service.js';

export const createAssignment = async (req, res, next) => {
  try {
    const assignment = await assignmentService.createAssignment({
      payload: req.body,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Assignment created successfully',
      data: assignment,
    });
  } catch (err) {
    return next(err);
  }
};

export const listAssignments = async (req, res, next) => {
  try {
    const { items, pagination } = await assignmentService.listAssignments({
      actor: req.user,
      query: req.query,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Assignments retrieved successfully',
      data: items,
      pagination,
    });
  } catch (err) {
    return next(err);
  }
};

export const getAssignmentById = async (req, res, next) => {
  try {
    const assignment = await assignmentService.getAssignmentById({
      assignmentId: req.params.id,
      actor: req.user,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Assignment retrieved successfully',
      data: assignment,
    });
  } catch (err) {
    return next(err);
  }
};

export const submitAssignment = async (req, res, next) => {
  try {
    const submission = await assignmentService.submitAssignment({
      assignmentId: req.params.id,
      payload: req.body,
      actor: req.user,
      ipAddress: req.ip,
    });

    const message = submission.isLate
      ? 'Assignment submitted (marked as late)'
      : 'Assignment submitted successfully';

    return sendSuccess(res, {
      statusCode: 201,
      message,
      data: submission,
    });
  } catch (err) {
    return next(err);
  }
};

export const listAssignmentSubmissions = async (req, res, next) => {
  try {
    const { items, pagination } = await assignmentService.listAssignmentSubmissions({
      assignmentId: req.params.id,
      actor: req.user,
      query: req.query,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Assignment submissions retrieved successfully',
      data: items,
      pagination,
    });
  } catch (err) {
    return next(err);
  }
};

export const gradeSubmission = async (req, res, next) => {
  try {
    const graded = await assignmentService.gradeSubmission({
      submissionId: req.params.submissionId,
      payload: req.body,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Submission graded successfully',
      data: graded,
    });
  } catch (err) {
    return next(err);
  }
};
