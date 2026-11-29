import { Teacher } from './teacher.model.js';
import { parsePagination, buildPaginationMeta } from '../../common/utils/pagination.js';
import { ForbiddenError, NotFoundError } from '../../common/errors/index.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const createTeacherService = ({ TeacherModel = Teacher } = {}) => {
  const listTeachers = async ({ actor, query = {} }) => {
    const { page, limit, skip, sort } = parsePagination(query);
    const filter = {};

    if (actor.role === 'MANAGER') {
      if (!actor.branchId) {
        throw new ForbiddenError('Manager has no assigned branch scope', 'SCOPE_BRANCH_ISOLATION');
      }
      if (query.branchId && String(query.branchId) !== String(actor.branchId)) {
        throw new ForbiddenError('Cross-branch access is strictly prohibited', 'SCOPE_BRANCH_ISOLATION');
      }
      filter.branchId = actor.branchId;
    } else if (actor.role === 'TEACHER') {
      filter.userId = actor.userId;
    } else if (query.branchId) {
      filter.branchId = query.branchId;
    }

    if (query.search) {
      filter.fullName = { $regex: escapeRegex(query.search), $options: 'i' };
    }

    const [items, totalItems] = await Promise.all([
      TeacherModel.find(filter)
        .populate('userId', 'email role status branchId')
        .populate('assignedGroupIds', 'name trackType status')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      TeacherModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    };
  };

  const getTeacherById = async ({ teacherId, actor }) => {
    const teacher = await TeacherModel.findById(teacherId)
      .populate('userId', 'email role status branchId')
      .populate('assignedGroupIds', 'name trackType status')
      .lean();

    if (!teacher) {
      throw new NotFoundError('Teacher profile not found', 'RESOURCE_NOT_FOUND');
    }

    if (actor.role === 'MANAGER') {
      if (String(teacher.branchId) !== String(actor.branchId)) {
        throw new ForbiddenError(
          'Cross-branch teacher access is strictly prohibited',
          'SCOPE_BRANCH_ISOLATION'
        );
      }
    } else if (actor.role === 'TEACHER') {
      const teacherUserId = teacher.userId?._id || teacher.userId;
      if (String(teacherUserId) !== String(actor.userId)) {
        throw new ForbiddenError('Teachers can only view their own profile', 'RBAC_FORBIDDEN');
      }
    }

    return teacher;
  };

  return {
    listTeachers,
    getTeacherById,
  };
};

export const teacherService = createTeacherService();
export default teacherService;
