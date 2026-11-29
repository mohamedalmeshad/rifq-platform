import { sendSuccess } from '../../common/utils/response.js';
import { attendanceService } from './attendance.service.js';

export const recordSessionAttendance = async (req, res, next) => {
  try {
    const result = await attendanceService.recordSessionAttendance({
      sessionId: req.params.sessionId,
      records: req.body.records,
      actor: req.user,
      ipAddress: req.ip,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: `Attendance recorded for ${result.recordedCount} students`,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
};

export const getSessionAttendance = async (req, res, next) => {
  try {
    const sheet = await attendanceService.getSessionAttendance({
      sessionId: req.params.sessionId,
      actor: req.user,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Session attendance retrieved successfully',
      data: sheet,
    });
  } catch (err) {
    return next(err);
  }
};

export const getStudentAttendanceSummary = async (req, res, next) => {
  try {
    const summary = await attendanceService.getStudentAttendanceSummary({
      studentId: req.params.studentId,
      groupId: req.query.groupId,
      actor: req.user,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Student attendance summary retrieved successfully',
      data: summary,
    });
  } catch (err) {
    return next(err);
  }
};
