const paginationParams = [
  { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
  { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } },
  { name: 'sort', in: 'query', schema: { type: 'string', example: '-createdAt' } },
];

export const track1Paths = {
  '/branches': {
    post: {
      tags: ['Branches'],
      summary: 'Create a new academy branch (ADMIN only)',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['name'],
              properties: {
                name: { type: 'string', example: 'Al-Noor Main Branch' },
                address: { type: 'string', example: '12 Nasr City, Cairo' },
                phone: { type: 'string', example: '+201001234567' },
                managerUserId: { type: 'string', nullable: true },
                status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Branch created successfully' },
        400: { description: 'Validation error or invalid managerUserId' },
        403: { description: 'Forbidden (ADMIN only)' },
        409: { description: 'Duplicate branch name' },
      },
    },
    get: {
      tags: ['Branches'],
      summary: 'List branches (ADMIN global; MANAGER own branch only)',
      security: [{ bearerAuth: [] }],
      parameters: [
        ...paginationParams,
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] } },
        { name: 'search', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Paginated branches retrieved' },
        403: { description: 'Forbidden' },
      },
    },
  },
  '/branches/{id}': {
    get: {
      tags: ['Branches'],
      summary: 'Get branch details by ID (ADMIN or MANAGER of that branch)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Branch details retrieved' },
        403: { description: 'Cross-branch access forbidden' },
        404: { description: 'Branch not found' },
      },
    },
    patch: {
      tags: ['Branches'],
      summary: 'Update branch metadata, manager assignment, or status (ADMIN only)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                address: { type: 'string' },
                phone: { type: 'string' },
                managerUserId: { type: 'string', nullable: true },
                status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Branch updated successfully' },
        403: { description: 'Forbidden (ADMIN only)' },
        404: { description: 'Branch not found' },
        409: { description: 'Duplicate branch name' },
      },
    },
  },
  '/users': {
    post: {
      tags: ['Users'],
      summary: 'Create staff user (ADMIN: MANAGER/TEACHER; MANAGER: TEACHER in own branch)',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['email', 'password', 'role'],
              properties: {
                email: { type: 'string', format: 'email' },
                password: { type: 'string', minLength: 8 },
                role: { type: 'string', enum: ['MANAGER', 'TEACHER'] },
                fullName: { type: 'string', description: 'Required when role is TEACHER' },
                branchId: { type: 'string' },
                assignedGroupIds: { type: 'array', items: { type: 'string' } },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'User (and linked Teacher profile if TEACHER) created' },
        400: { description: 'Validation error' },
        403: { description: 'RBAC or cross-branch violation' },
        409: { description: 'Duplicate email' },
      },
    },
    get: {
      tags: ['Users'],
      summary: 'List users (ADMIN global; MANAGER branch-scoped)',
      security: [{ bearerAuth: [] }],
      parameters: [
        ...paginationParams,
        {
          name: 'role',
          in: 'query',
          schema: { type: 'string', enum: ['ADMIN', 'MANAGER', 'TEACHER', 'STUDENT', 'PARENT'] },
        },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] } },
        { name: 'branchId', in: 'query', schema: { type: 'string' } },
        { name: 'search', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Paginated users retrieved (passwordHash omitted)' },
        403: { description: 'Forbidden' },
      },
    },
  },
  '/users/{id}/status': {
    patch: {
      tags: ['Users'],
      summary: 'Activate, deactivate, or unlock a user account',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['status'],
              properties: {
                status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] },
                unlockAccount: { type: 'boolean' },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'User status updated' },
        403: { description: 'Forbidden (cross-branch or ADMIN target by MANAGER)' },
        404: { description: 'User not found' },
      },
    },
  },
  '/students': {
    post: {
      tags: ['Students'],
      summary: 'Enroll student with age-aware (<18) guardian enforcement & multi-track sync',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['fullName', 'email', 'dateOfBirth'],
              properties: {
                fullName: { type: 'string', example: 'Omar Khaled Hassan' },
                email: { type: 'string', format: 'email' },
                password: { type: 'string', minLength: 8 },
                dateOfBirth: { type: 'string', format: 'date', example: '2012-05-14' },
                branchId: { type: 'string' },
                primaryGroupId: { type: 'string', nullable: true },
                secondaryGroupIds: { type: 'array', items: { type: 'string' } },
                parentIds: { type: 'array', items: { type: 'string' } },
                guardianContact: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    phone: { type: 'string' },
                    relation: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Student enrolled and synced with parents and groups' },
        400: { description: 'Validation error or STUDENT_GUARDIAN_REQUIRED (<18 without parentIds)' },
        403: { description: 'Cross-branch forbidden' },
        409: { description: 'Duplicate email' },
      },
    },
    get: {
      tags: ['Students'],
      summary: 'List students (ADMIN global; MANAGER branch-scoped; TEACHER assigned groups)',
      security: [{ bearerAuth: [] }],
      parameters: [
        ...paginationParams,
        { name: 'search', in: 'query', schema: { type: 'string' } },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] } },
        { name: 'groupId', in: 'query', schema: { type: 'string' } },
        { name: 'branchId', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Paginated students retrieved' },
        403: { description: 'Forbidden' },
      },
    },
  },
  '/students/{id}': {
    get: {
      tags: ['Students'],
      summary: 'Get student profile (strict RBAC: ADMIN, branch MANAGER, assigned TEACHER, self STUDENT, linked PARENT)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Student profile retrieved' },
        403: { description: 'Forbidden (unlinked parent, wrong branch, or unassigned group)' },
        404: { description: 'Student not found' },
      },
    },
    patch: {
      tags: ['Students'],
      summary: 'Update student profile and guardian links (re-validates <18 guardian rule)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                fullName: { type: 'string' },
                dateOfBirth: { type: 'string', format: 'date' },
                primaryGroupId: { type: 'string', nullable: true },
                secondaryGroupIds: { type: 'array', items: { type: 'string' } },
                parentIds: { type: 'array', items: { type: 'string' } },
                guardianContact: { type: 'object' },
                status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Student updated successfully' },
        400: { description: 'Validation error or STUDENT_GUARDIAN_REQUIRED' },
        403: { description: 'Cross-branch forbidden' },
        404: { description: 'Student not found' },
      },
    },
  },
  '/teachers': {
    get: {
      tags: ['Teachers'],
      summary: 'List teachers (ADMIN global; MANAGER branch-scoped; TEACHER self)',
      security: [{ bearerAuth: [] }],
      parameters: [
        ...paginationParams,
        { name: 'branchId', in: 'query', schema: { type: 'string' } },
        { name: 'search', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Paginated teachers retrieved' },
        403: { description: 'Forbidden' },
      },
    },
  },
  '/teachers/{id}': {
    get: {
      tags: ['Teachers'],
      summary: 'Get teacher profile by ID (ADMIN, branch MANAGER, or self TEACHER)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Teacher profile retrieved' },
        403: { description: 'Forbidden' },
        404: { description: 'Teacher not found' },
      },
    },
  },
  '/parents': {
    post: {
      tags: ['Parents'],
      summary: 'Create parent account & profile with optional bidirectional student links',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['fullName', 'email'],
              properties: {
                fullName: { type: 'string' },
                email: { type: 'string', format: 'email' },
                password: { type: 'string', minLength: 8 },
                phone: { type: 'string' },
                branchId: { type: 'string' },
                studentIds: { type: 'array', items: { type: 'string' } },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Parent created and linked with initial students' },
        403: { description: 'Cross-branch forbidden' },
        409: { description: 'Duplicate email' },
      },
    },
    get: {
      tags: ['Parents'],
      summary: 'List parent accounts (ADMIN global; MANAGER branch-scoped)',
      security: [{ bearerAuth: [] }],
      parameters: [
        ...paginationParams,
        { name: 'branchId', in: 'query', schema: { type: 'string' } },
        { name: 'search', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Paginated parents retrieved' },
      },
    },
  },
  '/parents/me/children': {
    get: {
      tags: ['Parents'],
      summary: 'Retrieve summary of all linked children for authenticated PARENT',
      security: [{ bearerAuth: [] }],
      responses: {
        200: { description: 'Linked children summaries retrieved' },
        403: { description: 'Forbidden (PARENT role only)' },
      },
    },
  },
  '/parents/{id}/link-student': {
    post: {
      tags: ['Parents'],
      summary: 'Bidirectionally link a student to a parent (ADMIN or branch MANAGER)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['studentId'],
              properties: {
                studentId: { type: 'string' },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Student linked bidirectionally' },
        403: { description: 'Cross-branch forbidden' },
        404: { description: 'Parent or student not found' },
      },
    },
  },
  '/parents/{id}/unlink-student/{studentId}': {
    delete: {
      tags: ['Parents'],
      summary: 'Unlink a student from a parent while enforcing <18 minimum-one-guardian rule',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'studentId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Student unlinked bidirectionally' },
        400: { description: 'STUDENT_GUARDIAN_REQUIRED (cannot remove sole parent of minor)' },
        403: { description: 'Cross-branch forbidden' },
        404: { description: 'Parent or student not found' },
      },
    },
  },
  '/audits': {
    get: {
      tags: ['System Audits'],
      summary: 'Query system audit logs (ADMIN global; MANAGER branch-scoped)',
      security: [{ bearerAuth: [] }],
      parameters: [
        ...paginationParams,
        { name: 'action', in: 'query', schema: { type: 'string' } },
        { name: 'from', in: 'query', schema: { type: 'string', format: 'date-time' } },
        { name: 'to', in: 'query', schema: { type: 'string', format: 'date-time' } },
      ],
      responses: {
        200: { description: 'Paginated audit logs retrieved' },
        403: { description: 'Forbidden' },
      },
    },
  },
};

export default track1Paths;
