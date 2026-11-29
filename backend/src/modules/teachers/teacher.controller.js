import { sendSuccess } from '../../common/utils/response.js';
import { teacherService } from './teacher.service.js';

export const listTeachers = async (req, res, next) => {
  try {
    const { items, pagination } = await teacherService.listTeachers({
      actor: req.user,
      query: req.query,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Teachers retrieved successfully',
      data: items,
      pagination,
    });
  } catch (err) {
    return next(err);
  }
};

export const getTeacherById = async (req, res, next) => {
  try {
    const teacher = await teacherService.getTeacherById({
      teacherId: req.params.id,
      actor: req.user,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Teacher retrieved successfully',
      data: teacher,
    });
  } catch (err) {
    return next(err);
  }
};
