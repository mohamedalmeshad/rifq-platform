import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../../config/env.js';
import { Parent } from './parent.model.js';
import { User } from '../users/user.model.js';
import { Student } from '../students/student.model.js';
import { Attendance } from '../attendance/attendance.model.js';
import { QuranProgress } from '../quranProgress/quranProgress.model.js';
import { RevisionPlan } from '../revisionPlans/revisionPlan.model.js';
import { systemAuditService } from '../systemAudits/systemAudit.service.js';
import { evaluateStudentIndependence } from '../../common/utils/ageHelper.js';
import { parsePagination, buildPaginationMeta } from '../../common/utils/pagination.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../common/errors/index.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const deduplicateIds = (ids = []) => [...new Set(ids.map((id) => String(id)))];
const generateTemporaryPassword = () => `Rifq#${crypto.randomBytes(4).toString('hex')}`;
const roundOneDecimal = (num) => Math.round(num * 10) / 10;

export const createParentService = ({
  ParentModel = Parent,
  UserModel = User,
  StudentModel = Student,
  AttendanceModel = Attendance,
  QuranProgressModel = QuranProgress,
  RevisionPlanModel = RevisionPlan,
  auditService = systemAuditService,
} = {}) => {
  const createParent = async ({ payload, actor, ipAddress }) => {
    let targetBranchId = payload.branchId ?? null;

    if (actor.role === 'MANAGER') {
      if (!actor.branchId) {
        throw new ForbiddenError('Manager has no assigned branch scope', 'SCOPE_BRANCH_ISOLATION');
      }
      if (targetBranchId && String(targetBranchId) !== String(actor.branchId)) {
        throw new ForbiddenError(
          'Cross-branch parent creation is strictly prohibited',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
      targetBranchId = actor.branchId;
    }

    const uniqueStudentIds = deduplicateIds(payload.studentIds || []);
    if (uniqueStudentIds.length > 0) {
      const students = await StudentModel.find({ _id: { $in: uniqueStudentIds } })
        .select('_id branchId')
        .lean();

      if (students.length !== uniqueStudentIds.length) {
        throw new NotFoundError(
          'One or more specified studentIds were not found',
          'RESOURCE_NOT_FOUND'
        );
      }

      if (actor.role === 'MANAGER') {
        const crossBranch = students.find((s) => String(s.branchId) !== String(actor.branchId));
        if (crossBranch) {
          throw new ForbiddenError(
            'Cannot link parent to a student outside your branch',
            'SCOPE_BRANCH_ISOLATION'
          );
        }
      }
    }

    const existingUser = await UserModel.findOne({ email: payload.email }).lean();
    if (existingUser) {
      throw new ConflictError('A user with this email already exists', 'DUPLICATE_RESOURCE', [
        { field: 'email', issue: 'Email address is already registered' },
      ]);
    }

    const temporaryPassword = payload.password ? null : generateTemporaryPassword();
    const plainPassword = payload.password || temporaryPassword;
    const passwordHash = await bcrypt.hash(plainPassword, env.BCRYPT_SALT_ROUNDS);

    const user = await UserModel.create({
      email: payload.email,
      passwordHash,
      role: 'PARENT',
      branchId: targetBranchId,
      academyId: actor.academyId ?? null,
      status: 'ACTIVE',
    });

    let parent;
    try {
      parent = await ParentModel.create({
        userId: user._id,
        fullName: payload.fullName,
        phone: payload.phone ?? '',
        studentIds: uniqueStudentIds,
      });
    } catch (err) {
      await UserModel.deleteOne({ _id: user._id });
      throw err;
    }

    if (uniqueStudentIds.length > 0) {
      await StudentModel.updateMany(
        { _id: { $in: uniqueStudentIds } },
        { $addToSet: { parentIds: parent._id } }
      );
    }

    await auditService.logAudit({
      action: `PARENT_CREATED:${parent._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return {
      parent,
      ...(temporaryPassword ? { temporaryPassword } : {}),
    };
  };

  const listParents = async ({ actor, query = {} }) => {
    const { page, limit, skip, sort } = parsePagination(query);
    const filter = {};

    const scopeBranchId =
      actor.role === 'MANAGER' ? actor.branchId : query.branchId || null;

    if (actor.role === 'MANAGER' && query.branchId && String(query.branchId) !== String(actor.branchId)) {
      throw new ForbiddenError('Cross-branch access is strictly prohibited', 'SCOPE_BRANCH_ISOLATION');
    }

    if (scopeBranchId) {
      const [branchParentUsers, branchStudents] = await Promise.all([
        UserModel.find({ role: 'PARENT', branchId: scopeBranchId }).select('_id').lean(),
        StudentModel.find({ branchId: scopeBranchId }).select('_id').lean(),
      ]);

      const userIds = branchParentUsers.map((u) => u._id);
      const studentIds = branchStudents.map((s) => s._id);

      if (userIds.length === 0 && studentIds.length === 0) {
        return {
          items: [],
          pagination: buildPaginationMeta({ page, limit, totalItems: 0 }),
        };
      }

      filter.$or = [
        ...(userIds.length > 0 ? [{ userId: { $in: userIds } }] : []),
        ...(studentIds.length > 0 ? [{ studentIds: { $in: studentIds } }] : []),
      ];
    }

    if (query.search) {
      const regex = { $regex: escapeRegex(query.search), $options: 'i' };
      filter.$and = [
        ...(filter.$and || []),
        { $or: [{ fullName: regex }, { phone: regex }] },
      ];
    }

    const [items, totalItems] = await Promise.all([
      ParentModel.find(filter)
        .populate('userId', 'email role status branchId')
        .populate('studentIds', 'fullName branchId status')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      ParentModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    };
  };

  const getMyChildren = async ({ actor }) => {
    const parent = await ParentModel.findOne({ userId: actor.userId }).lean();
    if (!parent) {
      throw new NotFoundError('Parent profile not found', 'RESOURCE_NOT_FOUND');
    }

    if (!parent.studentIds || parent.studentIds.length === 0) {
      return [];
    }

    const students = await StudentModel.find({ _id: { $in: parent.studentIds } })
      .populate('primaryGroupId', 'name trackType')
      .lean();

    const childrenSummaries = await Promise.all(
      students.map(async (student) => {
        const [attendanceRecords, verifiedProgress, activePlan] = await Promise.all([
          AttendanceModel.find({ studentId: student._id }).select('status').lean(),
          QuranProgressModel.find({
            studentId: student._id,
            verificationStatus: 'VERIFIED',
          })
            .select('score')
            .lean(),
          RevisionPlanModel.findOne({
            studentId: student._id,
            status: 'ACTIVE',
          })
            .sort({ createdAt: -1 })
            .select('_id items')
            .lean(),
        ]);

        const totalAttendance = attendanceRecords.length;
        const attendedCount = attendanceRecords.filter((rec) => rec.status !== 'ABSENT').length;
        const attendanceRate =
          totalAttendance > 0 ? roundOneDecimal((attendedCount / totalAttendance) * 100) : null;

        const totalProgress = verifiedProgress.length;
        const averageQuranScore =
          totalProgress > 0
            ? roundOneDecimal(
                verifiedProgress.reduce((sum, rec) => sum + (rec.score || 0), 0) / totalProgress
              )
            : null;

        const activeRevisionPlan = activePlan
          ? {
              planId: activePlan._id,
              completedItems: (activePlan.items || []).filter((item) => item.isCompleted).length,
              totalItems: (activePlan.items || []).length,
            }
          : null;

        return {
          studentId: student._id,
          fullName: student.fullName,
          dateOfBirth: student.dateOfBirth,
          isIndependent: student.isIndependent,
          status: student.status,
          primaryGroup: student.primaryGroupId?.name ?? null,
          primaryGroupId: student.primaryGroupId?._id ?? student.primaryGroupId ?? null,
          accessibilityPreferences: student.accessibilityPreferences ?? null,
          attendanceRate,
          averageQuranScore,
          activeRevisionPlan,
        };
      })
    );

    return childrenSummaries;
  };

  const linkStudent = async ({ parentId, studentId, actor, ipAddress }) => {
    const [parent, student] = await Promise.all([
      ParentModel.findById(parentId).lean(),
      StudentModel.findById(studentId).lean(),
    ]);

    if (!parent) {
      throw new NotFoundError('Parent profile not found', 'RESOURCE_NOT_FOUND');
    }
    if (!student) {
      throw new NotFoundError('Student profile not found', 'RESOURCE_NOT_FOUND');
    }

    if (actor.role === 'MANAGER' && String(student.branchId) !== String(actor.branchId)) {
      throw new ForbiddenError(
        'Cannot link a student outside your branch',
        'SCOPE_BRANCH_ISOLATION'
      );
    }

    const [updatedParent, updatedStudent] = await Promise.all([
      ParentModel.findByIdAndUpdate(
        parentId,
        { $addToSet: { studentIds: student._id } },
        { new: true }
      ).lean(),
      StudentModel.findByIdAndUpdate(
        studentId,
        { $addToSet: { parentIds: parent._id } },
        { new: true }
      ).lean(),
    ]);

    await auditService.logAudit({
      action: `PARENT_STUDENT_LINKED:${parent._id}:${student._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return {
      parent: updatedParent,
      student: updatedStudent,
    };
  };

  const unlinkStudent = async ({ parentId, studentId, actor, ipAddress }) => {
    const [parent, student] = await Promise.all([
      ParentModel.findById(parentId).lean(),
      StudentModel.findById(studentId).lean(),
    ]);

    if (!parent) {
      throw new NotFoundError('Parent profile not found', 'RESOURCE_NOT_FOUND');
    }
    if (!student) {
      throw new NotFoundError('Student profile not found', 'RESOURCE_NOT_FOUND');
    }

    if (actor.role === 'MANAGER' && String(student.branchId) !== String(actor.branchId)) {
      throw new ForbiddenError(
        'Cannot unlink a student outside your branch',
        'SCOPE_BRANCH_ISOLATION'
      );
    }

    const { isIndependent } = evaluateStudentIndependence(student.dateOfBirth);
    const remainingParentIds = (student.parentIds || []).filter(
      (pid) => String(pid) !== String(parent._id)
    );

    if (!isIndependent && remainingParentIds.length === 0) {
      throw new ValidationError(
        'Cannot unlink the sole guardian of a minor student (under 18)',
        'STUDENT_GUARDIAN_REQUIRED',
        [
          {
            field: 'parentIds',
            issue: 'Minor students must retain at least one linked guardian',
          },
        ]
      );
    }

    const [updatedParent, updatedStudent] = await Promise.all([
      ParentModel.findByIdAndUpdate(
        parentId,
        { $pull: { studentIds: student._id } },
        { new: true }
      ).lean(),
      StudentModel.findByIdAndUpdate(
        studentId,
        { $pull: { parentIds: parent._id } },
        { new: true }
      ).lean(),
    ]);

    await auditService.logAudit({
      action: `PARENT_STUDENT_UNLINKED:${parent._id}:${student._id}`,
      performedBy: actor.userId,
      ipAddress,
    });

    return {
      parent: updatedParent,
      student: updatedStudent,
    };
  };

  return {
    createParent,
    listParents,
    getMyChildren,
    linkStudent,
    unlinkStudent,
  };
};

export const parentService = createParentService();
export default parentService;
