import { sendSuccess } from '../../common/utils/response.js';
import { studentService } from './student.service.js';

export const createStudent = async (req, res, next) => {
  try {
    const result = await studentService.createStudent({
      payload: req.body,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Student enrolled and synced with groups and guardians',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

export const listStudents = async (req, res, next) => {
  try {
    const { items, pagination } = await studentService.listStudents({
      actor: req.user,
      query: req.query,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Students retrieved successfully',
      data: items,
      pagination,
    });
  } catch (err) {
    return next(err);
  }
};

export const getStudentById = async (req, res, next) => {
  try {
    const student = await studentService.getStudentById({
      studentId: req.params.id,
      actor: req.user,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Student retrieved successfully',
      data: student,
    });
  } catch (err) {
    return next(err);
  }
};

export const updateStudent = async (req, res, next) => {
  try {
    const student = await studentService.updateStudent({
      studentId: req.params.id,
      payload: req.body,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Student updated successfully',
      data: student,
    });
  } catch (err) {
    return next(err);
  }
};
