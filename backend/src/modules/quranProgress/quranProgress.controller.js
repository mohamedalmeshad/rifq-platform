import { sendSuccess } from '../../common/utils/response.js';
import { quranProgressService } from './quranProgress.service.js';

export const logQuranProgress = async (req, res, next) => {
  try {
    const record = await quranProgressService.logQuranProgress({
      payload: req.body,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Quran progress logged successfully',
      data: record,
    });
  } catch (err) {
    return next(err);
  }
};

export const listStudentQuranProgress = async (req, res, next) => {
  try {
    const { items, pagination } = await quranProgressService.listStudentQuranProgress({
      studentId: req.params.studentId,
      actor: req.user,
      query: req.query,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Quran progress history retrieved successfully',
      data: items,
      pagination,
    });
  } catch (err) {
    return next(err);
  }
};

export const getWeaknessAnalytics = async (req, res, next) => {
  try {
    const analytics = await quranProgressService.getWeaknessAnalytics({
      studentId: req.params.studentId,
      actor: req.user,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Weakness analytics retrieved successfully',
      data: analytics,
    });
  } catch (err) {
    return next(err);
  }
};
